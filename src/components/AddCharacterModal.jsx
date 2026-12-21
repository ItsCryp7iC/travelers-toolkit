import { useAndroidEditorBack } from '../platform/androidBack';
import { acquireBodyScrollLock } from '../utils/scrollLock';
import React, { useState, useMemo, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import charactersData from '../utils/characters'
import weaponsData from '../data/weapons.json'
import useStore from '../store/useStore'
import { ELEMENTS, WEAPON_TYPES, formatName, getInitials, getRarityClass, getStars } from '../utils/gameData'
import GenshinImage from './GenshinImage'
import CustomSelect from './CustomSelect'
import { getCharacterAvatar, getWeaponIcon } from '../utils/assetHelper'
import { clampLevel, getLevelRange, ASCENSION_CAPS } from '../utils/calculator'
import { recordActivity } from '../activity'

function AscensionSelector({ value, onChange, label, elementColor, minValid = 0 }) {
  const getPhaseMax = (a) => a === 6 ? 90 : ASCENSION_CAPS[a];
  
  return (
    <div>
      <p className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase mb-2">
        {label}
      </p>
      <div className="flex gap-1.5 flex-wrap" role="group" aria-label={label}>
        {[0, 1, 2, 3, 4, 5, 6].map((a) => {
          const disabled = a < minValid;
          return (
            <button
              key={a}
              disabled={disabled}
              onClick={() => onChange(a)}
              title={`A${a} — Max Lv${getPhaseMax(a)}`}
              className={`w-8 h-8 rounded-lg text-xs font-bold transition-all duration-150 border ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
              style={
                value === a
                  ? { background: `${elementColor}25`, borderColor: elementColor, color: elementColor, boxShadow: `0 0 12px ${elementColor}40` }
                  : { background: 'var(--elevated)', borderColor: 'var(--border)', color: 'var(--muted)' }
              }
            >
              {a}
            </button>
          )
        })}
      </div>
      <p className="text-xs text-[var(--muted)] mt-1">
        Max Level: <span style={{ color: elementColor }}>Lv{getPhaseMax(value)}</span>
      </p>
    </div>
  )
}

function LevelSlider({ value, onChange, ascension, label, elementColor, minOverride }) {
  const range = getLevelRange(ascension)
  const min = minOverride !== undefined ? Math.max(range.min, minOverride) : range.min
  const max = Math.min(range.max, 90)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <label className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase">
          {label}
        </label>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold leading-none" style={{ color: elementColor }}>
            {value}
          </span>
          <span className="text-xs text-[var(--muted)]">/ {max}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="level-slider w-full"
        style={{ '--slider-color': elementColor, '--pct': `${pct}%` }}
      />
    </div>
  )
}

function TalentSlider({ value, onChange, label, elementColor, minOverride = 1 }) {
  const min = minOverride;
  const max = 10;
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between items-end mb-1">
        <label className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase">
          {label}
        </label>
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-bold leading-none" style={{ color: elementColor }}>
            {value}
          </span>
          <span className="text-xs text-[var(--muted)]">/ {max}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="level-slider w-full"
        style={{ '--slider-color': elementColor, '--pct': `${pct}%` }}
      />
    </div>
  )
}

export default function AddCharacterModal({ onClose }) {
  const roster = useStore((s) => s.roster)
  const batchAddCharacters = useStore((s) => s.batchAddCharacters)
  const bulkUpdateCharacters = useStore((s) => s.bulkUpdateCharacters)
  const addTrackedWeapon = useStore((s) => s.addTrackedWeapon)
  const modalRef = useRef(null)

  // Step 1 state
  const [step, setStep] = useState(1)
  const [selectedCharacters, setSelectedCharacters] = useState([])
  const [weaponAssignments, setWeaponAssignments] = useState({})
  const [search, setSearch] = useState('')
  const [elementFilter, setElementFilter] = useState('All')

  // Step 2 state (Global defaults)
  const [level, setLevel] = useState(1)
  const [ascension, setAscension] = useState(0)
  const [talents, setTalents] = useState({ normal: 1, skill: 1, burst: 1 })
  
  const [targetLevel, setTargetLevel] = useState(90)
  const [targetAscension, setTargetAscension] = useState(6)
  const [targetTalents, setTargetTalents] = useState({ normal: 10, skill: 10, burst: 10 })

  const dirty = selectedCharacters.length > 0 || Object.values(weaponAssignments).some(Boolean)
    || level !== 1 || ascension !== 0 || targetLevel !== 90 || targetAscension !== 6
    || Object.values(talents).some(value => value !== 1)
    || Object.values(targetTalents).some(value => value !== 10);
  const { requestClose } = useAndroidEditorBack(true, onClose, dirty);

  const allElements = ['All', ...Object.keys(ELEMENTS).filter((e) => e !== 'Unknown')]

  const filteredCharacters = useMemo(() => {
    let list = charactersData.filter((c) => !roster[c.name])
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((c) => c.name.toLowerCase().includes(q) || c.element?.toLowerCase().includes(q))
    }
    if (elementFilter !== 'All') list = list.filter((c) => c.element === elementFilter)
    return list.sort((a, b) => {
      const aRarity = typeof a.rarity === 'string' ? (a.rarity.match(/★/g)?.length || parseInt(a.rarity) || 0) : (a.rarity || 0)
      const bRarity = typeof b.rarity === 'string' ? (b.rarity.match(/★/g)?.length || parseInt(b.rarity) || 0) : (b.rarity || 0)
      return bRarity - aRarity || a.name.localeCompare(b.name)
    })
  }, [roster, search, elementFilter])

  useEffect(() => {
    return acquireBodyScrollLock()
  }, [])

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') requestClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [requestClose])

  const toggleCharacter = (char) => {
    setSelectedCharacters(prev => {
      const isSelected = prev.some(c => c.name === char.name)
      if (isSelected) return prev.filter(c => c.name !== char.name)
      return [...prev, char]
    })
  }

  const toggleSelectAll = () => {
    const allFilteredSelected = filteredCharacters.every(fc => selectedCharacters.some(sc => sc.name === fc.name))
    if (allFilteredSelected) {
      const filteredNames = new Set(filteredCharacters.map(c => c.name))
      setSelectedCharacters(prev => prev.filter(sc => !filteredNames.has(sc.name)))
    } else {
      const newSelections = [...selectedCharacters]
      filteredCharacters.forEach(fc => {
        if (!newSelections.some(sc => sc.name === fc.name)) {
          newSelections.push(fc)
        }
      })
      setSelectedCharacters(newSelections)
    }
  }

  const handleConfirm = () => {
    if (selectedCharacters.length === 0) return
    const names = selectedCharacters.map(c => c.name)
    const progressionConfig = {
      level,
      ascension,
      targetLevel,
      targetAscension,
      talents,
      targetTalents,
      source: 'character_modal',
      batchGroup: true,
    }

    const getState = () => (typeof useStore.getState === 'function' ? useStore.getState() || {} : {})
    const prevRoster = getState()?.roster || roster || {}

    // 1. Add characters with batchGroup: true
    batchAddCharacters(names, progressionConfig, {
      source: 'character_modal',
      batchGroup: true,
    })

    // 2. Progression overrides with batchGroup: true
    bulkUpdateCharacters(
      names,
      {
        level,
        ascension,
        targetLevel,
        targetAscension,
        talents,
        targetTalents,
      },
      { source: 'character_modal', batchGroup: true }
    )

    // 3. Create assigned weapons with batchGroup: true
    const createdWeaponAssignments = []
    names.forEach(charName => {
      const wName = weaponAssignments[charName]
      if (wName) {
        const newId = addTrackedWeapon(
          wName,
          charName,
          {},
          { source: 'character_modal', batchGroup: true }
        )
        if (newId) {
          const stateWeapons = getState()?.trackedWeapons || []
          const finalWeapon = stateWeapons.find(w => w.id === newId)
          createdWeaponAssignments.push({
            weaponId: newId,
            weaponName: finalWeapon?.weaponName || wName,
            assignedTo: finalWeapon?.assignedTo || charName,
          })
        }
      }
    })

    // 4. Read authoritative final state
    const currentRoster = getState()?.roster || {}
    const addedCharacters = names.filter(
      name => !prevRoster[name] && Boolean(currentRoster[name])
    )
    const skippedCharacters = names.filter(
      name => !addedCharacters.includes(name)
    )

    // 5. Emit one grouped Activity History event if any mutations succeeded
    if (addedCharacters.length > 0 || createdWeaponAssignments.length > 0) {
      try {
        let summary = ''
        let action = 'characters_batch_added'
        let entityId = 'batch_characters'
        let entityName = undefined

        if (addedCharacters.length === 1 && createdWeaponAssignments.length === 0) {
          action = 'character_added'
          entityId = addedCharacters[0]
          entityName = addedCharacters[0]
          summary = `Added ${addedCharacters[0]} to the character roster.`
        } else if (addedCharacters.length === 1 && createdWeaponAssignments.length === 1) {
          action = 'characters_batch_added'
          entityId = addedCharacters[0]
          entityName = addedCharacters[0]
          summary = `Added ${addedCharacters[0]} and assigned ${createdWeaponAssignments[0].weaponName}.`
        } else if (addedCharacters.length > 1 && createdWeaponAssignments.length === 0) {
          action = 'characters_batch_added'
          entityId = 'batch_characters'
          summary = `Added ${addedCharacters.length} characters to the roster.`
        } else if (addedCharacters.length > 1 && createdWeaponAssignments.length > 0) {
          action = 'characters_batch_added'
          entityId = 'batch_characters'
          summary = `Added ${addedCharacters.length} characters and assigned ${createdWeaponAssignments.length} weapon${createdWeaponAssignments.length === 1 ? '' : 's'}.`
        } else {
          action = 'weapons_batch_added'
          entityId = 'batch_weapons'
          summary = `Assigned ${createdWeaponAssignments.length} weapon${createdWeaponAssignments.length === 1 ? '' : 's'}.`
        }

        recordActivity({
          category: 'characters',
          action,
          source: 'character_modal',
          entityType: 'character',
          entityId,
          ...(entityName ? { entityName } : {}),
          summary,
          changes: [],
          metadata: {
            charactersAdded: addedCharacters.length,
            weaponsCreated: createdWeaponAssignments.length,
            characterNames: addedCharacters,
            weaponAssignments: createdWeaponAssignments,
            initialLevel: level,
            initialAscension: ascension,
            targetLevel,
            targetAscension,
            talents,
            targetTalents,
            ...(skippedCharacters.length > 0 ? { skippedCharacters } : {}),
          },
        })
      } catch (err) {
        console.error('[AddCharacterModal] Failed to log activity:', err)
      }
    }

    // Clear state and close
    setSelectedCharacters([])
    setWeaponAssignments({})
    onClose()
  }

  return createPortal(
    <div
      className="modal-overlay p-0 sm:p-4 md:p-6 flex items-center justify-center"
      onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose() }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-character-modal-title"
        className="w-full max-w-4xl bg-[var(--elevated)] rounded-none sm:rounded-2xl shadow-2xl flex flex-col h-[100dvh] sm:h-auto max-h-[100dvh] sm:max-h-[90vh] border-0 sm:border border-[var(--border)] animate-slide-up overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border)] shrink-0 bg-[var(--surface)] rounded-t-none sm:rounded-t-2xl">
          <div className="flex items-center gap-3">
            <h2 id="add-character-modal-title" className="font-bold text-base sm:text-lg text-[var(--text)]">
              {step === 1 ? 'Add Character to Roster' : `${selectedCharacters.length} Characters Selected`}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {step === 2 && (
              <button onClick={() => setStep(1)} aria-label="Back to character selection" className="w-8 h-8 rounded-full bg-[var(--surface)] hover:bg-[var(--border)] text-[var(--muted)] flex items-center justify-center transition-colors border border-[var(--border)]">←</button>
            )}
            <button onClick={requestClose} aria-label="Close modal" className="w-8 h-8 rounded-full bg-[var(--surface)] hover:bg-[var(--border)] text-[var(--muted)] flex items-center justify-center transition-colors border border-[var(--border)]">✕</button>
          </div>
        </div>

        {/* ── STEP 1: Select Characters ── */}
        {step === 1 && (
          <>
            <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-b border-[var(--border)] shrink-0 space-y-2.5 sm:space-y-3 bg-[var(--surface)]">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] text-sm">🔍</span>
                <input autoFocus type="search" placeholder="Search characters…" className="search-input w-full min-h-[40px]" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
                <div className="flex flex-wrap gap-1.5 sm:gap-2 flex-1">
                  {allElements.map((el) => {
                    const cfg = ELEMENTS[el]
                    return (
                      <button key={el} onClick={() => setElementFilter(el)} className={`filter-pill text-xs py-1 ${elementFilter === el ? 'active' : ''}`}>
                        {cfg ? cfg.emoji : '🌐'} {el}
                      </button>
                    )
                  })}
                </div>
                
                <button
                  onClick={toggleSelectAll}
                  className="genshin-btn-ghost text-xs px-3 py-1.5 sm:px-4 sm:py-2 border border-[var(--border)]"
                >
                  {filteredCharacters.length > 0 && filteredCharacters.every(fc => selectedCharacters.some(sc => sc.name === fc.name)) ? 'Deselect All' : 'Select All Filtered'}
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-[var(--bg)] min-h-0">
              {filteredCharacters.length === 0 && !search && elementFilter === 'All' ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-3">🎉</span>
                  <p className="font-semibold text-[var(--text)]">All characters are in your roster!</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3">
                  {filteredCharacters.map((char) => {
                    const elCfg = ELEMENTS[char.element] || ELEMENTS.Unknown
                    const wpCfg = WEAPON_TYPES[char.weapon_type]
                    const isSelected = selectedCharacters.some(sc => sc.name === char.name)
                    
                    return (
                      <button
                        key={char.name}
                        onClick={() => toggleCharacter(char)}
                        className={`group flex flex-col items-center gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl border transition-all text-center cursor-pointer relative overflow-hidden ${
                          isSelected 
                            ? 'border-[var(--gold)] bg-[rgba(200,169,110,0.1)] shadow-[0_0_10px_rgba(200,169,110,0.15)]' 
                            : 'border-[var(--border)] bg-[var(--surface)] hover:border-white/20 hover:bg-[var(--elevated)]'
                        }`}
                      >
                        {/* Checkbox Overlay */}
                        <div className={`absolute top-2 right-2 w-4 h-4 rounded-full border flex items-center justify-center transition-colors z-20 ${
                          isSelected ? 'bg-[var(--gold)] border-[var(--gold)] text-black' : 'border-[var(--muted)] bg-black/40'
                        }`}>
                          {isSelected && <span className="text-xs leading-none">✓</span>}
                        </div>

                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center relative shadow-md overflow-hidden" style={{ background: elCfg.avatarGradient }}>
                          <GenshinImage 
                            src={getCharacterAvatar(char.name)}
                            alt={char.name}
                            className="w-full h-full object-cover absolute inset-0 z-10"
                            fallback={
                              <span className="relative z-10 text-xl" style={{ color: elCfg.color, textShadow: `0 0 12px ${elCfg.color}` }}>
                                {getInitials(char.name)}
                              </span>
                            }
                          />
                        </div>
                        <div className="min-w-0 w-full">
                          <p className={`text-xs font-semibold truncate ${isSelected ? 'text-[var(--gold)]' : 'text-[var(--text)]'}`}>{formatName(char.name)}</p>
                          <p className={`text-xs ${getRarityClass(char.rarity)}`}>{getStars(char.rarity)}</p>
                          <div className="flex justify-center gap-1 mt-0.5 sm:mt-1">
                            <span className="text-xs">{elCfg.emoji}</span>
                            {wpCfg && <span className="text-xs">{wpCfg.emoji}</span>}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Step 1 Footer */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[var(--border)] bg-[var(--surface)] flex flex-col sm:flex-row justify-between items-center gap-2.5 sm:gap-3 shrink-0 rounded-b-none sm:rounded-b-2xl">
              <span className="text-sm font-semibold text-[var(--muted)] order-2 sm:order-1">
                {selectedCharacters.length} selected
              </span>
              <div className="flex gap-2.5 sm:gap-3 w-full sm:w-auto order-1 sm:order-2">
                <button onClick={requestClose} className="genshin-btn-ghost text-sm min-h-[42px] sm:min-h-0 flex-1 sm:flex-initial">Cancel</button>
                <button
                  onClick={() => setStep(2)}
                  disabled={selectedCharacters.length === 0}
                  className={`px-5 py-2.5 sm:py-2 rounded-xl text-sm font-bold transition-opacity shadow-md min-h-[42px] sm:min-h-0 flex-1 sm:flex-initial ${
                    selectedCharacters.length > 0 
                      ? 'bg-[var(--gold)] text-[var(--bg)] hover:opacity-90' 
                      : 'bg-[var(--elevated)] text-[var(--muted)] cursor-not-allowed border border-[var(--border)]'
                  }`}
                >
                  Next: Configure ({selectedCharacters.length})
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── STEP 2: Configure ── */}
        {step === 2 && (
          <>
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-5 sm:space-y-8 bg-[var(--bg)] min-h-0">
              {/* Global Config */}
              <div className="bg-[var(--surface)] p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-[var(--border)]">
                <div className="flex items-center gap-2 mb-3 sm:mb-4">
                  <span className="text-lg sm:text-xl">⚙️</span>
                  <h3 className="font-bold text-[var(--text)] text-base sm:text-lg">Global Baseline Configuration</h3>
                </div>
                <p className="text-[var(--muted)] text-xs mb-4 sm:mb-6 max-w-2xl">
                  These settings will be applied as the default starting and target states for all {selectedCharacters.length} characters in this batch.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  {/* Current State */}
                  <div className="modal-state-panel bg-[var(--bg)] border-none">
                    <p className="text-xs font-bold tracking-widest uppercase mb-4 text-[#C8A96E]">📍 Current State</p>
                    <AscensionSelector 
                      value={ascension} 
                      onChange={(a) => { 
                        setAscension(a); 
                        const clampedLevel = clampLevel(level, a);
                        setLevel(clampedLevel); 
                        if (a > targetAscension) setTargetAscension(a);
                        if (clampedLevel > targetLevel) setTargetLevel(clampedLevel);
                      }} 
                      label="Ascension" 
                      elementColor="#C8A96E" 
                    />
                    <div className="mt-4">
                      <LevelSlider 
                        value={level} 
                        onChange={(l) => {
                          setLevel(l);
                          if (l > targetLevel) setTargetLevel(l);
                        }} 
                        ascension={ascension} 
                        label="Level" 
                        elementColor="#C8A96E" 
                      />
                    </div>
                    
                    <div className="mt-6 border-t border-[var(--border)] pt-4">
                      <p className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase mb-3">Talent Levels</p>
                      <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 sm:gap-3">
                        <TalentSlider label="Normal" value={talents.normal} elementColor="#C8A96E" onChange={(v) => {
                          setTalents(prev => ({...prev, normal: v}));
                          if(v > targetTalents.normal) setTargetTalents(prev => ({...prev, normal: v}));
                        }} />
                        <TalentSlider label="Skill" value={talents.skill} elementColor="#C8A96E" onChange={(v) => {
                          setTalents(prev => ({...prev, skill: v}));
                          if(v > targetTalents.skill) setTargetTalents(prev => ({...prev, skill: v}));
                        }} />
                        <TalentSlider label="Burst" value={talents.burst} elementColor="#C8A96E" onChange={(v) => {
                          setTalents(prev => ({...prev, burst: v}));
                          if(v > targetTalents.burst) setTargetTalents(prev => ({...prev, burst: v}));
                        }} />
                      </div>
                    </div>
                  </div>

                  {/* Target State */}
                  <div className="modal-state-panel bg-[var(--bg)] border-none">
                    <p className="text-xs font-bold tracking-widest uppercase mb-4 text-[#C8A96E]">🎯 Target State</p>
                    <AscensionSelector 
                      value={targetAscension}
                      onChange={(a) => {
                        setTargetAscension(a);
                        setTargetLevel(clampLevel(targetLevel, a))
                      }}
                      label="Ascension"
                      elementColor="#C8A96E"
                      minValid={ascension}
                    />
                    <div className="mt-4">
                      <LevelSlider
                        value={targetLevel}
                        onChange={setTargetLevel}
                        ascension={targetAscension}
                        label="Level"
                        elementColor="#C8A96E"
                        minOverride={targetAscension === ascension ? level : undefined}
                      />
                    </div>

                    <div className="mt-6 border-t border-[var(--border)] pt-4">
                      <p className="text-xs font-semibold text-[var(--muted)] tracking-widest uppercase mb-3">Target Talents</p>
                      <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 sm:gap-3">
                        <TalentSlider label="Normal" value={targetTalents.normal} elementColor="#C8A96E" minOverride={talents.normal} onChange={(v) => setTargetTalents(prev => ({...prev, normal: v}))} />
                        <TalentSlider label="Skill" value={targetTalents.skill} elementColor="#C8A96E" minOverride={talents.skill} onChange={(v) => setTargetTalents(prev => ({...prev, skill: v}))} />
                        <TalentSlider label="Burst" value={targetTalents.burst} elementColor="#C8A96E" minOverride={talents.burst} onChange={(v) => setTargetTalents(prev => ({...prev, burst: v}))} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Itemized Table */}
              <div>
                <h3 className="font-bold text-[var(--text)] text-base sm:text-lg mb-3 sm:mb-4 flex items-center gap-2">
                  <span className="text-lg sm:text-xl">📋</span>
                  Characters to Add
                </h3>
                
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl sm:rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[460px]">
                    <thead className="bg-[var(--elevated)] border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--muted)]">
                      <tr>
                        <th className="px-3 sm:px-4 py-2.5 sm:py-3 font-semibold w-14 sm:w-16 text-center">Icon</th>
                        <th className="px-3 sm:px-4 py-2.5 sm:py-3 font-semibold">Character Name</th>
                        <th className="px-3 sm:px-4 py-2.5 sm:py-3 font-semibold w-1/2 min-w-[200px]">Assign Weapon (Optional)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {selectedCharacters.map((char) => {
                        const elCfg = ELEMENTS[char.element] || ELEMENTS.Unknown;
                        const wpCfg = WEAPON_TYPES[char.weapon_type];
                        const assignedValue = weaponAssignments[char.name] || '';
                        
                        const compatibleWeapons = weaponsData.filter(w => w.type === char.weapon_type);
                        
                        return (
                          <tr key={char.name} className="hover:bg-[var(--elevated)] transition-colors">
                            <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-center">
                              <div className="w-9 h-9 sm:w-10 sm:h-10 mx-auto rounded-xl flex items-center justify-center relative shadow-sm overflow-hidden" style={{ background: elCfg.avatarGradient }}>
                                <GenshinImage src={getCharacterAvatar(char.name)} alt={char.name} className="w-full h-full object-cover absolute inset-0 z-10" />
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-2.5 sm:py-3">
                              <p className="font-semibold text-[var(--text)] text-sm">{formatName(char.name)}</p>
                              <div className="flex gap-2 items-center mt-0.5 sm:mt-1 text-xs">
                                <span className={getRarityClass(char.rarity)}>{getStars(char.rarity)}</span>
                                <span className="text-[var(--muted)] flex items-center gap-1">{wpCfg?.emoji} {char.weapon_type}</span>
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-2.5 sm:py-3">
                              <CustomSelect
                                placeholder="— Unassigned —"
                                value={assignedValue}
                                onChange={(newVal) => setWeaponAssignments(prev => ({ ...prev, [char.name]: newVal }))}
                                options={[
                                  { id: '', name: '— Unassigned —', icon: null, rarity: 0 },
                                  ...compatibleWeapons.map(w => ({
                                    id: w.name,
                                    name: formatName(w.name),
                                    icon: getWeaponIcon(w.name),
                                    rarity: w.rarity
                                  }))
                                ]}
                              />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Step 2 Footer */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[var(--border)] bg-[var(--surface)] flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 shrink-0 rounded-b-none sm:rounded-b-2xl">
              <button onClick={requestClose} className="genshin-btn-ghost text-sm min-h-[42px] sm:min-h-0 w-full sm:w-auto">Cancel</button>
              <button
                onClick={handleConfirm}
                className="px-6 py-2.5 rounded-xl text-sm font-bold bg-[var(--gold)] text-[var(--bg)] hover:opacity-90 transition-opacity shadow-md flex items-center justify-center gap-2 min-h-[42px] sm:min-h-0 w-full sm:w-auto"
              >
                <span>➕</span> Confirm & Add
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}
