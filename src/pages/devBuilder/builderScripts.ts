/// <reference types="vite/client" />
import { collectStagedPayload } from './builderMappings';
import integritySource from '../../utils/hoyolabIntegrity.js?raw';
import runtimeSource from './updateDatabaseRuntime.txt?raw';

export function generateNodeScript(
  stagedUpdates: Record<string, unknown[]>
): string {
  const { stagedData, stagedMappings } = collectStagedPayload(stagedUpdates);
  // Embed the shared standalone declarations so downloaded scripts need no repository imports.
  return `const fs = require('fs');
const path = require('path');

const stagedData = ${JSON.stringify(stagedData, null, 2)};
const stagedMappings = ${JSON.stringify(stagedMappings, null, 2)};

${integritySource.replace(/^export /gm, '')}
${runtimeSource}`;
}

export function generateAssetScript(
  stagedUpdates: Record<string, unknown[]>
): string {
  const stagedStr = JSON.stringify(
    stagedUpdates,
    (key, value) => {
      if (key === 'hoyolabId' || key === 'mappingOnly') return undefined;
      if (Array.isArray(value))
        return value.filter((item) => !item?.mappingOnly);
      return value;
    },
    2
  );
  return `const fs = require('fs');
const path = require('path');

// Auto-generated payload
const stagedData = ${stagedStr};

// --- AUTOMATED IMAGE DOWNLOADER ---
const baseDir = __dirname;

const DIR_MAP = {
  "normal_boss.json": "normal_boss_materials",
  "local_specialty.json": "local_specialties",
  "weekly_boss.json": "weekly_boss_materials",
  "talent_materials.json": "talent_materials",
  "weapon_ascension.json": "weapon_ascension_materials",
  "common_enemy.json": "common_enhancement_materials",
  "elite_enemy.json": "elite_enhancement_materials",
  "characters.json": "characters",
  "weapons.json": "weapons"
};

const formatWikiName = (name) => name.replace(/[\\u00AD\\u200B-\\u200D\\uFEFF]/g, '').replace(/[:]/g, '').replace(/ /g, '_');
const toPascalCase = (str) => str
  .replace(/[\\u00AD\\u200B-\\u200D\\uFEFF]/g, '')
  .replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase())
  .replace(/[^a-zA-Z0-9]/g, '');

const itemsToDownload = [];
Object.entries(stagedData).forEach(([filename, items]) => {
  const folderName = DIR_MAP[filename] || "misc";
  let wikiType = 'item';
  if (filename === 'characters.json') wikiType = 'character';
  if (filename === 'weapons.json') wikiType = 'weapon';

  items.forEach(item => {
    if (item.name && !item.tiers) {
      itemsToDownload.push({ name: item.name, wikiType, folderName });
    }
    if (item.tiers) {
      Object.values(item.tiers).forEach(tier => {
        if (tier.name) itemsToDownload.push({ name: tier.name, wikiType, folderName });
      });
    }
  });
});

// Create unique folders based on what is in the queue
const uniqueFolders = [...new Set(itemsToDownload.map(i => i.folderName))];
uniqueFolders.forEach(folder => {
  const dirPath = path.join(baseDir, folder);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

const downloadImage = async (wikiFileName, filepath) => {
  const apiUrl = \`https://genshin-impact.fandom.com/api.php?action=query&titles=File:\${wikiFileName}&prop=imageinfo&iiprop=url&format=json\`;
  const apiResponse = await fetch(apiUrl, { headers: { 'User-Agent': 'TravelersToolkit/1.0' } });
  const apiData = await apiResponse.json();
  const pages = apiData.query.pages;
  const pageId = Object.keys(pages)[0];

  if (pageId === "-1" || !pages[pageId].imageinfo) throw new Error("Not found on Wiki");

  const imgResponse = await fetch(pages[pageId].imageinfo[0].url, { headers: { 'User-Agent': 'TravelersToolkit/1.0' } });
  if (!imgResponse.ok) throw new Error(\`CDN status \${imgResponse.status}\`);

  const arrayBuffer = await imgResponse.arrayBuffer();
  fs.writeFileSync(filepath, Buffer.from(arrayBuffer));
};

const runDownloads = async () => {
  console.log("\\n🚀 Starting Fandom Image Rip...");
  for (const item of itemsToDownload) {
    const finalId = toPascalCase(item.name);
    const savePath = path.join(baseDir, item.folderName, \`\${finalId}.png\`);

    // Skip if we already downloaded it previously
    if (fs.existsSync(savePath)) continue;

    let prefix = "Item_";
    if (item.wikiType === "character") prefix = "";
    if (item.wikiType === "weapon") prefix = "Weapon_";

    const suffix = item.wikiType === "character" ? "_Icon.png" : ".png";
    const wikiFileName = \`\${prefix}\${formatWikiName(item.name)}\${suffix}\`;

    try {
      process.stdout.write(\`Downloading: \${item.name} -> \${finalId}.png... \`);
      await downloadImage(wikiFileName, savePath);
      console.log(\`✅ Success!\`);
    } catch (err) {
      console.log(\`❌ \${err.message}\`);
    }
  }
  console.log("🎉 Asset Rip complete!");
};

runDownloads();`;
}
