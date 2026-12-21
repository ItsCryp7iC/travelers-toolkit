import React, { StrictMode, useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Link, useLocation, useNavigate } from 'react-router-dom';
import AndroidNavigation from './AndroidNavigation';
import { useAndroidBack, useAndroidEditorBack } from './androidBack';
import BatchAddWeaponModal from '../components/BatchAddWeaponModal';
import AddWeaponModal from '../components/AddWeaponModal';
import CharacterModal from '../components/CharacterModal';
import AddCharacterModal from '../components/AddCharacterModal';
import BulkEditCharacterModal from '../components/BulkEditCharacterModal';
import BulkEditWeaponModal from '../components/BulkEditWeaponModal';
import useStore from '../store/useStore';
import weaponsData from '../data/weapons.json';
import charactersData from '../utils/characters';

const native = vi.hoisted(() => ({ listeners: new Set(), register: vi.fn() }));
vi.mock('@tauri-apps/api/app', () => ({ onBackButtonPress: native.register }));
vi.mock('./android', () => ({ get isAndroid() { return import.meta.env.MODE === 'android'; } }));

function Fixture() {
  const location = useLocation();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [dirty, setDirty] = useState(false);
  useAndroidBack(drawer, () => setDrawer(false), 'drawer');
  useAndroidEditorBack(modal, () => setModal(false), dirty);
  useAndroidBack(confirm, () => setConfirm(false), 'confirmation');
  return <>
    <output>{location.pathname + location.search}</output>
    <Link to="/characters">Characters</Link>
    <Link to="/planner?tab=one">Planner</Link>
    <Link to="/planner?tab=two">Planner tab</Link>
    <Link to="/inventory?tab=one">Inventory</Link>
    <Link to="/inventory?tab=two">Inventory tab</Link>
    <button onClick={() => navigate(-1)}>Browser back</button>
    <button onClick={() => setDrawer(true)}>Drawer</button>
    <button onClick={() => setModal(true)}>Editor</button>
    <button onClick={() => setConfirm(true)}>Confirm</button>
    <button onClick={() => setDirty(true)}>Modify</button>
    <Link to="/privacy">Privacy</Link>
    <Link to="/terms">Terms</Link>
    <Link to="/changelog">Changelog</Link>
    <div>{drawer && 'Drawer open'}</div>
    <div>{modal && 'Editor open'}</div>
    <div>{confirm && 'Confirm open'}</div>
  </>;
}
function mount(initialEntries = ['/']) {
  render(<StrictMode><MemoryRouter initialEntries={initialEntries}><AndroidNavigation><Fixture /></AndroidNavigation></MemoryRouter></StrictMode>);
}
const click = label => fireEvent.click(screen.getByText(label));
async function back() {
  await waitFor(() => expect(native.listeners.size).toBe(1));
  act(() => [...native.listeners][0]());
}
beforeEach(() => {
  native.register.mockImplementation(async callback => {
    native.listeners.add(callback);
    return { unregister: async () => native.listeners.delete(callback) };
  });
});
afterEach(async () => {
  cleanup();
  await waitFor(() => expect(native.listeners.size).toBe(0));
  vi.unstubAllEnvs();
  native.register.mockClear();
});

it('dismisses one Android layer per Back before returning to Dashboard, with one listener', async () => {
  vi.stubEnv('MODE', 'android');
  mount();
  expect(native.listeners.size).toBe(0);
  click('Characters');
  click('Drawer');
  click('Editor');
  click('Confirm');
  await back();
  expect(screen.queryByText('Confirm open')).toBeNull();
  expect(screen.getByText('Editor open')).toBeTruthy();
  await back();
  expect(screen.queryByText('Editor open')).toBeNull();
  expect(screen.getByText('Drawer open')).toBeTruthy();
  await back();
  expect(screen.queryByText('Drawer open')).toBeNull();
  expect(screen.getByText('/characters')).toBeTruthy();
  await back();
  expect(screen.getByText('/')).toBeTruthy();
  await waitFor(() => expect(native.listeners.size).toBe(0));
});

it('replaces Android sibling routes and tabs, preserving one root entry', async () => {
  vi.stubEnv('MODE', 'android');
  mount();
  for (const label of ['Characters', 'Planner', 'Planner tab', 'Inventory', 'Inventory tab']) click(label);
  click('Browser back');
  expect(screen.getByText('/inventory?tab=two')).toBeTruthy();
  await back();
  expect(screen.getByText('/')).toBeTruthy();
});

it('preserves browser history and does not register native Back on web', () => {
  vi.stubEnv('MODE', 'test');
  mount();
  click('Planner');
  click('Planner tab');
  click('Browser back');
  expect(screen.getByText('/planner?tab=one')).toBeTruthy();
  expect(native.register).not.toHaveBeenCalled();
});

