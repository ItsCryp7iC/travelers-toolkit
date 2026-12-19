import { useState, useEffect, useCallback } from 'react';
import { parseDatabaseJson } from '../../utils/hoyolabIntegrity';

const STAGING_KEY = 'devBuilder_stagedUpdates';
const INITIAL_STAGED_STATE = {
  'characters.json': [],
  'weapons.json': [],
  'normal_boss.json': [],
  'local_specialty.json': [],
  'weekly_boss.json': [],
  'talent_materials.json': [],
  'weapon_ascension.json': [],
  'common_enemy.json': [],
  'elite_enemy.json': [],
};

function readSavedStaging() {
  let raw;
  try {
    raw = localStorage.getItem(STAGING_KEY);
  } catch {
    return {
      staged: INITIAL_STAGED_STATE,
      recovery: {
        raw: null,
        error:
          'Saved staging could not be read. Reload to retry, or explicitly reset staging.',
      },
    };
  }
  if (raw === null) return { staged: INITIAL_STAGED_STATE, recovery: null };
  try {
    const parsed = parseDatabaseJson(raw, 'Saved DB Builder staging');
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      Object.entries(parsed).some(
        ([filename, entries]) =>
          !Object.hasOwn(INITIAL_STAGED_STATE, filename) ||
          !Array.isArray(entries)
      )
    ) {
      throw new Error(
        'Saved staging must contain supported database filenames with array values.'
      );
    }
    for (const [filename, entries] of Object.entries(parsed)) {
      const invalidIndex = entries.findIndex(
        (entry) =>
          entry === null || typeof entry !== 'object' || Array.isArray(entry)
      );
      if (invalidIndex !== -1) {
        throw new Error(
          `Saved staging ${filename}[${invalidIndex}] must be a record object.`
        );
      }
    }
    return { staged: { ...INITIAL_STAGED_STATE, ...parsed }, recovery: null };
  } catch (error) {
    // Retain the exact original bytes in storage and expose them for recovery.
    return {
      staged: INITIAL_STAGED_STATE,
      recovery: { raw, error: error.message },
    };
  }
}

export function useBuilderStaging() {
  const [initial] = useState(readSavedStaging);
  const [stagedUpdates, setStagedUpdates] = useState(initial.staged);
  const [recovery, setRecovery] = useState(initial.recovery);
  const [storageError, setStorageError] = useState(null);

  useEffect(() => {
    if (recovery) return;
    try {
      localStorage.setItem(STAGING_KEY, JSON.stringify(stagedUpdates));
      setStorageError(null);
    } catch {
      setStorageError(
        'Staging could not be saved locally. Keep this page open and export your work before leaving.'
      );
    }
  }, [stagedUpdates, recovery]);

  const handleClearStaging = useCallback(() => {
    try {
      localStorage.removeItem(STAGING_KEY);
      setStagedUpdates({ ...INITIAL_STAGED_STATE });
      setRecovery(null);
      setStorageError(null);
    } catch {
      setStorageError(
        'Saved staging could not be cleared. Check browser storage permissions and retry.'
      );
    }
  }, []);

  return {
    stagedUpdates,
    setStagedUpdates,
    handleClearStaging,
    recovery,
    storageError,
  };
}
