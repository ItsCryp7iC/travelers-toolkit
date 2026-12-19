import https from 'https';
import zlib from 'zlib';
import { randomUUID } from 'node:crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import {
  auditHoyolabMappings,
  mappingConflict,
  normalizeHoyolabId,
  parseDatabaseJson,
  TRAVELER_IDS,
} from '../src/utils/hoyolabIntegrity.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SOURCE_REPO = 'theBowja/genshin-db-dist';
export const SOURCE_REVISION = 'db37a96e1dac3f56d0e6f015c4ff4f87c25577cd';
const BASE_URL = `https://raw.githubusercontent.com/${SOURCE_REPO}/${SOURCE_REVISION}`;
const CHARACTERS_URL = `${BASE_URL}/data/gzips/english-characters.min.json.gzip`;
const WEAPONS_URL = `${BASE_URL}/data/gzips/english-weapons.min.json.gzip`;

const OUTPUT_FILE = path.join(__dirname, '../src/data/hoyolabMap.json');

async function fetchGzipJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode} from ${url}`));
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          try {
            const gunzip = zlib.gunzipSync(Buffer.concat(chunks));
            resolve(parseDatabaseJson(gunzip.toString('utf8'), url));
          } catch (error) {
            reject(error);
          }
        });
        res.on('error', reject);
      })
      .on('error', reject);
  });
}

const normalizeName = (name) => name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

function canonicalNameIndex(records, category) {
  const index = new Map();
  for (const record of records) {
    const name = normalizeName(record.name);
    if (!name || index.has(name))
      throw new Error(`${category}: ambiguous canonical name ${record.name}`);
    index.set(name, record.id);
  }
  return index;
}

// Merge verified identities additively. Upstream data can lag or disagree with
// manually verified assignments, so every conflict must stop the update.
export function mergeHoyolabMappings({
  characters,
  weapons,
  travelers,
  existing,
  upstreamCharacters,
  upstreamWeapons,
}) {
  const baseline = auditHoyolabMappings({
    characters,
    weapons,
    travelers,
    mappings: existing,
  });
  if (baseline.errors.length) throw new Error(baseline.errors.join('\n'));
  const result = structuredClone(existing);
  for (const [category, source, records] of [
    ['characters', upstreamCharacters, characters],
    ['weapons', upstreamWeapons, weapons],
  ]) {
    const byName = canonicalNameIndex(records, category);
    const seen = new Set();
    const otherCategory = category === 'characters' ? 'weapons' : 'characters';
    for (const entry of Object.values(source)) {
      if (!entry.id || !entry.name) continue;
      const numericId = String(entry.id);
      if (seen.has(numericId))
        throw new Error(
          `${category}: duplicate upstream numeric ID ${numericId}`
        );
      seen.add(numericId);
      if (category === 'characters' && TRAVELER_IDS.includes(numericId))
        continue;
      const target = byName.get(normalizeName(entry.name));
      if (!target) {
        if (Object.hasOwn(result[category], numericId)) {
          throw new Error(
            `${category}: upstream ID ${numericId} (${entry.name}) disagrees with existing mapping to ${result[category][numericId]}`
          );
        }
        continue;
      }
      const conflict = mappingConflict(
        category,
        result[category],
        normalizeHoyolabId(numericId),
        target,
        result[otherCategory]
      );
      if (conflict) throw new Error(conflict);
      result[category][numericId] = target;
    }
    result[category] = Object.fromEntries(
      Object.entries(result[category]).sort(([a], [b]) => Number(a) - Number(b))
    );
  }
  const audit = auditHoyolabMappings({
    characters,
    weapons,
    travelers,
    mappings: result,
  });
  if (!audit.healthy)
    throw new Error(
      [
        ...audit.errors,
        ...Object.entries(audit.categories).flatMap(([category, report]) =>
          report.missing.map((id) => `${category}: missing ${id}`)
        ),
      ].join('\n')
    );
  return result;
}

async function main() {
  const isCheck = process.argv.includes('--check');
  const [charsRaw, weaponsRaw] = await Promise.all([
    fetchGzipJson(CHARACTERS_URL),
    fetchGzipJson(WEAPONS_URL),
  ]);
  const read = async (filename) =>
    parseDatabaseJson(
      await fs.readFile(path.join(__dirname, '../src/data', filename), 'utf8'),
      filename
    );
  const [characters, travelers, weapons, original] = await Promise.all([
    read('characters.json'),
    read('traveler.json'),
    read('weapons.json'),
    fs.readFile(OUTPUT_FILE, 'utf8'),
  ]);
  const existing = parseDatabaseJson(original, OUTPUT_FILE);
  const result = mergeHoyolabMappings({
    characters,
    weapons,
    travelers,
    existing,
    upstreamCharacters: charsRaw.data.English.characters,
    upstreamWeapons: weaponsRaw.data.English.weapons,
  });

  const outStr = JSON.stringify(result, null, 2) + '\n';

  const changed = JSON.stringify(existing) !== JSON.stringify(result);
  if (isCheck) {
    if (changed)
      throw new Error(
        'Data is out of date. Review the source and run the script without --check.'
      );
    console.log('Data is up to date.');
  } else if (changed) {
    const lockPath = path.join(path.dirname(OUTPUT_FILE), '.update-db.lock');
    const lock = await fs.open(lockPath, 'wx');
    const temporary = `${OUTPUT_FILE}.${randomUUID()}.tmp`;
    try {
      if ((await fs.readFile(OUTPUT_FILE, 'utf8')) !== original)
        throw new Error('Mapping changed during validation; retry.');
      await fs.writeFile(temporary, outStr, { flag: 'wx' });
      await fs.rename(temporary, OUTPUT_FILE);
      console.log(`Updated map at ${OUTPUT_FILE}`);
    } finally {
      await fs.rm(temporary, { force: true });
      await lock.close();
      await fs.rm(lockPath, { force: true });
    }
  } else {
    console.log('Data is up to date.');
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
