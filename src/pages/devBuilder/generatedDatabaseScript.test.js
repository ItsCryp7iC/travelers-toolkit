// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { generateNodeScript } from './builderScripts';
import characters from '../../data/characters.json';
import weapons from '../../data/weapons.json';
import normalBoss from '../../data/normal_boss.json';
import {
  TRAVELER_VARIANTS,
  MATERIAL_REFERENCE_FILES,
} from '../../utils/hoyolabIntegrity';
import weaponAscension from '../../data/weapon_ascension.json';

let root, dataDir;
const file = (name) => path.join(dataDir, name);
const read = (name) => JSON.parse(fs.readFileSync(file(name), 'utf8'));
const write = (name, value) =>
  fs.writeFileSync(file(name), JSON.stringify(value, null, 2));
const baseChar = {
  ...characters[0],
  id: 'OldChar',
  name: 'Old Char',
  release_order: 2,
};
const baseWeapon = {
  ...weapons[0],
  id: 'OldWeapon',
  name: 'Old Weapon',
  release_order: 2,
};
const char = {
  ...baseChar,
  id: 'NewChar',
  name: 'New Char',
  release_order: 1,
  hoyolabId: '10000999',
};
const weapon = {
  ...baseWeapon,
  id: 'NewWeapon',
  name: 'New Weapon',
  release_order: 1,
  hoyolabId: '19999',
};
const initialMap = {
  characters: {
    10000005: 'Traveler',
    10000007: 'Traveler',
    10000002: 'OldChar',
  },
  weapons: { 11501: 'OldWeapon' },
};
const snapshot = () =>
  Object.fromEntries(
    fs
      .readdirSync(dataDir)
      .map((name) => [name, fs.readFileSync(file(name), 'utf8')])
  );
