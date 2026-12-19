import { describe, it, expect } from 'vitest';
import { formatCharData, formatWeaponData } from './builderFormatters';
import { buildMaterialLookupMap } from './builderValidation';

describe('builderFormatters', () => {
  describe('formatCharData', () => {
    it('formats character correctly and maps materials', () => {
      const data = {
        name: 'Hu Tao',
        rarity: 5,
        weapon_type: 'Polearm',
        element: 'Pyro',
        materials: {
          world_boss_material_id: ' Juvenile Jade ',
          weekly_boss_material_id: ' Bloodjade Branch ',
          talent_material_family_id: ' Diligence ',
          enemy_material_family_id: 'Whopperflower',
          local_specialty_id: 'Silk Flower',
          gem_family_id: 'AgnidusAgate',
        },
      };

      const lookupMap = buildMaterialLookupMap({});

      const result = formatCharData(data, 15, lookupMap);

      expect(result.id).toBe('HuTao');
      expect(result.name).toBe('Hu Tao');
      expect(result.rarity).toBe('★★★★★');
      expect(result.weapon_type).toBe('Polearm');
      expect(result.element).toBe('Pyro');
      expect(result.release_order).toBe(15);

      expect(result.materials.world_boss_material_id).toBe('JuvenileJade');
      expect(result.materials.weekly_boss_material_id).toBe('BloodjadeBranch');
    });
  });

  describe('formatWeaponData', () => {
    it('formats weapon correctly and determines sequence release order', () => {
      const data = {
        name: 'Staff of Homa',
        rarity: 5,
        type: 'Polearm', // block 3
        materials: {
          ascension_material_family_id: ' Aerosiderite ',
          enhancement_material_family_id: ' Abyss Mage ',
          enemy_material_family_id: 'Slime',
        },
      };

      const lookupMap = buildMaterialLookupMap({});

      const existingWeapons = [
        {
          name: 'Primordial Jade Winged-Spear',
          type: 'Polearm',
          rarity: '★★★★★',
          release_order: 5.301,
        },
        {
          name: 'Skyward Spine',
          type: 'Polearm',
          rarity: 5,
          release_order: 5.302,
        },
      ];

      const result = formatWeaponData(data, existingWeapons, lookupMap);

      expect(result.id).toBe('StaffOfHoma');
      expect(result.name).toBe('Staff of Homa');
      expect(result.rarity).toBe('★★★★★');
      expect(result.type).toBe('Polearm');
      expect(result.release_order).toBe(5.303); // Next sequence

      expect(result.materials.ascension_material_family_id).toBe(
        'Aerosiderite'
      );
      expect(result.materials.enemy_material_family_id).toBe('Slime');
    });
  });
});
