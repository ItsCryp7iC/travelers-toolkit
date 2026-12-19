import React from 'react';
import { toPascalCase } from '../../utils/assetHelper';
import {
  Field,
  TextInput,
  SelectInput,
  ComboInput,
  MatHeader,
  HoyolabIdInput,
} from './BuilderInputs';
import { WEAPON_TYPES } from '../../pages/devBuilder/constants';

export function WeaponForm({ data, onChange, suggestions, mappingError }) {
  const set = (k, v) => onChange({ ...data, [k]: v });
  const setMat = (k, v) =>
    onChange({ ...data, materials: { ...data.materials, [k]: v } });

  return (
    <div>
      <Field
        label="Weapon Name"
        hint={`Internal ID: ${toPascalCase(data.name) || 'generated from name'}`}
      >
        <TextInput
          value={data.name}
          onChange={(v) => set('name', v)}
          placeholder="e.g. Staff of Homa"
        />
      </Field>

      <HoyolabIdInput
        label="HoYoLAB Weapon ID"
        value={data.hoyolabId}
        onChange={(v) => set('hoyolabId', v)}
        placeholder="e.g. 11501"
        hint="Canonical numeric weapon ID used by HoYoLAB synchronization."
        error={mappingError}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Rarity">
          <SelectInput
            value={data.rarity}
            onChange={(v) => set('rarity', Number(v))}
            options={[5, 4, 3, 2, 1].map((r) => ({ value: r, label: `${r}★` }))}
          />
        </Field>
        <Field label="Weapon Type" hint="type">
          <SelectInput
            value={data.type}
            onChange={(v) => set('type', v)}
            options={WEAPON_TYPES}
          />
        </Field>
      </div>

      <MatHeader />

      <Field label="Weapon Ascension Mat" hint="ascension_material_family_id">
        <ComboInput
          required
          value={data.materials.ascension_material_family_id}
          onChange={(v) => setMat('ascension_material_family_id', v)}
          placeholder="e.g. DecarabianTiles"
          listId="dl-asc-mat"
          suggestions={suggestions.ascensionMat}
        />
      </Field>
      <Field label="Elite Mob Drop Base" hint="enhancement_material_family_id">
        <ComboInput
          required
          value={data.materials.enhancement_material_family_id}
          onChange={(v) => setMat('enhancement_material_family_id', v)}
          placeholder="e.g. Mitachurl"
          listId="dl-elite-mat"
          suggestions={suggestions.eliteMat}
        />
      </Field>
      <Field label="Common Mob Drop Base" hint="enemy_material_family_id">
        <ComboInput
          required
          value={data.materials.enemy_material_family_id}
          onChange={(v) => setMat('enemy_material_family_id', v)}
          placeholder="e.g. Slime"
          listId="dl-mob-mat"
          suggestions={suggestions.mobMat}
        />
      </Field>
    </div>
  );
}
