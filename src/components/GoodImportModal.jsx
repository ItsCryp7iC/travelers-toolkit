import { useAndroidBack } from '../platform/androidBack';
import React, { useState, useEffect } from 'react';
import { getPrimaryInventoryList } from '../utils/dataManager';
import { getCharacterAvatar, getWeaponIcon, getMaterialIcon } from '../utils/assetHelper';
import GenshinImage from './GenshinImage';
import { acquireBodyScrollLock } from '../utils/scrollLock';

export default function GoodImportModal({ parsedData, onConfirm, onCancel }) {
  const [activeTab, setActiveTab] = useState('characters');
  useAndroidBack(true, onCancel, 'confirmation');
  const [activeMatTab, setActiveMatTab] = useState('Currency & Exp');
  
  // State initialization
  const [characters, setCharacters] = useState([]);
  const [weapons, setWeapons] = useState([]);
  const [materials, setMaterials] = useState([]);

  useEffect(() => {
    const releaseScrollLock = acquireBodyScrollLock();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  useEffect(() => {
    // 1. Characters
    setCharacters((parsedData.characters || []).map(c => ({ ...c, checked: true })));
    
    // 2. Weapons
    setWeapons((parsedData.weapons || []).map(w => ({ ...w, checked: true })));
    
    // 3. Materials
    const inventoryList = getPrimaryInventoryList();
    const inventoryMap = {};
    
    inventoryList.forEach(item => {
      inventoryMap[item.matKey] = item;
    });

    const mats = Object.entries(parsedData.materials || {}).map(([key, quantity]) => {
      const dbItem = inventoryMap[key];
      let group = 'Other';
      let category = '';
      if (dbItem) {
        const cat = dbItem.category;
        const subCat = dbItem.subCategory;
        
        if (cat === 'Currency' || cat === 'Experience' || cat === 'Ores') {
          group = 'Currency & Exp';
        } else if (cat === 'Boss Drops') {
          if (subCat === 'Normal Boss') group = 'Normal Boss Drops';
          else if (subCat === 'Weekly Boss') group = 'Weekly Boss Drops';
        } else if (cat === 'Enemy Drops') {
          if (subCat === 'Common Enhancement Material') group = 'Common Enemy Drops';
          else if (subCat === 'Elite Enhancement Material') group = 'Elite Enemy Drops';
        } else if (cat === 'Talent Materials') {
          group = 'Talent Mats';
        } else if (cat === 'Weapon Ascension Material') {
          group = 'Weapon Asc Mats';
        } else if (cat === 'Local Specialty') {
          group = 'Local Specialties';
        } else if (cat === 'Character Ascension Gem') {
          group = 'Character Gems';
        } else if (cat === 'Forging Material' || cat === 'billet' || cat === 'forgingOre') {
          group = 'Forging Mats';
        }
      }
      return { 
        key, 
        quantity, 
        checked: group !== 'Other', 
        group, 
        label: dbItem?.label || key, 
        category: dbItem?.category || '',
        dbItemKey: dbItem?.matKey
      };
    });
    setMaterials(mats);
  }, [parsedData]);

  // Derived state for material tabs
  const materialGroups = [
    'Currency & Exp',
    'Normal Boss Drops',
    'Weekly Boss Drops',
    'Common Enemy Drops',
    'Elite Enemy Drops',
    'Talent Mats',
    'Weapon Asc Mats',
    'Forging Mats',
    'Local Specialties',
    'Character Gems',
    'Other'
  ];
  
  useEffect(() => {
    if (materialGroups.length > 0 && !materialGroups.includes(activeMatTab)) {
      setActiveMatTab(materialGroups[0]);
    }
  }, [materials, materialGroups, activeMatTab]);

  // Handlers for inputs
  const updateChar = (index, field, value) => {
    const newChars = [...characters];
    newChars[index][field] = value;
    setCharacters(newChars);
  };

  const updateCharTalent = (index, field, value) => {
    const newChars = [...characters];
    newChars[index].talents = { ...newChars[index].talents, [field]: value };
    setCharacters(newChars);
  };

  const updateWeapon = (index, field, value) => {
    const newWeapons = [...weapons];
    newWeapons[index][field] = value;
    setWeapons(newWeapons);
  };

  const updateMaterial = (index, value) => {
    const newMats = [...materials];
    newMats[index].quantity = value;
    setMaterials(newMats);
  };

  // Handle Confirm
  const handleConfirm = () => {
    const finalData = {
      characters: characters.filter(c => c.checked).map(({ checked, ...rest }) => ({
        ...rest,
        level: parseInt(rest.level) || 1,
        ascension: parseInt(rest.ascension) || 0,
        talents: {
          normal: parseInt(rest.talents?.normal) || 1,
          skill: parseInt(rest.talents?.skill) || 1,
          burst: parseInt(rest.talents?.burst) || 1,
        }
      })),
      weapons: weapons.filter(w => w.checked).map(({ checked, ...rest }) => ({
        ...rest,
        level: parseInt(rest.level) || 1,
        ascension: parseInt(rest.ascension) || 0,
        refinement: parseInt(rest.refinement) || 1,
      })),
      materials: {}
    };
    
    materials.filter(m => m.checked).forEach(m => {
      const finalKey = m.dbItemKey || m.key;
      finalData.materials[finalKey] = parseInt(m.quantity, 10) || 0;
    });
    
    onConfirm(finalData);
  };

  const activeMaterials = materials.filter(m => m.group === activeMatTab);

  const renderWeaponCard = (w, index, globalIndex) => (
    <div key={globalIndex} className={`flex flex-col gap-3 p-3 sm:p-3.5 rounded-xl border transition-all ${w.checked ? 'border-primary bg-[var(--elevated)] shadow-md' : 'border-[var(--border)] opacity-60'}`}>
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={w.checked}
          onChange={e => updateWeapon(globalIndex, 'checked', e.target.checked)}
          className="accent-primary w-4 h-4 cursor-pointer shrink-0"
          aria-label={`Select ${w.weaponName}`}
        />
        <div className="w-12 h-12 rounded-lg bg-[var(--surface)] border border-[var(--border)] overflow-hidden shrink-0 flex items-center justify-center p-1">
          <GenshinImage src={getWeaponIcon(w.weaponName)} alt={w.weaponName} className="max-w-full max-h-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate text-white" title={w.weaponName}>{w.weaponName}</p>
          {w.location && <p className="text-xs text-[var(--color-text-muted)] truncate">On: {w.location}</p>}
          {!w.location && <p className="text-xs text-[var(--color-text-muted)]">Unequipped</p>}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-1 pt-2 border-t border-[var(--border)]">
        <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
          <span className="text-[10px] text-[var(--color-text-muted)] uppercase">Lvl</span>
          <input
            type="number"
            min="1"
            max="90"
            value={w.level}
            onChange={e => updateWeapon(globalIndex, 'level', e.target.value)}
            className="w-12 bg-transparent text-center text-xs text-white outline-none"
            aria-label={`${w.weaponName} level`}
          />
        </div>
        <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
          <span className="text-[10px] text-[var(--color-text-muted)] uppercase">Asc</span>
          <input
            type="number"
            min="0"
            max="6"
            value={w.ascension}
            onChange={e => updateWeapon(globalIndex, 'ascension', e.target.value)}
            className="w-12 bg-transparent text-center text-xs text-white outline-none"
            aria-label={`${w.weaponName} ascension`}
          />
        </div>
        <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
          <span className="text-[10px] text-[var(--color-text-muted)] uppercase">Ref</span>
          <input
            type="number"
            min="1"
            max="5"
            value={w.refinement}
            onChange={e => updateWeapon(globalIndex, 'refinement', e.target.value)}
            className="w-12 bg-transparent text-center text-xs text-white outline-none"
            aria-label={`${w.weaponName} refinement`}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="good-import-title"
    >
      <div
        id="good-import-panel"
        className="w-full max-w-[1200px] flex flex-col h-[100dvh] sm:h-[85vh] max-h-[100dvh] sm:max-h-[90vh] rounded-none sm:rounded-2xl overflow-hidden shadow-2xl bg-[var(--elevated)] border-0 sm:border border-[var(--border)] animate-slide-up"
      >
        {/* Header */}
        <div className="modal-header shrink-0 flex justify-between items-center px-4 sm:px-6 py-3.5 sm:py-5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] sm:pt-5 border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="min-w-0 flex-1 mr-3">
            <h2 id="good-import-title" className="text-lg sm:text-xl font-bold text-primary flex items-center gap-2 truncate">
              <span>📷</span> Review GOOD Import
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 sm:mt-1 truncate sm:whitespace-normal">Select the items you want to import and modify any incorrect values.</p>
          </div>
          <button
            onClick={onCancel}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full sm:rounded-lg bg-[var(--surface)] hover:bg-[var(--border)] text-[var(--color-text-muted)] hover:text-white flex items-center justify-center transition-colors shrink-0 text-lg cursor-pointer"
          >✕</button>
        </div>

        {/* Main Tabs */}
        <div className="flex border-b border-[var(--border)] shrink-0 bg-[var(--elevated)]" role="tablist" aria-label="GOOD Import Categories">
          {['characters', 'weapons', 'materials'].map(tab => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              className={`flex-1 py-3 text-xs sm:text-sm font-bold uppercase transition-colors min-h-[44px] flex items-center justify-center ${activeTab === tab ? 'text-primary border-b-2 border-primary bg-[var(--surface)]' : 'text-[var(--color-text-muted)] hover:text-white'}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-[var(--surface)] scrollbar-thin">
          
          {/* Characters Tab */}
          {activeTab === 'characters' && (
            <div className="flex flex-col">
              <div className="sticky top-0 z-10 bg-[var(--surface)] px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-[0_4px_10px_rgba(0,0,0,0.1)] flex items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border)]">
                <div className="bg-[var(--gold)]/10 text-[var(--gold)] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-center rounded-lg border border-[var(--gold)]/20 flex-1 truncate">
                  {characters.filter(c => c.checked).length} selected / {characters.length} total characters
                </div>
                {characters.length > 0 && (
                  <button
                    onClick={() => {
                      const allSelected = characters.every(c => c.checked);
                      setCharacters(characters.map(c => ({ ...c, checked: !allSelected })));
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--color-text-muted)] hover:text-white hover:border-[var(--gold)] transition-colors shrink-0 min-h-[36px] flex items-center justify-center cursor-pointer"
                  >
                    {characters.every(c => c.checked) ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4 p-3.5 sm:p-5 pt-3 sm:pt-4">
              {characters.map((char, index) => (
                <div key={index} className={`flex flex-col gap-3 p-3 sm:p-3.5 rounded-xl border transition-all ${char.checked ? 'border-primary bg-[var(--elevated)] shadow-md' : 'border-[var(--border)] opacity-60'}`}>
                  
                  {/* Top Row */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={char.checked}
                      onChange={e => updateChar(index, 'checked', e.target.checked)}
                      className="accent-primary w-4 h-4 cursor-pointer shrink-0"
                      aria-label={`Select ${char.name}`}
                    />
                    <div className="w-12 h-12 rounded-lg bg-[var(--surface)] border border-[var(--border)] overflow-hidden shrink-0 relative">
                      <GenshinImage src={getCharacterAvatar(char.name)} alt={char.name} className="w-full h-full object-cover absolute inset-0" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white whitespace-nowrap overflow-hidden text-ellipsis" title={char.name}>{char.name}</p>
                    </div>
                  </div>
                  
                  {/* Bottom Stats Inputs */}
                  <div className="grid grid-cols-2 gap-2 mt-1 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between bg-[var(--surface)] px-2.5 py-1.5 rounded min-h-[36px]">
                      <span className="text-xs text-[var(--color-text-muted)]">Lvl</span>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={char.level}
                        onChange={(e) => updateChar(index, 'level', e.target.value)}
                        className="w-12 bg-transparent text-right text-xs text-white outline-none"
                        aria-label={`${char.name} level`}
                      />
                    </div>
                    <div className="flex items-center justify-between bg-[var(--surface)] px-2.5 py-1.5 rounded min-h-[36px]">
                      <span className="text-xs text-[var(--color-text-muted)]">Asc</span>
                      <input
                        type="number"
                        min="0"
                        max="6"
                        value={char.ascension}
                        onChange={(e) => updateChar(index, 'ascension', e.target.value)}
                        className="w-12 bg-transparent text-right text-xs text-white outline-none"
                        aria-label={`${char.name} ascension`}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
                      <span className="text-[10px] text-[var(--color-text-muted)] uppercase">NA</span>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={char.talents?.normal || 1}
                        onChange={(e) => updateCharTalent(index, 'normal', e.target.value)}
                        className="w-12 bg-transparent text-center text-xs text-white outline-none"
                        aria-label={`${char.name} normal attack level`}
                      />
                    </div>
                    <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
                      <span className="text-[10px] text-[var(--color-text-muted)] uppercase">Skill</span>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={char.talents?.skill || 1}
                        onChange={(e) => updateCharTalent(index, 'skill', e.target.value)}
                        className="w-12 bg-transparent text-center text-xs text-white outline-none"
                        aria-label={`${char.name} skill level`}
                      />
                    </div>
                    <div className="flex flex-col items-center bg-[var(--surface)] px-1 py-1 rounded min-h-[42px] justify-center">
                      <span className="text-[10px] text-[var(--color-text-muted)] uppercase">Burst</span>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={char.talents?.burst || 1}
                        onChange={(e) => updateCharTalent(index, 'burst', e.target.value)}
                        className="w-12 bg-transparent text-center text-xs text-white outline-none"
                        aria-label={`${char.name} burst level`}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {characters.length === 0 && <p className="text-[var(--color-text-muted)] text-center py-8 col-span-full">No characters found in file.</p>}
              </div>
            </div>
          )}

          {/* Weapons Tab */}
          {activeTab === 'weapons' && (
            <div className="flex flex-col">
              <div className="sticky top-0 z-10 bg-[var(--surface)] px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-[0_4px_10px_rgba(0,0,0,0.1)] flex items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border)]">
                <div className="bg-[var(--gold)]/10 text-[var(--gold)] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-center rounded-lg border border-[var(--gold)]/20 flex-1 truncate">
                  {weapons.filter(w => w.checked).length} selected / {weapons.length} total weapons
                </div>
                {weapons.length > 0 && (
                  <button
                    onClick={() => {
                      const allSelected = weapons.every(w => w.checked);
                      setWeapons(weapons.map(w => ({ ...w, checked: !allSelected })));
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--color-text-muted)] hover:text-white hover:border-[var(--gold)] transition-colors shrink-0 min-h-[36px] flex items-center justify-center cursor-pointer"
                  >
                    {weapons.every(w => w.checked) ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-5 sm:gap-6 p-3.5 sm:p-5 pt-3 sm:pt-4">
              {/* Equipped Weapons */}
              <div>
                <div className="flex justify-between items-center mb-3 border-b border-[var(--border)] pb-1.5">
                  <h3 className="text-sm font-bold text-[var(--gold)] flex items-center gap-2">
                    Equipped Weapons
                  </h3>
                  {weapons.filter(w => w.location).length > 0 && (
                    <button
                      onClick={() => {
                        const equipped = weapons.filter(w => w.location);
                        const allSelected = equipped.every(w => w.checked);
                        setWeapons(weapons.map(w => w.location ? { ...w, checked: !allSelected } : w));
                      }}
                      className="text-xs font-bold text-[var(--color-text-muted)] hover:text-white transition-colors px-2.5 py-1 rounded border border-transparent hover:border-[var(--border)] bg-[var(--surface)] min-h-[28px]"
                    >
                      {weapons.filter(w => w.location).every(w => w.checked) ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4">
                  {weapons.filter(w => w.location).map((w, index) => renderWeaponCard(w, index, weapons.indexOf(w)))}
                  {weapons.filter(w => w.location).length === 0 && <p className="text-xs text-[var(--color-text-muted)] italic px-4 py-2">None found.</p>}
                </div>
              </div>

              {/* Unequipped Weapons */}
              <div>
                <div className="flex justify-between items-center mb-3 border-b border-[var(--border)] pb-1.5">
                  <h3 className="text-sm font-bold text-[var(--color-text-muted)] flex items-center gap-2">
                    Unequipped Weapons
                  </h3>
                  {weapons.filter(w => !w.location).length > 0 && (
                    <button
                      onClick={() => {
                        const unequipped = weapons.filter(w => !w.location);
                        const allSelected = unequipped.every(w => w.checked);
                        setWeapons(weapons.map(w => !w.location ? { ...w, checked: !allSelected } : w));
                      }}
                      className="text-xs font-bold text-[var(--color-text-muted)] hover:text-white transition-colors px-2.5 py-1 rounded border border-transparent hover:border-[var(--border)] bg-[var(--surface)] min-h-[28px]"
                    >
                      {weapons.filter(w => !w.location).every(w => w.checked) ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4">
                  {weapons.filter(w => !w.location).map((w, index) => renderWeaponCard(w, index, weapons.indexOf(w)))}
                  {weapons.filter(w => !w.location).length === 0 && <p className="text-xs text-[var(--color-text-muted)] italic px-4 py-2">None found.</p>}
                </div>
              </div>
              </div>
            </div>
          )}

          {/* Materials Tab */}
          {activeTab === 'materials' && (
            <div className="flex flex-col">
              <div className="sticky top-0 z-10 bg-[var(--surface)] px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-[0_4px_10px_rgba(0,0,0,0.1)] border-b border-[var(--border)]">
              {/* Primary Material Categories */}
              <div
                id="material-category-tabs"
                role="tablist"
                aria-label="Material Categories"
                className="flex flex-nowrap sm:flex-wrap gap-2 mb-2 overflow-x-auto no-scrollbar scrollbar-none pb-1"
              >
                {materialGroups.map(group => (
                  <button 
                    key={group}
                    role="tab"
                    aria-selected={activeMatTab === group}
                    className={`px-3 py-1.5 text-xs rounded-full border transition-all shadow-sm shrink-0 min-h-[32px] ${activeMatTab === group ? 'bg-primary text-black border-primary font-bold' : 'bg-[var(--surface)] text-[var(--color-text-muted)] border-[var(--border)] hover:border-primary hover:text-white'}`}
                    onClick={() => setActiveMatTab(group)}
                  >
                    {group}
                  </button>
                ))}
              </div>

              {/* Materials List */}
              <div className="flex items-center justify-between gap-2.5 sm:gap-3 mt-1.5">
                <div className="bg-[var(--gold)]/10 text-[var(--gold)] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-center rounded-lg border border-[var(--gold)]/20 flex-1 truncate">
                  {activeMaterials.filter(m => m.checked).length} selected / {activeMaterials.length} total materials
                </div>
                {activeMaterials.length > 0 && (
                  <button
                    onClick={() => {
                      const allSelected = activeMaterials.every(m => m.checked);
                      setMaterials(materials.map(m => activeMaterials.includes(m) ? { ...m, checked: !allSelected } : m));
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--color-text-muted)] hover:text-white hover:border-[var(--gold)] transition-colors shrink-0 min-h-[36px] flex items-center justify-center cursor-pointer"
                  >
                    {activeMaterials.every(m => m.checked) ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3 sm:gap-4 p-3.5 sm:p-5 pt-3 sm:pt-4">
                {activeMaterials.map((mat) => {
                  const globalIndex = materials.indexOf(mat);
                  return (
                    <div key={globalIndex} className={`flex flex-col gap-3 p-3 sm:p-3.5 rounded-xl border transition-all ${mat.checked ? 'border-primary bg-[var(--elevated)] shadow-md' : 'border-[var(--border)] opacity-60'}`}>
                      {/* Top Side */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={mat.checked}
                          onChange={e => {
                            const newMats = [...materials];
                            newMats[globalIndex].checked = e.target.checked;
                            setMaterials(newMats);
                          }}
                          className="accent-primary w-4 h-4 cursor-pointer shrink-0"
                          aria-label={`Select ${mat.label}`}
                        />
                        
                        <div className="w-12 h-12 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center p-1 shrink-0 relative overflow-hidden">
                          <GenshinImage src={getMaterialIcon(mat.label, mat.category)} alt={mat.label} className="w-full h-full object-contain relative z-10 drop-shadow-md" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white whitespace-nowrap overflow-hidden text-ellipsis" title={mat.label}>{mat.label}</p>
                        </div>
                      </div>
                      
                      {/* Bottom Side: Quantity Input */}
                      <div className="flex items-center gap-2 bg-[var(--surface)] px-2.5 py-1.5 rounded border border-[var(--border)] mt-1 justify-between min-h-[38px]">
                        <span className="text-xs text-[var(--color-text-muted)] font-bold uppercase tracking-wider shrink-0">Qty</span>
                        <input 
                          type="number" 
                          min="0"
                          className="flex-1 min-w-0 bg-transparent text-right text-sm text-white outline-none font-bold"
                          value={mat.quantity}
                          onChange={e => updateMaterial(globalIndex, e.target.value)}
                          aria-label={`${mat.label} quantity`}
                        />
                      </div>
                    </div>
                  );
                })}
                {activeMaterials.length === 0 && <p className="text-[var(--color-text-muted)] text-center py-8 col-span-full">No materials in this category.</p>}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="shrink-0 p-3.5 sm:p-4 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[var(--border)] bg-[var(--elevated)] flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 rounded-none sm:rounded-b-2xl">
          <button onClick={onCancel} className="genshin-btn-ghost w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-semibold min-h-[44px] flex items-center justify-center transition-colors cursor-pointer">
            Cancel
          </button>
          <button onClick={handleConfirm} className="genshin-btn w-full sm:w-auto px-6 py-2.5 text-xs sm:text-sm font-bold shadow-lg min-h-[44px] flex items-center justify-center cursor-pointer">
            Confirm Import
          </button>
        </div>

      </div>
    </div>
  );
}
