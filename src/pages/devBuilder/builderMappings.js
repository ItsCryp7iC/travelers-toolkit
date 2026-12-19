import {
  auditHoyolabMappings,
  databaseIdErrors,
  databaseRecordErrors,
  mappingConflict,
  normalizeHoyolabId,
  materialReferenceErrors,
  normalizeMaterialReferences,
} from '../../utils/hoyolabIntegrity.js';
import characters from '../../data/characters.json';
import weapons from '../../data/weapons.json';
import travelers from '../../data/traveler.json';
import mappings from '../../data/hoyolabMap.json';
import normalBoss from '../../data/normal_boss.json';
import weeklyBoss from '../../data/weekly_boss.json';
import localSpecialty from '../../data/local_specialty.json';
import talent from '../../data/talent_materials.json';
import weaponAscension from '../../data/weapon_ascension.json';
import commonEnemy from '../../data/common_enemy.json';
import eliteEnemy from '../../data/elite_enemy.json';
import characterGems from '../../data/character_gems.json';

export const BUILDER_DATABASES = {
  'characters.json': characters,
  'weapons.json': weapons,
  'normal_boss.json': normalBoss,
  'weekly_boss.json': weeklyBoss,
  'local_specialty.json': localSpecialty,
  'talent_materials.json': talent,
  'weapon_ascension.json': weaponAscension,
  'common_enemy.json': commonEnemy,
  'elite_enemy.json': eliteEnemy,
};
const READ_ONLY_GEMS_FILE = 'character_gems.json';

// A dependency can use existing records or valid staged material records only.
// Material records have no dependencies on character/weapon records.
export function getProposedMaterialRecords(
  filename,
  staged,
  databases = BUILDER_DATABASES
) {
  if (filename === READ_ONLY_GEMS_FILE)
    return databases[filename] || characterGems;
  const existing = databases[filename] || [];
  const pending = Array.isArray(staged[filename]) ? staged[filename] : [];
  return [
    ...existing,
    ...pending.filter(
      (entry, index) =>
        !validateStagedItem(
          filename,
          entry,
          {
            ...staged,
            [filename]: pending.filter((_, i) => i !== index),
          },
          databases
        )
    ),
  ];
}

export const BUILDER_MAPPINGS = mappings;
export const mappingHealth = auditHoyolabMappings({
  characters,
  weapons,
  travelers,
  mappings,
});

export function mappingCategory(filename) {
  if (filename === 'characters.json') return 'characters';
  if (filename === 'weapons.json') return 'weapons';
  return null;
}

export function validateStagedItem(
  filename,
  entry,
  peers = {},
  databases = BUILDER_DATABASES,
  existingMappings = mappings
) {
  if (!Object.hasOwn(databases, filename))
    return `Unsupported database file ${filename}.`;
  const errors = databaseIdErrors([entry], filename);
  if (errors.length) return errors[0];
  const otherEntries = peers[filename] || [];
  const category = mappingCategory(filename);
  const existing = databases[filename].find((record) => record.id === entry.id);
  if (otherEntries.some((record) => record?.id === entry.id))
    return `${entry.id}: duplicate staged internal ID.`;
  if (entry.mappingOnly) {
    if (!category || !existing)
      return `${entry.id}: mapping repair requires an existing character or weapon.`;
  } else if (existing)
    return `${entry.id}: internal ID already exists. Use a mapping repair for an existing entity.`;
  if (typeof entry.name !== 'string' || !entry.name.trim())
    return `${entry.id}: enter an entity name.`;
  if (category) {
    const numericId = normalizeHoyolabId(entry.hoyolabId);
    const otherCategory = category === 'characters' ? 'weapons' : 'characters';
    const error = mappingConflict(
      category,
      existingMappings[category],
      numericId,
      entry.id,
      existingMappings[otherCategory]
    );
    if (error) return `${entry.id}: ${error}`;
    const conflict = [
      ...otherEntries,
      ...(peers[`${otherCategory}.json`] || []),
    ].find((record) => normalizeHoyolabId(record?.hoyolabId) === numericId);
    if (conflict)
      return `HoYoLAB ID ${numericId} is already staged for ${conflict.id}.`;
  }
  if (!entry.mappingOnly) {
    const shapeErrors = databaseRecordErrors([entry], filename);
    if (shapeErrors.length) return shapeErrors[0];
    const referenceErrors = materialReferenceErrors(
      entry,
      filename,
      (materialFile) =>
        getProposedMaterialRecords(materialFile, peers, databases)
    );
    if (referenceErrors.length) return referenceErrors[0];
  }
  const tierIds = new Set(
    Object.values(entry.tiers || {}).map((tier) => tier.id)
  );
  for (const record of [...databases[filename], ...otherEntries]) {
    if (tierIds.has(record?.id))
      return `${entry.id}: tier ID ${record.id} conflicts with a top-level ID.`;
    for (const tier of Object.values(record?.tiers || {})) {
      if (tier?.id === entry.id)
        return `${entry.id}: top-level ID conflicts with an existing tier ID.`;
      if (tierIds.has(tier?.id))
        return `${entry.id}: duplicate tier ID ${tier.id}.`;
    }
  }
  return null;
}

export function validateStaging(
  staged,
  databases = BUILDER_DATABASES,
  existingMappings = mappings,
  onlyFile = null
) {
  for (const [filename, entries] of Object.entries(staged)) {
    if (onlyFile && filename !== onlyFile) continue;
    if (!Object.hasOwn(databases, filename))
      return `Unsupported database file ${filename}.`;
    if (!Array.isArray(entries)) return `${filename}: expected an array.`;
    for (const [index, entry] of entries.entries()) {
      const peers = {
        ...staged,
        [filename]: entries.filter((_, otherIndex) => index !== otherIndex),
      };
      const error = validateStagedItem(
        filename,
        entry,
        peers,
        databases,
        existingMappings
      );
      if (error) return error;
    }
  }
  return null;
}

export function collectStagedPayload(staged) {
  const stagedData = {};
  const stagedMappings = { characters: {}, weapons: {} };
  for (const [filename, entries] of Object.entries(staged)) {
    if (!Object.hasOwn(BUILDER_DATABASES, filename))
      throw new Error(`Unsupported database file ${filename}.`);
    const category = mappingCategory(filename);
    const errors = databaseIdErrors(entries, filename);
    if (errors.length) throw new Error(errors[0]);
    const shapeErrors = databaseRecordErrors(
      entries.filter((entry) => !entry.mappingOnly),
      filename
    );
    if (shapeErrors.length) throw new Error(shapeErrors[0]);
    stagedData[filename] = [];
    for (const { hoyolabId, mappingOnly, ...entry } of entries) {
      if (mappingOnly && !category)
        throw new Error(`${filename}: mapping repair is unsupported.`);
      if (category) {
        const numericId = normalizeHoyolabId(hoyolabId);
        const otherCategory =
          category === 'characters' ? 'weapons' : 'characters';
        const error = mappingConflict(
          category,
          stagedMappings[category],
          numericId,
          entry.id,
          stagedMappings[otherCategory]
        );
        if (error) throw new Error(`${entry.id}: ${error}`);
        stagedMappings[category][numericId] = entry.id;
      }
      if (!mappingOnly) {
        const normalized = normalizeMaterialReferences(entry, filename);
        const referenceErrors = materialReferenceErrors(
          normalized,
          filename,
          (materialFile) => getProposedMaterialRecords(materialFile, staged)
        );
        if (referenceErrors.length) throw new Error(referenceErrors[0]);
        stagedData[filename].push(normalized);
      }
    }
  }
  return { stagedData, stagedMappings };
}
