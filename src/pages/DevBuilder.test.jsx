import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import DevBuilder from './DevBuilder';
import { MappingHealth } from '../components/DevBuilder/MappingHealth';
import { auditHoyolabMappings } from '../utils/hoyolabIntegrity';
import travelers from '../data/traveler.json';
import {
  generateNodeScript,
  generateAssetScript,
} from './devBuilder/builderScripts';
import {
  BUILDER_DATABASES,
  BUILDER_MAPPINGS,
  validateStaging,
  collectStagedPayload,
} from './devBuilder/builderMappings';

beforeEach(() => localStorage.removeItem('devBuilder_stagedUpdates'));
afterEach(cleanup);
const stored = () =>
  JSON.parse(localStorage.getItem('devBuilder_stagedUpdates'));
const stage = () => screen.getByRole('button', { name: /Stage Updates/ });

const characterMaterialInputs = {
  world_boss_material_id: 'e.g. BasaltiladeOfDragon',
  weekly_boss_material_id: 'e.g. DvalinsSigh',
  talent_material_family_id: 'e.g. Diligence',
  enemy_material_family_id: 'e.g. Samachurl',
  local_specialty_id: 'e.g. CrimsonLotusBloom',
  gem_family_id: 'e.g. AgnidusAgate',
};
const weaponMaterialInputs = {
  ascension_material_family_id: 'e.g. DecarabianTiles',
  enhancement_material_family_id: 'e.g. Mitachurl',
  enemy_material_family_id: 'e.g. Slime',
};
function fillMaterials(mode, overrides = {}) {
  const isCharacter = mode === 'New Character';
  const values = {
    ...BUILDER_DATABASES[isCharacter ? 'characters.json' : 'weapons.json'][0]
      .materials,
    ...overrides,
  };
  for (const [field, placeholder] of Object.entries(
    isCharacter ? characterMaterialInputs : weaponMaterialInputs
  )) {
    fireEvent.change(screen.getByPlaceholderText(placeholder), {
      target: { value: values[field] },
    });
  }
}