it('keeps a dirty editor open when discard is declined and closes it when confirmed', async () => {
  vi.stubEnv('MODE', 'android');
  mount(['/characters']);
  click('Editor');
  click('Modify');
  const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    await back();
    expect(screen.getByText('Editor open')).toBeTruthy();
    expect(screen.getByText('/characters')).toBeTruthy();
    confirmation.mockReturnValue(true);
    await back();
    expect(screen.queryByText('Editor open')).toBeNull();
    expect(screen.getByText('/characters')).toBeTruthy();
  } finally {
    confirmation.mockRestore();
  }
});

it('returns a nested legal screen to its parent query and releases the listener on unmount', async () => {
  vi.stubEnv('MODE', 'android');
  mount(['/planner?tab=two']);
  await waitFor(() => expect(native.listeners.size).toBe(1));
  click('Privacy');
  expect(screen.getByText('/privacy')).toBeTruthy();
  await back();
  expect(screen.getByText('/planner?tab=two')).toBeTruthy();
  cleanup();
  await waitFor(() => expect(native.listeners.size).toBe(0));
});

it('dismisses the conditionally mounted batch weapon dialog before navigating', async () => {
  vi.stubEnv('MODE', 'android');
  const close = vi.fn();
  render(<MemoryRouter initialEntries={['/weapons']}><AndroidNavigation>
    <BatchAddWeaponModal onClose={close} />
  </AndroidNavigation></MemoryRouter>);
  await back();
  expect(close).toHaveBeenCalledOnce();
});


it('retains nested parents and collapses repeated legal cross-links', async () => {
  vi.stubEnv('MODE', 'android');
  mount(['/characters']);
  click('Privacy');
  click('Terms');
  await back();
  expect(screen.getByText('/privacy')).toBeTruthy();
  click('Terms');
  click('Changelog');
  for (let i = 0; i < 10; i++) {
    click('Privacy');
    click('Terms');
    click('Changelog');
  }
  await back();
  expect(screen.getByText('/terms')).toBeTruthy();
  await back();
  expect(screen.getByText('/privacy')).toBeTruthy();
  await back();
  expect(screen.getByText('/characters')).toBeTruthy();
});

it('returns direct legal launches through linked pages to Dashboard', async () => {
  vi.stubEnv('MODE', 'android');
  mount(['/terms']);
  click('Privacy');
  await back();
  expect(screen.getByText('/terms')).toBeTruthy();
  await back();
  expect(screen.getByText('/')).toBeTruthy();
});

const weaponData = weaponsData.find(w => w.name === 'Harbinger of Dawn');
const firstWeapon = { id: 'synthetic-one', weaponName: weaponData.name, level: 1, ascension: 0, targetLevel: 90, targetAscension: 6, currentRefinement: 1, targetRefinement: 1, assignedTo: null, hasEventBonus: false };
const secondWeapon = { ...firstWeapon, id: 'synthetic-two', level: 5 };
const character = charactersData.find(c => c.name === 'Amber');

function setupEditors() {
  useStore.setState({ roster: { Amber: { level: 1, ascension: 0, targetLevel: 90, targetAscension: 6, talents: { normal: 1, skill: 1, burst: 1 }, targetTalents: { normal: 10, skill: 10, burst: 10 } } }, trackedWeapons: [firstWeapon, secondWeapon] });
}
function mountEditor(element) {
  render(<MemoryRouter initialEntries={['/weapons']}><AndroidNavigation>{element}</AndroidNavigation></MemoryRouter>);
}

it.each(['android', 'test'])('keeps Edit mode identity and saves only the selected duplicate ID in %s', mode => {
  vi.stubEnv('MODE', mode);
  setupEditors();
  const close = vi.fn();
  mountEditor(<AddWeaponModal existingWeapon={{ ...secondWeapon, data: weaponData }} onClose={close} />);
  expect(screen.queryByLabelText('Back to weapon selection')).toBeNull();
  fireEvent.click(screen.getByLabelText(/Event Enhancement EXP Bonus/));
  fireEvent.click(screen.getByText('Save Progress'));
  expect(useStore.getState().trackedWeapons.find(w => w.id === firstWeapon.id)).toEqual(firstWeapon);
  expect(useStore.getState().trackedWeapons.find(w => w.id === secondWeapon.id)).toMatchObject({ id: secondWeapon.id, weaponName: secondWeapon.weaponName, level: 5, hasEventBonus: true });
  expect(close).toHaveBeenCalledOnce();
});

