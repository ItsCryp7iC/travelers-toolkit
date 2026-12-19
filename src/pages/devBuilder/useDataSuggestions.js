import { useMemo } from 'react';
import { getProposedMaterialRecords } from './builderMappings';

function unique(items) {
  return [...new Set(items.filter(Boolean).sort())];
}

export function useDataSuggestions(stagedUpdates) {
  return useMemo(() => {
    const names = (filename) =>
      unique(
        getProposedMaterialRecords(filename, stagedUpdates).map(
          (record) => record.name
        )
      );
    const mobMaterial = names('common_enemy.json');
    return {
      worldBoss: names('normal_boss.json'),
      weeklyBoss: names('weekly_boss.json'),
      talentBook: names('talent_materials.json'),
      mobMaterial,
      localSpec: names('local_specialty.json'),
      gemstone: unique(
        getProposedMaterialRecords('character_gems.json', stagedUpdates).map(
          (record) => record.id
        )
      ),
      ascensionMat: names('weapon_ascension.json'),
      eliteMat: names('elite_enemy.json'),
      mobMat: mobMaterial,
    };
  }, [stagedUpdates]);
}
