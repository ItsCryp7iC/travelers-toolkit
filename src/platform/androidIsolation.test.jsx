import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import useStore from '../store/useStore';
import Settings, { performCloudBackup } from '../pages/Settings';
import AppLayout from '../layouts/AppLayout';
import HoyoLoginModal from '../components/hoyolab/HoyoLoginModal';
import HoyolabSyncPreviewModal from '../components/HoyolabSyncPreviewModal';
import CookiePromptModal from '../components/CookiePromptModal';
import * as drive from '../utils/driveSync';
import { restoreLatestRecoveryBackup } from '../utils/backupUtils';
import { triggerGoogleAuth } from '../utils/googleAuthHelper';
import { notify } from '../utils/notify';

// Use the same mode expression as the production platform module, with a
// live getter so each case can exercise a different mode in one test file.
vi.mock('./android', () => ({
  get isAndroid() { return import.meta.env.MODE === 'android'; },
}));
vi.mock('../components/Settings/AchievementData', () => ({ default: () => null }));
vi.mock('../components/Settings/ProgressionDataHealth', () => ({ default: () => null }));

const initialState = useStore.getState();
const populated = {
  roster: { Amber: { level: 20, ascension: 1, targetLevel: 40, targetAscension: 2 } },
  trackedWeapons: [{ id: 'synthetic-weapon', name: 'Hunter\'s Bow', currentLevel: 20 }],
  inventory: { mora: 1234 },
  goals: [{ id: 'synthetic-goal' }],
};
const backup = {
  app: 'travelers-toolkit', schemaVersion: 1, createdAt: '2026-01-01T00:00:00Z',
  data: { roster: {}, trackedWeapons: [], inventory: { mora: 5 }, serverRegion: 'Asia' },
};

function setupMode(mode) {
  vi.stubEnv('MODE', mode);
  useStore.setState({ ...structuredClone(populated), googleConnected: true,
    googleUser: { name: 'Synthetic User', email: 'synthetic@example.invalid' },
    hoyolabConnected: true, hoyolabAccount: { uid: 123, nickname: 'Synthetic' },
    autoBackupEnabled: true, isSyncing: false, syncPayload: null });
}

function localData() {
  const { roster, trackedWeapons, inventory, goals } = useStore.getState();
  return { roster, trackedWeapons, inventory, goals };
}

beforeEach(() => {
  localStorage.clear();
  useStore.setState(initialState, true);
  vi.stubGlobal('fetch', vi.fn(async (url) => ({ ok: true, json: async () => {
    if (url === '/api/google/backups') return [];
    if (url === '/api/google/backups/auto/status') return { exists: false };
    if (url === '/api/google/backups/recovery') return backup;
    if (url === '/api/google/session') return { connected: true, user: { name: 'Synthetic User' } };
    if (url === '/api/hoyolab/session') return { connected: true };
    return { name: 'synthetic-backup.json' };
  } })));
});

