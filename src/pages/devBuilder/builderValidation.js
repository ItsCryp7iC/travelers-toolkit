import { useMemo } from 'react';
import { MATERIAL_REFERENCE_FILES } from '../../utils/hoyolabIntegrity';
import {
  getProposedMaterialRecords,
  BUILDER_DATABASES,
} from './builderMappings';

// Drafts may use a display name or canonical ID, but only from the required
// material category. Tier records and unstaged queues never participate.
export function buildMaterialLookupMap(
  stagedUpdates,
  databases = BUILDER_DATABASES
) {
  const lookup = {};
  for (const fields of Object.values(MATERIAL_REFERENCE_FILES)) {
    for (const [field, filename] of Object.entries(fields)) {
      const index = Object.create(null);
      const records = getProposedMaterialRecords(
        filename,
        stagedUpdates,
        databases
      );
      // Canonical IDs take priority over alias names.
      for (const record of records) {
        if (record?.name)
          index[record.name] = Object.hasOwn(index, record.name)
            ? null
            : record.id;
      }
      for (const record of records)
        if (record?.id) index[record.id] = record.id;
      lookup[field] = index;
    }
  }
  return lookup;
}

export function useMaterialLookupMap(stagedUpdates) {
  return useMemo(() => buildMaterialLookupMap(stagedUpdates), [stagedUpdates]);
}
