import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  renderHook,
  render,
  cleanup,
  fireEvent,
  screen,
} from '@testing-library/react';
import { useBuilderStaging } from './useBuilderStaging';
import DevBuilder from '../DevBuilder';

const key = 'devBuilder_stagedUpdates';
beforeEach(() => localStorage.removeItem(key));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DB Builder saved staging recovery', () => {
  it.each([
    '{broken staging',
    '{"characters.json":[],"characters.json":[{"id":"RetainMe"}]}',
    '{"weapons.json":null}',
  ])('preserves invalid saved staging verbatim: %s', (raw) => {
    localStorage.setItem(key, raw);
    const { result } = renderHook(() => useBuilderStaging());
    expect(result.current.recovery.raw).toBe(raw);
    expect(localStorage.getItem(key)).toBe(raw);
    act(() => result.current.setStagedUpdates({ 'characters.json': [] }));
    expect(localStorage.getItem(key)).toBe(raw);
    act(() => result.current.handleClearStaging());
    expect(result.current.recovery).toBeNull();
    expect(JSON.parse(localStorage.getItem(key))['characters.json']).toEqual(
      []
    );
  });
  it.each([
    ['weapons.json', null],
    ['characters.json', 'invalid'],
    ['characters.json', 7],
    ['characters.json', false],
    ['normal_boss.json', []],
    ['common_enemy.json', [{ id: 'Nested' }]],
  ])('routes malformed %s records to recovery: %j', (filename, entry) => {
    const raw = JSON.stringify(
      { [filename]: [{ id: 'Legacy' }, entry] },
      null,
      2
    );
    localStorage.setItem(key, raw);
    render(<DevBuilder />);
    expect(
      screen.getByRole('heading', { name: 'Saved staging recovery' })
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      `${filename}[1] must be a record object`
    );
    expect(screen.getByLabelText('Original saved staging')).toHaveValue(raw);
    expect(localStorage.getItem(key)).toBe(raw);
    expect(
      screen.queryByRole('button', { name: /New Weapon/ })
    ).not.toBeInTheDocument();
  });
  it('shows the original raw value for recovery and requires explicit reset', () => {
    const raw = '{"characters.json":[],"characters.json":[{"id":"RetainMe"}]}';
    localStorage.setItem(key, raw);
    render(<DevBuilder />);
    expect(screen.getByText(/Saved staging recovery/)).toBeInTheDocument();
    expect(screen.getByLabelText('Original saved staging')).toHaveValue(raw);
    expect(
      screen.getByRole('button', { name: 'Download original staging' })
    ).toBeEnabled();
    expect(localStorage.getItem(key)).toBe(raw);
    fireEvent.click(
      screen.getByRole('button', { name: 'Reset saved staging' })
    );
    expect(screen.getByText('Database Builder')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(key))['characters.json']).toEqual(
      []
    );
  });
  it('retains compatible legacy staged arrays', () => {
    const legacy = {
      'characters.json': [{ id: 'Draft', name: 'Draft' }],
      'weapons.json': [{ id: 'LegacyWeapon' }],
      'normal_boss.json': [{}],
    };
    localStorage.setItem(key, JSON.stringify(legacy));
    const { result } = renderHook(() => useBuilderStaging());
    expect(result.current.recovery).toBeNull();
    expect(result.current.stagedUpdates).toMatchObject(legacy);
  });
  it('allows incomplete legacy objects to enter weapon mode and open the staging editor', () => {
    localStorage.setItem(
      key,
      JSON.stringify({
        'weapons.json': [{ id: 'LegacyWeapon' }],
        'normal_boss.json': [{}],
      })
    );
    render(<DevBuilder />);
    fireEvent.click(screen.getByRole('button', { name: /New Weapon/ }));
    expect(screen.getByLabelText(/HoYoLAB Weapon ID/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /2 Item/ }));
    expect(screen.getByText('LegacyWeapon')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(
      JSON.parse(screen.getByRole('dialog').querySelector('textarea').value)
    ).toEqual({ id: 'LegacyWeapon' });
  });
  it('blocks persistence after storage read failure and keeps recovery when clearing fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('unavailable');
    });
    const write = vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
      throw new Error('unavailable');
    });
    const { result } = renderHook(() => useBuilderStaging());
    expect(result.current.recovery.error).toMatch(/could not be read/);
    expect(write).not.toHaveBeenCalled();
    act(() => result.current.handleClearStaging());
    expect(result.current.recovery).not.toBeNull();
    expect(result.current.storageError).toMatch(/could not be cleared/);
    expect(write).not.toHaveBeenCalled();
  });
  it('handles storage write failure and preserves in-memory staged work', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { result } = renderHook(() => useBuilderStaging());
    expect(result.current.storageError).toMatch(/could not be saved/);
    act(() =>
      result.current.setStagedUpdates((previous) => ({
        ...previous,
        'characters.json': [{ id: 'Draft' }],
      }))
    );
    expect(result.current.stagedUpdates['characters.json']).toEqual([
      { id: 'Draft' },
    ]);
    expect(result.current.storageError).toMatch(/could not be saved/);
  });
});
