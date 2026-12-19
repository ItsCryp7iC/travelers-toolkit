// Shared by the browser, CLI integrity checker and generated database updater.
export const TRAVELER_IDS = ['10000005', '10000007'];
export const MANEKIN_IDS = ['10000117', '10000118'];
export const TRAVELER_VARIANTS = [
  'Anemo',
  'Geo',
  'Electro',
  'Dendro',
  'Hydro',
  'Pyro',
  'Cryo',
].map((element) => `Traveler${element}`);
export const MAPPING_CATEGORIES = ['characters', 'weapons'];

export function normalizeHoyolabId(value) {
  const id = typeof value === 'string' ? value.trim() : '';
  return /^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id))
    ? id
    : null;
}

// JSON.parse silently drops duplicate object keys. Check the original tokens too.
export function parseDatabaseJson(source, filename) {
  let data;
  try {
    data = JSON.parse(source);
  } catch (error) {
    throw new Error(`${filename}: ${error.message}`, { cause: error });
  }
  const stack = [];
  for (const match of source.matchAll(
    /"(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|[{}[\]]/g
  )) {
    const token = match[0];
    if (token === '{' || token === '[') stack.push(new Set());
    else if (token === '}' || token === ']') stack.pop();
    else if (token.endsWith(':')) {
      const key = JSON.parse(token.slice(0, -1));
      const keys = stack.at(-1);
      if (keys.has(key))
        throw new Error(`${filename}: duplicate JSON key ${key}`);
      keys.add(key);
    }
  }
  return data;
}

export function databaseIdErrors(records, label) {
  if (!Array.isArray(records)) return [`${label}: expected an array`];
  const ids = new Set();
  const tierIds = new Set();
  const errors = [];
  for (const record of records) {
    if (!record || typeof record.id !== 'string' || !record.id.trim()) {
      errors.push(`${label}: missing internal ID`);
      continue;
    }
    if (ids.has(record.id))
      errors.push(`${label}: duplicate internal ID ${record.id}`);
    ids.add(record.id);
    if (record.tiers !== undefined) {
      if (
        !record.tiers ||
        typeof record.tiers !== 'object' ||
        Array.isArray(record.tiers)
      ) {
        errors.push(`${label}: invalid tiers for ${record.id}`);
        continue;
      }
      for (const tier of Object.values(record.tiers)) {
        if (!tier || typeof tier.id !== 'string' || !tier.id.trim())
          errors.push(`${label}: missing tier ID in ${record.id}`);
        else if (tierIds.has(tier.id))
          errors.push(`${label}: duplicate tier ID ${tier.id}`);
        else tierIds.add(tier.id);
      }
    }
  }
  for (const id of ids) {
    if (tierIds.has(id))
      errors.push(`${label}: top-level ID ${id} conflicts with a tier ID`);
  }
  return errors;
}

// Canonical material references are category-specific top-level IDs. Traveler
// variants use their separate rotating-talent schema and are not builder entries.
export const MATERIAL_REFERENCE_FILES = {
  'characters.json': {
    world_boss_material_id: 'normal_boss.json',
    weekly_boss_material_id: 'weekly_boss.json',
    talent_material_family_id: 'talent_materials.json',
    enemy_material_family_id: 'common_enemy.json',
    local_specialty_id: 'local_specialty.json',
    gem_family_id: 'character_gems.json',
  },
  'weapons.json': {
    ascension_material_family_id: 'weapon_ascension.json',
    enhancement_material_family_id: 'elite_enemy.json',
    enemy_material_family_id: 'common_enemy.json',
  },
};

export function normalizeMaterialReferences(record, filename) {
  const fields = MATERIAL_REFERENCE_FILES[filename];
  if (!fields || !record?.materials || record.mappingOnly) return record;
  const materials = { ...record.materials };
  for (const field of Object.keys(fields)) {
    if (typeof materials[field] === 'string')
      materials[field] = materials[field].trim();
  }
  return { ...record, materials };
}