describe('DB Builder mapping staging', () => {
  it('requires character IDs, rejects invalid input and stages valid characters', () => {
    render(<DevBuilder />);
    expect(
      screen.queryByLabelText(/HoYoLAB Character ID/)
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /New Character/ }));
    const id = screen.getByLabelText(/HoYoLAB Character ID/);
    expect(id).toBeRequired();
    fireEvent.change(screen.getByPlaceholderText('e.g. Hu Tao'), {
      target: { value: 'Fixture Character' },
    });
    for (const value of ['1.2', '-1', '1e5', '10000002', '11501', '']) {
      fireEvent.change(id, { target: { value } });
      expect(stage()).toBeDisabled();
    }
    fireEvent.change(id, { target: { value: ' 10000999 ' } });
    expect(stage()).toBeDisabled();
    expect(
      screen.getByText(/world_boss_material_id is required/)
    ).toBeInTheDocument();
    fillMaterials('New Character');
    expect(stage()).toBeEnabled();
    fireEvent.click(stage());
    expect(stored()['characters.json'][0]).toMatchObject({
      id: 'FixtureCharacter',
      hoyolabId: '10000999',
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Hu Tao'), {
      target: { value: 'Second Fixture' },
    });
    fireEvent.change(id, { target: { value: '10000999' } });
    fillMaterials('New Character');
    expect(stage()).toBeDisabled();
  });

  it('requires weapon IDs, stages valid weapons and removes their mappings', () => {
    render(<DevBuilder />);
    fireEvent.click(screen.getByRole('button', { name: /New Weapon/ }));
    const weaponId = screen.getByLabelText(/HoYoLAB Weapon ID/);
    expect(weaponId).toBeRequired();
    fireEvent.change(screen.getByPlaceholderText('e.g. Staff of Homa'), {
      target: { value: 'Fixture Weapon' },
    });
    fireEvent.change(weaponId, { target: { value: '11501' } });
    expect(stage()).toBeDisabled();
    fireEvent.change(weaponId, { target: { value: '19999' } });
    expect(stage()).toBeDisabled();
    expect(
      screen.getByText(/ascension_material_family_id is required/)
    ).toBeInTheDocument();
    fillMaterials('New Weapon');
    fireEvent.click(stage());
    expect(stored()['weapons.json'][0].hoyolabId).toBe('19999');
    fireEvent.click(screen.getByRole('button', { name: /1 Item\(s\)/ }));
    expect(screen.getByText('HoYoLAB ID: 19999')).toBeInTheDocument();
    expect(screen.getByText('Valid mapping')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(collectStagedPayload(stored()).stagedMappings.weapons).toEqual({});
  });

  it('stages materials without mapping IDs, edits a mapping and keeps export payload in sync', () => {
    render(<DevBuilder />);
    fireEvent.change(screen.getByPlaceholderText('e.g. Basaltilade'), {
      target: { value: 'Fixture Material' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Anemo Hypostasis'), {
      target: { value: 'Fixture Boss' },
    });
    expect(stage()).toBeEnabled();
    fireEvent.click(stage());
    expect(stored()['normal_boss.json'][0]).toMatchObject({
      id: 'FixtureMaterial',
    });
    fireEvent.click(screen.getByRole('button', { name: /New Character/ }));
    fireEvent.change(screen.getByPlaceholderText('e.g. Hu Tao'), {
      target: { value: 'Fixture Character' },
    });
    fireEvent.change(screen.getByLabelText(/HoYoLAB Character ID/), {
      target: { value: '10000999' },
    });
    fillMaterials('New Character', {
      world_boss_material_id: ' Fixture Material ',
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Queue/ }));
    fireEvent.click(stage());
    fireEvent.click(screen.getByRole('button', { name: /2 Item\(s\)/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    const textarea = screen.getByRole('dialog').querySelector('textarea');
    const entry = JSON.parse(textarea.value);
    fireEvent.change(textarea, {
      target: { value: JSON.stringify({ ...entry, hoyolabId: '10000147' }) },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save JSON/ }));
    expect(screen.getByText(/already mapped to Danica/)).toBeInTheDocument();
    fireEvent.change(textarea, {
      target: { value: JSON.stringify({ ...entry, hoyolabId: ' 10000998 ' }) },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save JSON/ }));
    expect(collectStagedPayload(stored()).stagedMappings.characters).toEqual({
      10000998: 'FixtureCharacter',
    });
  });

  it('validates duplicate internal IDs and legacy entries without mappings', () => {
    expect(
      validateStaging({
        'characters.json': [
          { id: 'Danica', name: 'Danica', hoyolabId: '10000999' },
        ],
      })
    ).toMatch(/internal ID already exists/);
    expect(
      validateStaging({
        'characters.json': [{ id: 'Fixture', name: 'Fixture' }],
      })
    ).toMatch(/positive whole-number/);
  });

  it.each([
    ['New Character', 'HoYoLAB Character ID', 'e.g. Hu Tao', '10000999'],
    ['New Weapon', 'HoYoLAB Weapon ID', 'e.g. Staff of Homa', '19999'],
  ])(
    'rejects a second queued entity with the same still-unstaged numeric ID (%s)',
    (mode, label, placeholder, id) => {
      render(<DevBuilder />);
      fireEvent.click(screen.getByRole('button', { name: new RegExp(mode) }));
      fireEvent.change(screen.getByPlaceholderText(placeholder), {
        target: { value: 'First Fixture' },
      });
      fireEvent.change(screen.getByLabelText(new RegExp(label)), {
        target: { value: id },
      });
      fillMaterials(mode);
      fireEvent.click(screen.getByRole('button', { name: /Add to Queue/ }));
      fireEvent.change(screen.getByPlaceholderText(placeholder), {
        target: { value: 'Second Fixture' },
      });
      fireEvent.change(screen.getByLabelText(new RegExp(label)), {
        target: { value: id },
      });
      fillMaterials(mode);
      expect(stage()).toBeDisabled();
      expect(
        screen.getByRole('button', { name: /Add to Queue/ })
      ).toBeDisabled();
    }
  );

  it('revalidates an edited or removed staged material and blocks final export', () => {
    const material = {
      ...BUILDER_DATABASES['normal_boss.json'][0],
      id: 'StagedBoss',
      name: 'Staged Boss',
    };
    const character = {
      ...BUILDER_DATABASES['characters.json'][0],
      id: 'DependentCharacter',
      name: 'Dependent Character',
      hoyolabId: '10000999',
      materials: {
        ...BUILDER_DATABASES['characters.json'][0].materials,
        world_boss_material_id: 'StagedBoss',
      },
    };
    localStorage.setItem(
      'devBuilder_stagedUpdates',
      JSON.stringify({
        'characters.json': [character],
        'normal_boss.json': [material],
      })
    );
    render(<DevBuilder />);
    fireEvent.click(screen.getByRole('button', { name: /Generate DB Script/ }));
    expect(
      screen.getByRole('button', { name: /Download update_db/ })
    ).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: /2 Item/ }));
    const edits = screen.getAllByRole('button', { name: 'Edit' });
    fireEvent.click(edits[0]);
    const textarea = screen.getByRole('dialog').querySelector('textarea');
    fireEvent.change(textarea, { target: { value: '{broken' } });
    fireEvent.click(screen.getByRole('button', { name: /Save JSON/ }));
    expect(screen.getByText(/Invalid JSON format/)).toBeInTheDocument();
    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify({
          ...character,
          materials: { ...character.materials, world_boss_material_id: '   ' },
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save JSON/ }));
    expect(
      screen.getByText(/world_boss_material_id is required/)
    ).toBeInTheDocument();
    expect(
      stored()['characters.json'][0].materials.world_boss_material_id
    ).toBe('StagedBoss');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[1]);
    fireEvent.change(screen.getByRole('dialog').querySelector('textarea'), {
      target: { value: JSON.stringify({ ...material, id: 'RenamedBoss' }) },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save JSON/ }));
    expect(
      screen.getByRole('button', { name: /Download update_db/ })
    ).toBeDisabled();
    expect(
      screen.getAllByText(/world_boss_material_id.*StagedBoss/).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[1]);
    expect(stored()['normal_boss.json']).toEqual([]);
    expect(
      screen.getByRole('button', { name: /Download update_db/ })
    ).toBeDisabled();
  }, 10000);

  it('does not allow an unstaged material queue to satisfy a character dependency', () => {
    render(<DevBuilder />);
    fireEvent.change(screen.getByPlaceholderText('e.g. Basaltilade'), {
      target: { value: 'Queued Boss Drop' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Anemo Hypostasis'), {
      target: { value: 'Queued Boss' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Queue/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Character/ }));
    fireEvent.change(screen.getByPlaceholderText('e.g. Hu Tao'), {
      target: { value: 'Dependent Draft' },
    });
    fireEvent.change(screen.getByLabelText(/HoYoLAB Character ID/), {
      target: { value: '10000999' },
    });
    fillMaterials('New Character', {
      world_boss_material_id: 'QueuedBossDrop',
    });
    expect(stage()).toBeDisabled();
    expect(
      screen.getByText(/world_boss_material_id.*QueuedBossDrop/)
    ).toBeInTheDocument();
    expect(stored()['normal_boss.json']).toEqual([]);
  });

  const missingMappings = structuredClone(BUILDER_MAPPINGS);
  delete missingMappings.characters['10000147'];
  const missingAudit = auditHoyolabMappings({
    characters: BUILDER_DATABASES['characters.json'],
    weapons: BUILDER_DATABASES['weapons.json'],
    travelers,
    mappings: missingMappings,
  });
  function HealthFixture({ initial = [] }) {
    const [staged, setStaged] = useState({
      'characters.json': initial,
      'weapons.json': [],
    });
    const payload = collectStagedPayload({
      ...staged,
      'characters.json': staged['characters.json'].filter(
        (item) => item.hoyolabId
      ),
    });
    return (
      <>
        <MappingHealth
          audit={missingAudit}
          stagedUpdates={staged}
          setStagedUpdates={setStaged}
          existingMappings={missingMappings}
        />
        <output data-testid="repair-payload">{JSON.stringify(payload)}</output>
      </>
    );
  }

  it('stages a genuine missing mapping and produces a mapping-only export', () => {
    render(<HealthFixture />);
    expect(screen.getByText('Needs attention')).toBeInTheDocument();
    expect(screen.getByText(/2 Manekin IDs excluded/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('HoYoLAB ID for Danica'), {
      target: { value: '10000149' },
    });
    expect(screen.getByRole('button', { name: 'Stage repair' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('HoYoLAB ID for Danica'), {
      target: { value: '10000147' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Stage repair' }));
    expect(screen.getByText('Mapping repair staged')).toBeInTheDocument();
    const payload = JSON.parse(
      screen.getByTestId('repair-payload').textContent
    );
    expect(payload.stagedData['characters.json']).toEqual([]);
    expect(payload.stagedMappings.characters).toEqual({ 10000147: 'Danica' });
    const staged = {
      'characters.json': [
        {
          id: 'Danica',
          name: 'Danica',
          hoyolabId: '10000147',
          mappingOnly: true,
        },
      ],
    };
    expect(generateNodeScript(staged)).toContain('"10000147": "Danica"');
    expect(generateAssetScript(staged)).not.toContain('Danica');
  });

  it('does not show a broken legacy staged record as a completed repair', () => {
    render(<HealthFixture initial={[{ id: 'Danica', name: 'Danica' }]} />);
    expect(
      screen.getByText(/Staged entry needs attention/)
    ).toBeInTheDocument();
    expect(screen.queryByText('Mapping repair staged')).not.toBeInTheDocument();
    expect(screen.getByText(/0 staged mapping/)).toBeInTheDocument();
  });
});
