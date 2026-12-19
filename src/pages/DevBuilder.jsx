import React, { useState } from 'react';
import charactersData from '../utils/characters';
import weaponsData from '../data/weapons.json';

import { useDataSuggestions } from './devBuilder/useDataSuggestions';
import { useBuilderStaging } from './devBuilder/useBuilderStaging';
import { useMaterialLookupMap } from './devBuilder/builderValidation';
import {
  formatCharData,
  formatWeaponData,
} from './devBuilder/builderFormatters';
import { buildMatJson } from './devBuilder/materialBuilders';
import {
  generateNodeScript,
  generateAssetScript,
} from './devBuilder/builderScripts';
import {
  DEFAULT_CHAR,
  DEFAULT_WEAPON,
  MAT_DEFAULTS,
  FILE_MAP,
} from './devBuilder/constants';

import { CharacterForm } from '../components/DevBuilder/CharacterForm';
import { WeaponForm } from '../components/DevBuilder/WeaponForm';
import { MaterialForm } from '../components/DevBuilder/MaterialForm';
import { OutputPanel } from '../components/DevBuilder/OutputPanel';
import { validateStaging, mappingHealth } from './devBuilder/builderMappings';
import { MappingHealth } from '../components/DevBuilder/MappingHealth';
import { StagingModal } from '../components/DevBuilder/StagingModal';

