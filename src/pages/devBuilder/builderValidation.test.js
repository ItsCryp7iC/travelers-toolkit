import { describe, it, expect } from 'vitest';
import { buildMaterialLookupMap } from './builderValidation';
import {
  validateStaging,
  collectStagedPayload,
  BUILDER_DATABASES,
} from './builderMappings';
import { materialReferenceErrors } from '../../utils/hoyolabIntegrity';
import { formatCharData, formatWeaponData } from './builderFormatters';

const character = {
  ...BUILDER_DATABASES['characters.json'][0],
  id: 'FixtureCharacter',
  name: 'Fixture Character',
  hoyolabId: '10000999',
};
const weapon = {
  ...BUILDER_DATABASES['weapons.json'][0],
  id: 'FixtureWeapon',
  name: 'Fixture Weapon',
  hoyolabId: '19999',
};
const newMaterial = {
  ...BUILDER_DATABASES['normal_boss.json'][0],
  id: 'FixtureBossDrop',
  name: 'Fixture Boss Drop',
};
const stagedChar = (materials) => ({
  'characters.json': [{ ...character, materials }],
});
const stagedWeapon = (materials) => ({
  'weapons.json': [{ ...weapon, materials }],
});
const charField = 'world_boss_material_id';
const weaponField = 'ascension_material_family_id';

describe('category-specific material validation', () => {
  it.each([undefined, '', '   '])(
    'rejects required character material %s',
    (value) => {
      expect(
        validateStaging(
          stagedChar({ ...character.materials, [charField]: value })
        )
      ).toContain(`materials.${charField} is required`);
    }
  );
  it.each([undefined, '', '   '])(
    'rejects required weapon material %s',
    (value) => {
      expect(
        validateStaging(
          stagedWeapon({ ...weapon.materials, [weaponField]: value })
        )
      ).toContain(`materials.${weaponField} is required`);
    }
  );
  it.each(['NoSuchBoss', 'DvalinsPlume', 'Slime', 'SlimeCondensate'])(
    'rejects nonexistent, wrong category or tier character material %s',
    (value) => {
      expect(
        validateStaging(
          stagedChar({ ...character.materials, [charField]: value })
        )
      ).toContain('normal_boss.json');
    }
  );
  it.each([
    'NoSuchFamily',
    'Slime',
    'SlimeCondensate',
    Object.values(BUILDER_DATABASES['weapon_ascension.json'][0].tiers)[0].id,
  ])(
    'rejects nonexistent, wrong category or tier weapon material %s',
    (value) => {
      expect(
        validateStaging(
          stagedWeapon({ ...weapon.materials, [weaponField]: value })
        )
      ).toContain('weapon_ascension.json');
    }
  );
  it('rejects elite-versus-common and world-versus-weekly substitutions', () => {
    expect(
      validateStaging(
        stagedWeapon({
          ...weapon.materials,
          enhancement_material_family_id: 'Slime',
        })
      )
    ).toContain('elite_enemy.json');
    expect(
      validateStaging(
        stagedChar({
          ...character.materials,
          weekly_boss_material_id: 'HurricaneSeed',
        })
      )
    ).toContain('weekly_boss.json');
    expect(
      validateStaging(
        stagedChar({
          ...character.materials,
          talent_material_family_id: 'TeachingsOfFreedom',
        })
      )
    ).toContain('talent_materials.json');
  });
  it('normalizes whitespace and resolves display names and IDs only in their categories', () => {
    const lookup = buildMaterialLookupMap({});
    const draft = {
      ...character,
      rarity: 5,
      materials: { ...character.materials, [charField]: ' Hurricane Seed ' },
    };
    const formatted = formatCharData(draft, 999, lookup);
    expect(formatted.materials[charField]).toBe('HurricaneSeed');
    expect(validateStaging(stagedChar(formatted.materials))).toBeNull();
    const bad = formatCharData(
      { ...draft, materials: { ...draft.materials, [charField]: ' Slime ' } },
      999,
      lookup
    );
    expect(bad.materials[charField]).toBe('Slime');
    expect(validateStaging(stagedChar(bad.materials))).toContain(
      'normal_boss.json'
    );
    const formattedWeapon = formatWeaponData(
      {
        ...weapon,
        rarity: 5,
        materials: {
          ...weapon.materials,
          [weaponField]: ` ${weapon.materials[weaponField]} `,
        },
      },
      [],
      lookup
    );
    expect(formattedWeapon.materials[weaponField]).toBe(
      weapon.materials[weaponField]
    );
  });
  it('accepts a valid staged dependency and rejects its removal, ID edit, or invalid shape', () => {
    const pending = stagedChar({
      ...character.materials,
      [charField]: ' FixtureBossDrop ',
    });
    const staged = { ...pending, 'normal_boss.json': [newMaterial] };
    expect(validateStaging(staged)).toBeNull();
    expect(
      collectStagedPayload(staged).stagedData['characters.json'][0].materials[
        charField
      ]
    ).toBe('FixtureBossDrop');
    expect(buildMaterialLookupMap(staged)[charField]['Fixture Boss Drop']).toBe(
      'FixtureBossDrop'
    );
    for (const materials of [
      [],
      [{ ...newMaterial, id: 'EditedId' }],
      [{ ...newMaterial, type: 'weekly_boss' }],
    ]) {
      const broken = { ...pending, 'normal_boss.json': materials };
      expect(validateStaging(broken)).toContain(charField);
      expect(() => collectStagedPayload(broken)).toThrow();
    }
    expect(
      buildMaterialLookupMap({})[charField]['Fixture Boss Drop']
    ).toBeUndefined();
  });
  it('rejects a staged material with an incompatible category discriminator', () => {
    expect(
      validateStaging({
        'normal_boss.json': [{ ...newMaterial, type: 'weekly_boss' }],
      })
    ).toContain('type must be normal_boss');
  });
  it('prevents staging an existing tier ID as a new family ID', () => {
    const family = BUILDER_DATABASES['weapon_ascension.json'][0];
    const tierId = Object.values(family.tiers)[0].id;
    const entry = {
      ...family,
      id: tierId,
      name: 'Fixture Family',
      tiers: Object.fromEntries(
        Object.entries(family.tiers).map(([key, tier]) => [
          key,
          { ...tier, id: `Fixture${tier.id}` },
        ])
      ),
    };
    expect(validateStaging({ 'weapon_ascension.json': [entry] })).toContain(
      'conflicts with an existing tier ID'
    );
  });
  it('reports all missing materials independently and accepts canonical fixtures', () => {
    expect(
      materialReferenceErrors(
        { id: 'Invalid', materials: {} },
        'characters.json',
        () => []
      )
    ).toHaveLength(6);
    expect(
      materialReferenceErrors(
        { id: 'Invalid', materials: {} },
        'weapons.json',
        () => []
      )
    ).toHaveLength(3);
    expect(validateStaging(stagedChar(character.materials))).toBeNull();
    expect(validateStaging(stagedWeapon(weapon.materials))).toBeNull();
  });
});