export function materialReferenceErrors(record, filename, getRecords) {
  const errors = [];
  for (const [field, materialFile] of Object.entries(
    MATERIAL_REFERENCE_FILES[filename] || {}
  )) {
    const label = `${filename}: ${record.id} materials.${field}`;
    const value = record.materials?.[field];
    if (typeof value !== 'string' || !value.trim()) {
      errors.push(`${label} is required.`);
      continue;
    }
    const records = getRecords(materialFile);
    if (
      !Array.isArray(records) ||
      !records.some((material) => material?.id === value.trim())
    ) {
      errors.push(
        `${label}: "${value.trim()}" requires a top-level ID from ${materialFile}. Use an existing ID or stage the required material first.`
      );
    }
  }
  return errors;
}

// Builder-supported canonical record shapes. Every standard character and
// weapon has required material fields in the audited canonical datasets.
const RECORD_FIELDS = {
  'characters.json': {
    strings: ['rarity', 'weapon_type', 'element'],
    numbers: ['release_order'],
  },
  'weapons.json': {
    strings: ['rarity', 'type'],
    numbers: ['release_order'],
  },
  'normal_boss.json': {
    category: 'normal_boss',
    strings: ['type', 'boss_name', 'region'],
    numbers: ['sortOrder'],
  },
  'weekly_boss.json': {
    category: 'weekly_boss',
    strings: ['type', 'boss_name', 'region'],
    numbers: ['sortOrder'],
  },
  'local_specialty.json': { strings: ['region'], numbers: ['sortOrder'] },
  'talent_materials.json': {
    strings: ['region', 'domain'],
    tiers: true,
    days: true,
  },
  'weapon_ascension.json': {
    strings: ['region', 'domain'],
    tiers: true,
    days: true,
  },
  'common_enemy.json': {
    category: 'common_enemy',
    strings: ['type'],
    tiers: true,
  },
  'elite_enemy.json': {
    category: 'elite_enemy',
    strings: ['type'],
    tiers: true,
  },
};

export function databaseRecordErrors(records, filename) {
  const errors = databaseIdErrors(records, filename);
  const schema = RECORD_FIELDS[filename];
  if (!schema || errors.length) return errors;
  for (const record of records) {
    const label = `${filename}: ${record.id}`;
    if (typeof record.name !== 'string' || !record.name.trim())
      errors.push(`${label}: missing name`);
    for (const field of schema.strings || []) {
      if (typeof record[field] !== 'string')
        errors.push(`${label}: ${field} must be a string`);
    }
    if (schema.category && record.type !== schema.category)
      errors.push(`${label}: type must be ${schema.category}`);
    for (const field of schema.numbers || []) {
      if (!Number.isFinite(record[field]))
        errors.push(`${label}: ${field} must be a finite number`);
    }
    for (const field of Object.keys(MATERIAL_REFERENCE_FILES[filename] || {})) {
      if (
        typeof record.materials?.[field] !== 'string' ||
        !record.materials[field].trim()
      ) {
        errors.push(`${label} materials.${field} is required.`);
      }
    }
    if (schema.tiers) {
      if (!record.tiers || Object.keys(record.tiers).length === 0)
        errors.push(`${label}: missing material tiers`);
      else
        for (const tier of Object.values(record.tiers)) {
          if (
            typeof tier.name !== 'string' ||
            !tier.name.trim() ||
            !Number.isFinite(tier.sortOrder)
          )
            errors.push(`${label}: invalid tier ${tier.id}`);
        }
    }
    if (
      schema.days &&
      (!Array.isArray(record.days) ||
        record.days.some((day) => !Number.isInteger(day)))
    )
      errors.push(`${label}: invalid domain days`);
  }
  return errors;
}