function run(staged, transform = (script) => script) {
  const filename = path.join(root, 'update_db.cjs');
  fs.writeFileSync(filename, transform(generateNodeScript(staged)));
  return spawnSync(process.execPath, [filename], { encoding: 'utf8' });
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'toolkit db with spaces-'));
  dataDir = path.join(root, 'src', 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  write('characters.json', [baseChar]);
  write('weapons.json', [baseWeapon]);
  write(
    'traveler.json',
    TRAVELER_VARIANTS.map((id) => ({ id }))
  );
  write('hoyolabMap.json', initialMap);
  const dependencyFiles = new Set(
    Object.values(MATERIAL_REFERENCE_FILES).flatMap(Object.values)
  );
  for (const filename of dependencyFiles) {
    fs.copyFileSync(path.resolve('src/data', filename), file(filename));
  }
  write('normal_boss.json', [
    { ...normalBoss[0], id: 'OldMat', name: 'Old Mat', sortOrder: 2 },
    ...normalBoss,
  ]);
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('generated update_db.cjs', () => {
  it('adds records and mappings, sorts, preserves unchanged files and safely reruns', () => {
    const staged = {
      'characters.json': [
        {
          ...char,
          materials: { ...char.materials, world_boss_material_id: ' NewMat ' },
        },
      ],
      'weapons.json': [
        {
          ...weapon,
          materials: {
            ...weapon.materials,
            ascension_material_family_id: ' NewWeaponFamily ',
          },
        },
      ],
      'weapon_ascension.json': [
        {
          ...weaponAscension[0],
          id: 'NewWeaponFamily',
          name: 'New Weapon Family',
          tiers: Object.fromEntries(
            Object.entries(weaponAscension[0].tiers).map(([key, tier]) => [
              key,
              {
                ...tier,
                id: `Fixture${tier.id}`,
                name: `Fixture ${tier.name}`,
              },
            ])
          ),
        },
      ],
      'normal_boss.json': [
        { ...normalBoss[0], id: 'NewMat', name: 'New Mat', sortOrder: 1 },
      ],
    };
    const travelerBefore = fs.readFileSync(file('traveler.json'), 'utf8');
    const first = run(staged);
    expect(first.status, first.stderr).toBe(0);
    expect(read('characters.json').map((x) => x.id)).toEqual([
      'NewChar',
      'OldChar',
    ]);
    expect(read('characters.json')[0]).not.toHaveProperty('hoyolabId');
    expect(read('weapons.json').map((x) => x.id)).toEqual([
      'NewWeapon',
      'OldWeapon',
    ]);
    expect(
      read('normal_boss.json')
        .map((x) => x.id)
        .slice(0, 2)
    ).toEqual(['NewMat', 'OldMat']);
    expect(read('characters.json')[0].materials.world_boss_material_id).toBe(
      'NewMat'
    );
    expect(read('weapons.json')[0].materials.ascension_material_family_id).toBe(
      'NewWeaponFamily'
    );
    expect(read('hoyolabMap.json').characters['10000999']).toBe('NewChar');
    expect(read('hoyolabMap.json').weapons['19999']).toBe('NewWeapon');
    expect(fs.readFileSync(file('traveler.json'), 'utf8')).toBe(travelerBefore);
    const before = snapshot();
    const times = Object.fromEntries(
      Object.keys(before).map((name) => [name, fs.statSync(file(name)).mtimeMs])
    );
    const second = run(staged);
    expect(second.status, second.stderr).toBe(0);
    expect(second.stdout).toContain('0 file(s) changed');
    expect(snapshot()).toEqual(before);
    for (const name of Object.keys(times))
      expect(fs.statSync(file(name)).mtimeMs).toBe(times[name]);
  });

  it('supports a material-only export without reading missing HoYoLAB or character databases', () => {
    for (const filename of fs.readdirSync(dataDir)) {
      if (filename !== 'normal_boss.json') fs.rmSync(file(filename));
    }
    const result = run({
      'normal_boss.json': [
        { ...normalBoss[0], id: 'NewMat', name: 'New Mat', sortOrder: 1 },
      ],
    });
    expect(result.status, result.stderr).toBe(0);
    expect(
      read('normal_boss.json')
        .map((record) => record.id)
        .slice(0, 2)
    ).toEqual(['NewMat', 'OldMat']);
    expect(fs.readdirSync(dataDir)).toEqual(['normal_boss.json']);
  });

  it.each([
    {
      'characters.json': [
        char,
        { ...char, id: 'AnotherChar', name: 'Another Char' },
      ],
    },
    {
      'weapons.json': [
        weapon,
        { ...weapon, id: 'AnotherWeapon', name: 'Another Weapon' },
      ],
    },
    {
      'characters.json': [char],
      'weapons.json': [{ ...weapon, hoyolabId: char.hoyolabId }],
    },
  ])(
    'rejects simultaneous staged numeric-ID conflicts before export',
    (staged) => {
      expect(() => generateNodeScript(staged)).toThrow(
        /already mapped|already used/
      );
    }
  );

  it('repairs a missing mapping without rewriting canonical data or reading material files', () => {
    for (const filename of new Set(
      Object.values(MATERIAL_REFERENCE_FILES).flatMap(Object.values)
    ))
      fs.rmSync(file(filename));
    write('hoyolabMap.json', {
      ...initialMap,
      characters: { 10000005: 'Traveler', 10000007: 'Traveler' },
    });
    const before = fs.readFileSync(file('characters.json'), 'utf8');
    const result = run({
      'characters.json': [
        { ...baseChar, hoyolabId: '10000002', mappingOnly: true },
      ],
    });
    expect(result.status, result.stderr).toBe(0);
    expect(read('hoyolabMap.json').characters['10000002']).toBe('OldChar');
    expect(fs.readFileSync(file('characters.json'), 'utf8')).toBe(before);
  });

  it('adds a missing mapping for an identical existing record', () => {
    write('hoyolabMap.json', { ...initialMap, weapons: {} });
    const result = run({
      'weapons.json': [{ ...baseWeapon, hoyolabId: '11501' }],
    });
    expect(result.status, result.stderr).toBe(0);
    expect(read('hoyolabMap.json').weapons['11501']).toBe('OldWeapon');
    expect(read('weapons.json')).toEqual([baseWeapon]);
  });

  it.each([
    [
      {
        'characters.json': [char],
        'weapons.json': [{ ...weapon, hoyolabId: '11501' }],
      },
      /already mapped/,
    ],
    [
      {
        'characters.json': [char],
        'weapons.json': [{ ...weapon, id: 'OldWeapon' }],
      },
      /conflicting data/,
    ],
    [
      {
        'normal_boss.json': [
          { ...normalBoss[0], id: 'OldMat', name: 'Different' },
        ],
      },
      /conflicting data/,
    ],
  ])('rejects conflicts before writing', (staged, message) => {
    const before = snapshot();
    const result = run(staged);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(message);
    expect(snapshot()).toEqual(before);
  });

  it('rejects duplicate staged IDs during generation and runtime', () => {
    expect(() =>
      generateNodeScript({ 'characters.json': [char, char] })
    ).toThrow(/duplicate internal ID/);
    const before = snapshot();
    const result = run({ 'characters.json': [char] }, (script) =>
      script.replace(
        'const stagedMappings =',
        'stagedData["characters.json"].push(stagedData["characters.json"][0]);\nconst stagedMappings ='
      )
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('duplicate internal ID');
    expect(snapshot()).toEqual(before);
  });

  it.each(['{broken', '{"characters": {}, "characters": {}, "weapons": {}}'])(
    'aborts on invalid or duplicate-key JSON',
    (raw) => {
      fs.writeFileSync(file('hoyolabMap.json'), raw);
      const before = snapshot();
      const result = run({ 'characters.json': [char] });
      expect(result.status).toBe(1);
      expect(snapshot()).toEqual(before);
    }
  );

  it('rejects staged records missing canonical shape and invalid data on disk', () => {
    expect(() =>
      generateNodeScript({
        'characters.json': [
          { id: 'BadChar', name: 'Bad Char', hoyolabId: '10000999' },
        ],
      })
    ).toThrow(/rarity/);
    write('weapons.json', [{ id: 'OldWeapon', name: 'Old Weapon' }]);
    const before = snapshot();
    const result = run({ 'characters.json': [char] });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('rarity');
    expect(snapshot()).toEqual(before);
  });

  it.each([
    ['characters.json', 'world_boss_material_id', ''],
    ['characters.json', 'world_boss_material_id', '  '],
    ['characters.json', 'world_boss_material_id', 'DvalinsPlume'],
    ['characters.json', 'talent_material_family_id', 'TeachingsOfFreedom'],
    ['weapons.json', 'ascension_material_family_id', undefined],
    ['weapons.json', 'ascension_material_family_id', '  '],
    ['weapons.json', 'ascension_material_family_id', 'UnknownMaterial'],
    ['weapons.json', 'enhancement_material_family_id', 'Slime'],
    ['weapons.json', 'enemy_material_family_id', 'SlimeCondensate'],
  ])(
    'independently rejects invalid generated references in %s %s (%s) before any write',
    (filename, field, value) => {
      const staged = {
        'normal_boss.json': [
          { ...normalBoss[0], id: 'PlannedDrop', name: 'Planned Drop' },
        ],
        'characters.json': [char],
        'weapons.json': [weapon],
      };
      const before = snapshot();
      // Mutate the generated payload to bypass browser validation deliberately.
      const result = run(staged, (script) =>
        script.replace(
          'const stagedMappings =',
          `stagedData[${JSON.stringify(filename)}][0].materials[${JSON.stringify(field)}] = ${JSON.stringify(value)};\nconst stagedMappings =`
        )
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(field);
      expect(snapshot()).toEqual(before);
    }
  );

  it('normalizes valid surrounding whitespace independently in generated code', () => {
    const value = `  ${weapon.materials.ascension_material_family_id}  `;
    const result = run({ 'weapons.json': [weapon] }, (script) =>
      script.replace(
        'const stagedMappings =',
        `stagedData["weapons.json"][0].materials.ascension_material_family_id = ${JSON.stringify(value)};\nconst stagedMappings =`
      )
    );
    expect(result.status, result.stderr).toBe(0);
    expect(
      read('weapons.json').find((record) => record.id === weapon.id).materials
        .ascension_material_family_id
    ).toBe(value.trim());
    expect(run({ 'weapons.json': [weapon] }).stdout).toContain(
      '0 file(s) changed'
    );
  });

  it('validates only the material categories needed for a new weapon', () => {
    for (const filename of [
      'normal_boss.json',
      'weekly_boss.json',
      'local_specialty.json',
      'talent_materials.json',
      'character_gems.json',
    ])
      fs.rmSync(file(filename));
    const result = run({ 'weapons.json': [weapon] });
    expect(result.status, result.stderr).toBe(0);
    expect(read('weapons.json').some((entry) => entry.id === weapon.id)).toBe(
      true
    );
  });

  it('rolls back character and weapon replacements when the mapping write fails', () => {
    const before = snapshot();
    const result = run(
      { 'characters.json': [char], 'weapons.json': [weapon] },
      (script) =>
        script.replace(
          "const path = require('path');",
          "const path = require('path');\nconst rename = fs.renameSync; fs.renameSync = (from, to) => { if (from.endsWith('.tmp') && to.endsWith('hoyolabMap.json')) throw new Error('simulated write failure'); return rename(from, to); };"
        )
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('simulated write failure');
    expect(snapshot()).toEqual(before);
  });
});
