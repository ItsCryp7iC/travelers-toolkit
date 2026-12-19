import { describe, it, expect } from 'vitest';
import characters from '../../data/characters.json';
import { generateNodeScript, generateAssetScript } from './builderScripts';

describe('builderScripts', () => {
  describe('generateNodeScript', () => {
    it('keeps numeric mapping payload separate from canonical records', () => {
      const script = generateNodeScript({
        'characters.json': [
          {
            ...characters[0],
            id: 'TestChar',
            name: 'Test Char',
            hoyolabId: ' 10000999 ',
          },
        ],
      });
      expect(script).toContain('const stagedData = {');
      expect(script).toContain('"id": "TestChar"');
      expect(script).toContain('const stagedMappings = {');
      expect(script).toContain('"10000999": "TestChar"');
      expect(script.split('const stagedMappings')[0]).not.toContain(
        'hoyolabId'
      );
    });
  });

  describe('generateAssetScript', () => {
    it('maps filenames to their appropriate directories', () => {
      const stagedUpdates = {
        'characters.json': [{ name: 'Test Char' }],
        'weapons.json': [{ name: 'Test Weapon' }],
        'talent_materials.json': [
          { tiers: { '4_star': { name: 'Test Talent' } } },
        ],
      };

      const script = generateAssetScript(stagedUpdates);

      expect(script).toContain('"characters.json": "characters"');
      expect(script).toContain('"weapons.json": "weapons"');
      expect(script).toContain('"talent_materials.json": "talent_materials"');

      // Verify items extraction
      expect(script).toContain('Test Char');
      expect(script).toContain('Test Weapon');
      expect(script).toContain('Test Talent');
    });

    it('includes runDownloads function and URL construction', () => {
      const script = generateAssetScript({});

      expect(script).toContain('runDownloads()');
      expect(script).toContain('https://genshin-impact.fandom.com/api.php');
      expect(script).toContain('let prefix = "Item_"');
    });
  });
});