export default function DevBuilder() {
  const [mode, setMode] = useState('material');
  const [outputView, setOutputView] = useState('json');
  const [isStagingModalOpen, setIsStagingModalOpen] = useState(false);
  const {
    stagedUpdates,
    setStagedUpdates,
    handleClearStaging,
    recovery,
    storageError,
  } = useBuilderStaging();

  // Active Form States
  const [charData, setCharData] = useState(DEFAULT_CHAR);
  const [weaponData, setWeaponData] = useState(DEFAULT_WEAPON);
  const [matSubCat, setMatSubCat] = useState('normal_boss');
  const [matData, setMatData] = useState(MAT_DEFAULTS.normal_boss);

  // Accumulator Queues for bulk entry
  const [charQueue, setCharQueue] = useState([]);
  const [weaponQueue, setWeaponQueue] = useState([]);
  const [matQueue, setMatQueue] = useState([]);

  const suggestions = useDataSuggestions(stagedUpdates);
  const materialLookupMap = useMaterialLookupMap(stagedUpdates);

  if (recovery) {
    const downloadRaw = () => {
      const url = URL.createObjectURL(
        new Blob([recovery.raw], { type: 'application/json' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'db-builder-staging-recovery.json';
      link.click();
      URL.revokeObjectURL(url);
    };
    return (
      <section className="bg-[var(--surface)] border border-amber-500/40 rounded-2xl p-6 space-y-3">
        <h1 className="text-xl font-bold text-[var(--text)]">
          Saved staging recovery
        </h1>
        <p role="alert" className="text-amber-400 text-sm">
          {recovery.error} Staging is paused to protect your saved data.
        </p>
        {recovery.raw !== null && (
          <>
            <p className="text-[var(--muted)] text-sm">
              Download or copy the original saved staging before explicitly
              resetting the queue.
            </p>
            <textarea
              aria-label="Original saved staging"
              readOnly
              value={recovery.raw}
              className="w-full h-40 rounded-xl p-3 bg-[var(--bg)] text-[var(--text)] font-mono text-xs"
            />
            <button
              onClick={downloadRaw}
              className="px-4 py-2 rounded-lg border border-[var(--gold)] text-[var(--gold)] text-sm"
            >
              Download original staging
            </button>
          </>
        )}
        <button
          onClick={handleClearStaging}
          className="block px-4 py-2 rounded-lg border border-red-500/50 text-red-400 text-sm"
        >
          Reset saved staging
        </button>
        {storageError && (
          <p role="alert" className="text-red-400 text-sm">
            {storageError}
          </p>
        )}
      </section>
    );
  }

  const handleSubCatChange = (key) => {
    setMatSubCat(key);
    setMatData(MAT_DEFAULTS[key]);
    setMatQueue([]); // Clear queue when switching subcategories
  };

  // Calculate accurate baseline Release Order from JSON
  const baseReleaseOrder = Math.max(
    0,
    ...charactersData.map((character) => character.release_order || 0),
    ...[...stagedUpdates['characters.json'], ...charQueue].map(
      (character) => Number(character?.release_order) || 0
    )
  );

  // Determine what to render based on queue length
  let activeOutputData;
  if (mode === 'character') {
    const currentFormatted = {
      ...formatCharData(charData, baseReleaseOrder + 1, materialLookupMap),
      hoyolabId: charData.hoyolabId.trim(),
    };
    activeOutputData =
      charQueue.length > 0
        ? [...charQueue, currentFormatted]
        : currentFormatted;
  } else if (mode === 'weapon') {
    const allWeapons = [
      ...weaponsData,
      ...weaponQueue,
      ...stagedUpdates['weapons.json'].filter((item) => !item?.mappingOnly),
    ];
    const currentFormatted = {
      ...formatWeaponData(weaponData, allWeapons, materialLookupMap),
      hoyolabId: weaponData.hoyolabId.trim(),
    };
    activeOutputData =
      weaponQueue.length > 0
        ? [...weaponQueue, currentFormatted]
        : currentFormatted;
  } else {
    const generatedMat = buildMatJson(matSubCat, matData, matQueue.length);
    if (matQueue.length > 0) {
      activeOutputData = Array.isArray(generatedMat)
        ? [...matQueue, ...generatedMat]
        : [...matQueue, generatedMat];
    } else {
      activeOutputData = generatedMat;
    }
  }

  const filename = FILE_MAP[mode === 'material' ? matSubCat : mode];
  const itemsToStage = Array.isArray(activeOutputData)
    ? activeOutputData
    : [activeOutputData];
  const nextStaging = {
    ...stagedUpdates,
    [filename]: [...stagedUpdates[filename], ...itemsToStage],
  };
  const formError = validateStaging(
    nextStaging,
    undefined,
    undefined,
    filename
  );
  const activeQueue =
    mode === 'character'
      ? charQueue
      : mode === 'weapon'
        ? weaponQueue
        : matQueue;
  const emptyDraft =
    mode === 'character'
      ? !charData.name.trim() && !charData.hoyolabId.trim()
      : mode === 'weapon'
        ? !weaponData.name.trim() && !weaponData.hoyolabId.trim()
        : false;
  const queuedStaging = {
    ...stagedUpdates,
    [filename]: [...stagedUpdates[filename], ...activeQueue],
  };
  const stageQueueOnly = emptyDraft && activeQueue.length > 0;
  const stageError = stageQueueOnly
    ? validateStaging(queuedStaging, undefined, undefined, filename)
    : formError;
  const stagingError = validateStaging(stagedUpdates);
  const invalidForm = Boolean(formError);
  const invalidStage = Boolean(stageError);
  const activeError = stageQueueOnly ? stageError : formError;
  const materialError = activeError?.includes('materials.')
    ? activeError
    : null;
  const outputContent =
    outputView === 'script'
      ? stagingError
        ? `Resolve staged validation errors before exporting: ${stagingError}`
        : generateNodeScript(stagedUpdates)
      : JSON.stringify(
          stageQueueOnly ? activeQueue : activeOutputData,
          (key, value) => (key === 'hoyolabId' ? undefined : value),
          2
        );

  const handleReset = () => {
    if (mode === 'character') {
      setCharData(DEFAULT_CHAR);
      setCharQueue([]);
    } else if (mode === 'weapon') {
      setWeaponData(DEFAULT_WEAPON);
      setWeaponQueue([]);
    } else {
      setMatData(MAT_DEFAULTS[matSubCat]);
      setMatQueue([]);
    }
  };

  const handleStageUpdates = () => {
    if (invalidStage) return;
    setStagedUpdates(stageQueueOnly ? queuedStaging : nextStaging);

    handleReset();
  };

  const handleAddAnother = () => {
    if (invalidForm) return;
    if (mode === 'character') {
      setCharQueue(itemsToStage);
      setCharData(DEFAULT_CHAR);
    } else if (mode === 'weapon') {
      setWeaponQueue(itemsToStage);
      setWeaponData(DEFAULT_WEAPON);
    } else {
      const generatedMat = buildMatJson(matSubCat, matData, matQueue.length);
      setMatQueue(
        Array.isArray(generatedMat)
          ? [...matQueue, ...generatedMat]
          : [...matQueue, generatedMat]
      );
      setMatData(MAT_DEFAULTS[matSubCat]);
    }
  };

  const formLabel =
    mode === 'character'
      ? 'Character'
      : mode === 'weapon'
        ? 'Weapon'
        : 'Material';

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">🔧</span>
            <h1 className="font-bold text-2xl md:text-3xl text-[var(--text)]">
              Database Builder
            </h1>
          </div>
          <p className="text-[var(--muted)] text-sm ml-11">
            Generate correctly-formatted JSON for new characters, weapons &amp;
            materials
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border border-amber-500/40 bg-amber-500/10 text-amber-400 self-start">
          ⚠ Dev Mode
        </span>
      </div>

      {storageError && (
        <p role="alert" className="mb-4 text-amber-400 text-sm">
          {storageError}
        </p>
      )}

      <MappingHealth
        audit={mappingHealth}
        stagedUpdates={stagedUpdates}
        setStagedUpdates={setStagedUpdates}
      />

      <div className="flex flex-wrap gap-1 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] mb-6 w-fit">
        {[
          { key: 'material', label: '💎  New Material' },
          { key: 'character', label: '⚔️  New Character' },
          { key: 'weapon', label: '🗡️  New Weapon' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
              mode === key
                ? 'bg-[var(--gold)] text-[var(--bg)] shadow-md'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="min-w-0 bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-md">
          <p className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase mb-5 flex items-center gap-2">
            <span>✏️</span> {formLabel} Details
          </p>

          {mode === 'character' && (
            <CharacterForm
              data={charData}
              onChange={setCharData}
              suggestions={suggestions}
              mappingError={materialError ? null : activeError}
            />
          )}
          {mode === 'weapon' && (
            <WeaponForm
              data={weaponData}
              onChange={setWeaponData}
              suggestions={suggestions}
              mappingError={materialError ? null : activeError}
            />
          )}
          {mode === 'material' && (
            <MaterialForm
              subCat={matSubCat}
              data={matData}
              onSubCatChange={handleSubCatChange}
              onChange={setMatData}
            />
          )}

          {mode === 'material' && formError && (
            <p role="alert" className="mt-2 text-xs text-red-400">
              {formError}
            </p>
          )}
          {materialError && (
            <p
              role="alert"
              className="mt-4 p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-400"
            >
              {materialError}
            </p>
          )}

          <div className="border-t border-[var(--border)] pt-4 mt-4 flex flex-col gap-3">
            <button
              onClick={handleStageUpdates}
              disabled={invalidStage}
              className={`w-full py-2.5 rounded-xl text-xs font-bold border transition-all ${
                invalidStage
                  ? 'border-gray-500/30 bg-gray-500/10 text-gray-500 cursor-not-allowed'
                  : 'border-[#60A5FA] bg-[#60A5FA]/10 text-[#60A5FA] hover:bg-[#60A5FA]/20'
              }`}
            >
              📦 Stage Updates
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleAddAnother}
                disabled={invalidForm}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  invalidForm
                    ? 'border-gray-500/30 bg-gray-500/10 text-gray-500 cursor-not-allowed'
                    : 'border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] hover:bg-[var(--gold)]/20'
                }`}
              >
                ➕ Add to Queue
              </button>
              <button
                onClick={handleReset}
                className="flex-1 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] text-[var(--muted)] hover:border-red-500/40 hover:text-red-400 transition-all"
              >
                ↺ Reset Form
              </button>
            </div>
          </div>
        </div>

        <div className="min-w-0 bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-md">
          <OutputPanel
            content={outputContent}
            assetScriptContent={
              stagingError ? '' : generateAssetScript(stagedUpdates)
            }
            stagingError={stagingError}
            isScript={outputView === 'script'}
            onToggleView={() =>
              setOutputView((v) => (v === 'json' ? 'script' : 'json'))
            }
            stagedUpdates={stagedUpdates}
            onOpenStagingModal={() => setIsStagingModalOpen(true)}
            onClearStaging={handleClearStaging}
          />
        </div>
      </div>

      <StagingModal
        isOpen={isStagingModalOpen}
        onClose={() => setIsStagingModalOpen(false)}
        stagedUpdates={stagedUpdates}
        setStagedUpdates={setStagedUpdates}
      />
    </div>
  );
}