afterEach(() => {
  cleanup();
  useStore.setState(initialState, true);
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Android local-only boundaries', () => {
  it('rejects every direct Drive request, recovery and injected upload with stale connected flags', async () => {
    setupMode('android');
    const importData = vi.fn();
    const uploadFn = vi.fn().mockResolvedValue({ name: 'mock' });
    for (const call of [() => drive.listBackupsFromDrive(), () => drive.uploadBackupToDrive(backup),
      () => drive.upsertAutoBackupToDrive(backup), () => drive.downloadBackupFromDrive('synthetic'),
      () => drive.downloadRecoveryBackupFromDrive(), () => drive.getAutoBackupStatus()]) {
      await expect(call()).rejects.toThrow('unavailable');
    }
    await expect(restoreLatestRecoveryBackup(importData)).rejects.toThrow('unavailable');
    expect(await performCloudBackup({ uploadFn })).toMatchObject({ success: false });
    expect(uploadFn).not.toHaveBeenCalled();
    expect(importData).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(localData()).toEqual(populated);
  });

  it('blocks notes, Google authentication and HoYoLAB session operations, including direct plan application', async () => {
    setupMode('android');
    const popup = vi.spyOn(window, 'open').mockReturnValue(null);
    const state = useStore.getState();
    expect(await state.handleSyncNotes()).toMatchObject({ error: 'unavailable' });
    expect(await state.checkGoogleSession()).toBe(false);
    expect(await state.checkHoyolabSession()).toBe(false);
    expect(await state.connectHoyolabSession('synthetic', 'synthetic')).toMatchObject({ error: 'unavailable' });
    await state.disconnectGoogleSession();
    await state.disconnectHoyolabSession();
    expect(await triggerGoogleAuth()).toBe(false);
    expect(() => state.applyHoyolabSync({ characters: [] })).toThrow('unavailable');
    expect(popup).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(localData()).toEqual(populated);
  });

  it('ignores login and auto-backup events and disables only Toolkit JSON file controls', async () => {
    setupMode('android');
    const successful = vi.spyOn(notify, 'success');
    const imported = vi.spyOn(useStore.getState(), 'importData');
    render(<MemoryRouter><AppLayout /><Settings /></MemoryRouter>);
    await act(async () => {
      window.dispatchEvent(new Event('google_interactive_login'));
      window.dispatchEvent(new Event('google_auto_backup_updated'));
    });
    const upload = screen.getByLabelText('Upload backup JSON file');
    expect(upload).toBeDisabled();
    expect(screen.getByRole('button', { name: /Import Backup/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Export Backup/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Sync to Google Drive/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Sign in with HoYoLAB/i })).toBeDisabled();
    expect(screen.queryByTestId('global-hoyolab-sync-btn')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Import GOOD/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Factory Reset/i })).toBeEnabled();
    await act(async () => {
      fireEvent.change(upload, { target: { files: [new File([JSON.stringify(backup)], 'synthetic.json')] } });
    });
    expect(imported).not.toHaveBeenCalled();
    expect(successful).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(localData()).toEqual(populated);
  });

  it('ignores interactive login when there is no local roster, weapon or inventory data', async () => {
    setupMode('android');
    const imported = vi.fn();
    useStore.setState({ roster: {}, trackedWeapons: [], inventory: {}, importData: imported });
    render(<MemoryRouter><AppLayout /></MemoryRouter>);
    await act(async () => window.dispatchEvent(new Event('google_interactive_login')));
    expect(imported).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not open directly mounted account or preview modals even with stale flags', () => {
    setupMode('android');
    const success = vi.fn();
    render(<><HoyoLoginModal isOpen onClose={vi.fn()} onSuccess={success} />
      <HoyolabSyncPreviewModal isOpen onClose={vi.fn()} />
      <CookiePromptModal onClose={vi.fn()} onSaveAndSync={success} /></>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(success).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(localData()).toEqual(populated);
  });
});

describe('Web positive controls', () => {
  it('retains Drive request contracts, notes and session success', async () => {
    setupMode('test');
    await expect(drive.listBackupsFromDrive()).resolves.toEqual([]);
    await drive.uploadBackupToDrive(backup);
    await drive.upsertAutoBackupToDrive(backup);
    await drive.downloadBackupFromDrive('synthetic');
    await drive.getAutoBackupStatus();
    const importData = vi.fn();
    expect(await restoreLatestRecoveryBackup(importData)).toBe(true);
    expect(importData).toHaveBeenCalledOnce();
    expect(await useStore.getState().handleSyncNotes()).toEqual({ success: true });
    expect(await useStore.getState().checkGoogleSession()).toBe(true);
    expect(await useStore.getState().connectHoyolabSession('synthetic', 'synthetic')).toEqual({ success: true });
    expect(fetch).toHaveBeenCalledWith('/api/google/backups/manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(backup) });
    expect(fetch).toHaveBeenCalledWith('/api/google/backups/auto', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(backup) });
    expect(fetch).toHaveBeenCalledWith('/api/google/backups/synthetic');
    expect(fetch).toHaveBeenCalledWith('/api/notes', expect.objectContaining({ method: 'POST' }));
    const popup = vi.spyOn(window, 'open').mockReturnValue(null);
    await triggerGoogleAuth();
    expect(popup).toHaveBeenCalledWith('/api/google/auth/start', 'GoogleLogin', expect.any(String));
  });

  it('retains web login event backup, backup refresh, and file import controls', async () => {
    setupMode('test');
    const imported = vi.fn();
    useStore.setState({ importData: imported });
    render(<MemoryRouter><AppLayout /><Settings /></MemoryRouter>);
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/google/backups'));
    fetch.mockClear();
    await act(async () => {
      window.dispatchEvent(new Event('google_interactive_login'));
      window.dispatchEvent(new Event('google_auto_backup_updated'));
    });
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/google/backups/auto', expect.objectContaining({ method: 'PUT' })));
    expect(fetch).toHaveBeenCalledWith('/api/google/backups');
    expect(screen.getByRole('button', { name: /Import Backup/i })).toBeEnabled();
    const exportButton = screen.getByRole('button', { name: /Export Backup/i });
    expect(exportButton).toBeEnabled();
    const createObjectURL = vi.fn().mockReturnValue('blob:synthetic');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(exportButton);
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(anchorClick).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:synthetic');
    const upload = screen.getByLabelText('Upload backup JSON file');
    expect(upload).toBeEnabled();
    fireEvent.change(upload, { target: { files: [new File([JSON.stringify(backup)], 'synthetic.json')] } });
    await waitFor(() => expect(imported).toHaveBeenCalledWith(expect.objectContaining({ inventory: { mora: 5 } }), expect.objectContaining({ origin: 'manual_file' })));
  });
});