it('guards actual weapon editor close, backdrop, keyboard and navigation without losing draft', async () => {
  vi.stubEnv('MODE', 'android');
  setupEditors();
  const close = vi.fn();
  const next = vi.fn();
  const prev = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<AddWeaponModal existingWeapon={{ ...firstWeapon, data: weaponData }} onClose={close} onNext={next} onPrev={prev} hasNext hasPrev />);
    fireEvent.click(screen.getByLabelText(/Event Enhancement EXP Bonus/));
    await back();
    fireEvent.click(screen.getByLabelText('Close modal'));
    fireEvent.mouseDown(screen.getByRole('dialog'));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getAllByLabelText('Next weapon')[0]);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.click(screen.getByText('Cancel'));
    expect(confirm).toHaveBeenCalledTimes(7);
    expect(close).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(prev).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Event Enhancement EXP Bonus/).checked).toBe(true);
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getAllByLabelText('Next weapon')[0]);
    expect(next).toHaveBeenCalledOnce();
  } finally { confirm.mockRestore(); }
});

it('guards actual character draft and saves without an extra prompt', async () => {
  vi.stubEnv('MODE', 'android');
  setupEditors();
  const close = vi.fn();
  const next = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<CharacterModal character={character} onClose={close} onNext={next} hasNext />);
    fireEvent.click(screen.getAllByLabelText('Increase talent level')[0]);
    await back();
    fireEvent.click(screen.getByLabelText('Close modal'));
    fireEvent.click(screen.getByRole('dialog'));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getAllByLabelText('Next character')[0]);
    expect(confirm).toHaveBeenCalledTimes(5);
    expect(close).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    fireEvent.click(document.getElementById('modal-save-btn'));
    expect(confirm).toHaveBeenCalledTimes(5);
    expect(close).toHaveBeenCalledOnce();
    expect(useStore.getState().roster.Amber.talents.normal).toBe(2);
  } finally { confirm.mockRestore(); }
});

it('guards edited Add flow selection transitions but allows a pristine form to close', () => {
  vi.stubEnv('MODE', 'android');
  setupEditors();
  const close = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<AddWeaponModal initialWeapon={weaponData} onClose={close} />);
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(/Event Enhancement EXP Bonus/));
    fireEvent.click(screen.getByLabelText('Back to weapon selection'));
    expect(screen.getByLabelText(/Event Enhancement EXP Bonus/).checked).toBe(true);
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByLabelText('Back to weapon selection'));
    expect(screen.getByRole('dialog', {name:'Select a Weapon'})).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(close).toHaveBeenCalledTimes(2);
  } finally { confirm.mockRestore(); }
});

it.each([
  ['character', AddCharacterModal, {}, () => document.querySelector('.grid button')],
  ['batch weapon', BatchAddWeaponModal, {}, () => document.querySelector('.grid [role="button"]')],
  ['bulk character', BulkEditCharacterModal, {isOpen:true, selectedIds:['Amber']}, () => document.querySelector('input[type="checkbox"]')],
  ['bulk weapon', BulkEditWeaponModal, {isOpen:true, selectedIds:[firstWeapon.id]}, () => document.querySelector('input[type="checkbox"]')],
])('guards dirty %s editor Cancel and Back', async (_name, Editor, props, control) => {
  vi.stubEnv('MODE', 'android');
  setupEditors();
  const close = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<Editor {...props} onClose={close} />);
    const field = control();
    expect(field).toBeTruthy();
    fireEvent.click(field);
    fireEvent.click(screen.getByText('Cancel'));
    await back();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(close).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByText('Cancel'));
    expect(close).toHaveBeenCalledOnce();
  } finally { confirm.mockRestore(); }
});


it('Escape dismisses the top Android overlay before consulting a dirty editor', () => {
  vi.stubEnv('MODE', 'android');
  mount(['/characters']);
  click('Editor');
  click('Modify');
  click('Confirm');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Confirm open')).toBeNull();
    expect(screen.getByText('Editor open')).toBeTruthy();
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(confirm).toHaveBeenCalledOnce();
  } finally { confirm.mockRestore(); }
});

it('confirmed Android character removal bypasses a redundant discard prompt', () => {
  vi.stubEnv('MODE', 'android');
  setupEditors();
  const close = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<CharacterModal character={character} onClose={close} />);
    fireEvent.click(screen.getAllByLabelText('Increase talent level')[0]);
    fireEvent.click(screen.getByLabelText('Remove Amber from roster'));
    expect(useStore.getState().roster.Amber).toBeTruthy();
    expect(close).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByLabelText('Remove Amber from roster'));
    expect(useStore.getState().roster.Amber).toBeUndefined();
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).toHaveBeenCalledTimes(2);
  } finally { confirm.mockRestore(); }
});

it('web dirty dismissal retains browser behavior', () => {
  vi.stubEnv('MODE', 'test');
  setupEditors();
  const close = vi.fn();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  try {
    mountEditor(<AddWeaponModal existingWeapon={{ ...firstWeapon, data: weaponData }} onClose={close} />);
    fireEvent.click(screen.getByLabelText(/Event Enhancement EXP Bonus/));
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(close).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
  } finally { confirm.mockRestore(); }
});