export function auditHoyolabMappings({
  characters,
  weapons,
  travelers,
  mappings,
}) {
  const errors = [
    ...databaseIdErrors(characters, 'characters'),
    ...databaseIdErrors(weapons, 'weapons'),
    ...databaseIdErrors(travelers, 'traveler'),
  ];
  const categories = {};
  const violations = {
    invalidTargets: 0,
    conflictingMappings: 0,
    duplicateDatabaseIds: errors.filter((error) =>
      /duplicate (internal|tier) ID/.test(error)
    ).length,
    invalidNumericIds: 0,
  };
  if (mappings && typeof mappings === 'object' && !Array.isArray(mappings)) {
    for (const category of Object.keys(mappings))
      if (!MAPPING_CATEGORIES.includes(category))
        errors.push(`Unexpected mapping category ${category}`);
  }
  const numericIds = new Map();
  const travelerSet = new Set(
    (Array.isArray(travelers) ? travelers : []).map((record) => record?.id)
  );
  for (const id of TRAVELER_VARIANTS) {
    if (!travelerSet.has(id)) errors.push(`Missing Traveler variant ${id}`);
  }
  for (const id of travelerSet) {
    if (!TRAVELER_VARIANTS.includes(id))
      errors.push(`Unexpected Traveler variant ${id}`);
  }
  for (const category of MAPPING_CATEGORIES) {
    const records = category === 'characters' ? characters : weapons;
    const ids = new Set(
      (Array.isArray(records) ? records : []).map((record) => record?.id)
    );
    if (category === 'characters') {
      for (const id of travelerSet) {
        if (ids.has(id)) {
          violations.duplicateDatabaseIds++;
          errors.push(`characters: duplicate Traveler internal ID ${id}`);
        }
      }
      if (ids.has('Traveler'))
        errors.push('characters: reserved internal ID Traveler');
    }
    const mapped = new Set();
    const map = mappings?.[category];
    if (!map || typeof map !== 'object' || Array.isArray(map))
      errors.push(`${category}: invalid mapping category`);
    else {
      for (const [numericId, target] of Object.entries(map)) {
        if (normalizeHoyolabId(numericId) !== numericId) {
          violations.invalidNumericIds++;
          errors.push(`${category}: invalid numeric ID ${numericId}`);
          continue;
        }
        if (numericIds.has(numericId)) {
          violations.conflictingMappings++;
          errors.push(
            `Numeric ID ${numericId} is present in both mapping categories`
          );
        }
        numericIds.set(numericId, category);
        if (category === 'characters' && TRAVELER_IDS.includes(numericId)) {
          if (target !== 'Traveler') {
            violations.conflictingMappings++;
            errors.push(`${numericId}: expected Traveler, found ${target}`);
          }
          continue;
        }
        if (MANEKIN_IDS.includes(numericId)) {
          violations.conflictingMappings++;
          errors.push(`${numericId}: Manekin is intentionally excluded`);
          continue;
        }
        if (!ids.has(target)) {
          violations.invalidTargets++;
          errors.push(
            `${category}: ${numericId} references invalid target ${target}`
          );
        } else if (mapped.has(target)) {
          violations.conflictingMappings++;
          errors.push(`${category}: multiple mappings target ${target}`);
        } else mapped.add(target);
      }
    }
    if (category === 'characters') {
      for (const id of TRAVELER_IDS)
        if (map?.[id] !== 'Traveler')
          errors.push(`Missing required Traveler mapping ${id}`);
    }
    const missing = [...ids].filter((id) => !mapped.has(id));
    categories[category] = { total: ids.size, mapped: mapped.size, missing };
  }
  return {
    categories,
    errors,
    violations,
    exclusions: MANEKIN_IDS,
    travelerVariants: TRAVELER_VARIANTS,
    healthy:
      errors.length === 0 &&
      MAPPING_CATEGORIES.every(
        (category) => categories[category].missing.length === 0
      ),
  };
}

export function mappingConflict(
  category,
  map,
  numericId,
  target,
  otherMap = {}
) {
  if (!numericId)
    return 'Enter a positive whole-number HoYoLAB ID using digits only.';
  if (!target) return 'Enter a name that generates an internal ID.';
  if (
    TRAVELER_IDS.includes(numericId) ||
    MANEKIN_IDS.includes(numericId) ||
    (category === 'characters' &&
      (target === 'Traveler' || TRAVELER_VARIANTS.includes(target)))
  )
    return 'This ID is reserved for Traveler or Manekin.';
  if (!map || typeof map !== 'object' || Array.isArray(map))
    return 'Existing mapping category is invalid. Repair the mapping database first.';
  if (otherMap && Object.hasOwn(otherMap, numericId))
    return `HoYoLAB ID ${numericId} is already used in the other mapping category.`;
  if (Object.hasOwn(map, numericId) && map[numericId] !== target)
    return `HoYoLAB ID ${numericId} is already mapped to ${map[numericId]}.`;
  const previous = Object.keys(map).find(
    (id) => map[id] === target && id !== numericId
  );
  if (previous) return `${target} is already mapped to HoYoLAB ID ${previous}.`;
  return null;
}
