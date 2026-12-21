import { useAndroidBack } from '../platform/androidBack';
import React, { useState, useEffect, useRef } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import useStore from '../store/useStore'
import { upsertAutoBackupToDrive } from '../utils/driveSync'
import { triggerGoogleAuth } from '../utils/googleAuthHelper'
import { getBackupPayload, isLocalUserDataEmpty } from '../utils/backupPayload'
import ResinTracker from '../components/ResinTracker'
import RealmCurrencyTracker from '../components/RealmCurrencyTracker'
import HoyolabSyncPreviewModal from '../components/HoyolabSyncPreviewModal'
import NotificationContainer from '../components/NotificationContainer'
import { acquireBodyScrollLock } from '../utils/scrollLock'
import { notify } from '../utils/notify'
import { isAndroid } from '../platform/android'

const navSections = [
  {
    id: 'progression',
    label: 'Progression',
    items: [
      { to: '/', label: 'Dashboard', icon: '/Dashboard.png', id: 'nav-dashboard' },
      { to: '/characters', label: 'Characters', icon: '/Characters.png', id: 'nav-characters' },
      { to: '/weapons', label: 'Weapons', icon: '/Weapons.png', id: 'nav-weapons' },
      { to: '/builds', label: 'Character Builds', icon: '📖', id: 'nav-builds' },
      { to: '/planner', label: 'Planner', icon: '/Planner.png', id: 'nav-planner' },
      { to: '/inventory', label: 'Inventory', icon: '/Inventory.png', id: 'nav-inventory' },
    ],
  },
  {
    id: 'records',
    label: 'Records',
    items: [
      { to: '/achievements', label: 'Achievements', icon: 'https://raw.githubusercontent.com/ItsCryp7iC/travelers-toolkit-image-resources/refs/heads/main/achievements/achievements.png', id: 'nav-achievements' },
      { to: '/activity', label: 'Activity History', icon: '⏱️', id: 'nav-activity' },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      { to: '/changelog', label: 'Changelog', icon: '📝', id: 'nav-changelog' },
      { to: '/settings', label: 'Settings', icon: '⚙️', id: 'nav-settings' },
    ],
  },
];

const PLANNER_TABS = [
 { id: 'daily_action', label: 'Daily Action', icon: '📅' },
 { id: 'currency_exp', label: 'Currency & EXP', icon: '/CurrencyExp.png' },
 { id: 'normal_boss', label: 'Normal Boss', icon: '/NormalBoss.png' },
 { id: 'weekly_boss', label: 'Weekly Boss', icon: '/WeeklyBoss.png' },
 { id: 'talent', label: 'Talents', icon: '/TalentMats.png' },
 { id: 'common_enhancement', label: 'Common Mats', icon: '/CommonEnemy.png' },
 { id: 'elite_enhancement', label: 'Elite Mats', icon: '/EliteEnemy.png' },
 { id: 'weapon_ascension', label: 'Weapon Mats', icon: '/WeaponAscMats.png' },
 { id: 'local_specialty', label: 'Local Specialty', icon: '/LocalSpecialties.png' },
 { id: 'character_gem', label: 'Gems', icon: '/Gems.png' },
 { id: 'forging_materials', label: 'Forging Mats', icon: '/Forging.png' },
 { id: 'per_character', label: 'Characters', icon: '/Characters.png' },
 { id: 'per_weapon', label: 'Weapons', icon: '/Weapons.png' }
];

const INVENTORY_TABS = [
 { id: 'currency_exp', label: 'Currency & Exp', icon: '/CurrencyExp.png' },
 { id: 'normal_boss', label: 'Normal Boss', icon: '/NormalBoss.png' },
 { id: 'weekly_boss', label: 'Weekly Boss', icon: '/WeeklyBoss.png' },
 { id: 'talent_mats', label: 'Talent Mats', icon: '/TalentMats.png' },
 { id: 'common_mats', label: 'Common Mats', icon: '/CommonEnemy.png' },
 { id: 'elite_mats', label: 'Elite Mats', icon: '/EliteEnemy.png' },
 { id: 'weapon_asc', label: 'Weapon Asc', icon: '/WeaponAscMats.png' },
 { id: 'local_spec', label: 'Local Spec', icon: '/LocalSpecialties.png' },
 { id: 'character_gems', label: 'Character Gems', icon: '/Gems.png' },
 { id: 'billet', label: 'Billet', icon: '/Forging.png' },
 { id: 'forging_ore', label: 'Forging Ore', icon: '/Forging.png' },
];

const devItems = [
 { to: '/builder', label: 'DB Builder', icon: '🔧', id: 'nav-builder' },
]

function getTimeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 0) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.floor(hrs / 24)} days ago`;
}

export default function AppLayout() {
 const location = useLocation();
 const [sidebarOpen, setSidebarOpen] = useState(false)

  // Lock body scrolling when mobile drawer is open
  useEffect(() => {
    if (!sidebarOpen) return;
    return acquireBodyScrollLock();
  }, [sidebarOpen]);
 const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(() => {
   const saved = localStorage.getItem('tt-desktop-sidebar-collapsed');
   return saved === 'true';
 })

  const handleSyncNotes = useStore((s) => s.handleSyncNotes)
  const syncPayload = useStore((s) => s.syncPayload)
  const trackedWeapons = useStore((s) => s.trackedWeapons) || []
  const hoyolabConnected = useStore((s) => !isAndroid && s.hoyolabConnected);
  const lastHoyolabCharacterSyncAt = useStore((s) => s.lastHoyolabCharacterSyncAt);
  const hasCookie = hoyolabConnected;
  const [isHoyolabSyncOpen, setIsHoyolabSyncOpen] = useState(false);

  useEffect(() => {
    if (!isAndroid) handleSyncNotes(true)
  }, [])

  useEffect(() => {
    localStorage.setItem('tt-desktop-sidebar-collapsed', isDesktopCollapsed);
  }, [isDesktopCollapsed])

 const [activeFlyout, setActiveFlyout] = useState(null)

 useEffect(() => {
   const handleClickOutside = (e) => {
     if (activeFlyout && !e.target.closest('.flyout-container')) {
       setActiveFlyout(null);
     }
   };
   const handleEsc = (e) => {
     if (e.key === 'Escape') setActiveFlyout(null);
   };
   document.addEventListener('mousedown', handleClickOutside);
   document.addEventListener('keydown', handleEsc);
   return () => {
     document.removeEventListener('mousedown', handleClickOutside);
     document.removeEventListener('keydown', handleEsc);
   };
 }, [activeFlyout]);

 const [isPlannerOpen, setIsPlannerOpen] = useState(location.pathname === '/planner')
 const [isInventoryOpen, setIsInventoryOpen] = useState(location.pathname === '/inventory')
 const rosterCount = useStore((s) => Object.keys(s.roster).length)
 const showDbBuilder = useStore((s) => s.showDbBuilder)
 const googleUser = useStore((s) => isAndroid ? null : s.googleUser)
 const disconnectGoogleSession = useStore((s) => s.disconnectGoogleSession)

 const [dropdownOpen, setDropdownOpen] = useState(false)
  useAndroidBack(sidebarOpen, () => setSidebarOpen(false), 'drawer');
  useAndroidBack(Boolean(activeFlyout), () => setActiveFlyout(null), 'drawer');
  useAndroidBack(dropdownOpen, () => setDropdownOpen(false), 'drawer');
 const dropdownRef = useRef(null)

 useEffect(() => {
   const handleKeyDown = (e) => {
     if (e.key === 'Escape') {
       if (dropdownOpen) setDropdownOpen(false);
       if (sidebarOpen) setSidebarOpen(false);
     }
   };
   const handleClickOutside = (e) => {
     if (dropdownOpen && dropdownRef.current && !dropdownRef.current.contains(e.target)) {
       setDropdownOpen(false);
     }
   };
   document.addEventListener('keydown', handleKeyDown);
   document.addEventListener('mousedown', handleClickOutside);
   return () => {
     document.removeEventListener('keydown', handleKeyDown);
     document.removeEventListener('mousedown', handleClickOutside);
   };
 }, [dropdownOpen, sidebarOpen]);

 const login = () => {
   if (isAndroid) {
     notify.info('Google sign-in is unavailable in the Android prototype.');
     return;
   }
   triggerGoogleAuth();
 };

 const backupTimeoutRef = useRef(null);

 const saveLocalSnapshot = (state) => {
   const dataToExport = getBackupPayload(state);
   try {
     localStorage.setItem('tt-local-backup', JSON.stringify(dataToExport));
     console.log('Local snapshot saved.');
   } catch (e) {
     console.error('Failed to save local snapshot', e);
   }
 };

 const performCloudBackup = (state) => {
   if (!isAndroid && state.googleConnected) {
     const dataToExport = getBackupPayload(state);
     upsertAutoBackupToDrive(dataToExport).then(() => {
       console.log('Silent auto-backup to Google Drive succeeded.');
       window.dispatchEvent(new Event('google_auto_backup_updated'));
     }).catch(err => {
       console.error('Silent auto-backup to Google Drive failed:', err);
     });
   }
 };

 useEffect(() => {
   if (isAndroid) return;
   const handleInteractiveLogin = async () => {
     if (backupTimeoutRef.current) {
       clearTimeout(backupTimeoutRef.current);
       backupTimeoutRef.current = null;
     }
     const currentState = useStore.getState();

     if (isLocalUserDataEmpty(currentState)) {
        try {
          const { restoreLatestRecoveryBackup } = await import('../utils/backupUtils');
          const success = await restoreLatestRecoveryBackup(currentState.importData);
          if (success) {
            notify.success('Latest cloud state restored successfully.');
            return;
          }
        } catch (e) {
          notify.error('Restore failed: ' + e.message);
          return;
        }
     }

     if (currentState.autoBackupEnabled) {
       // CLOUD ONLY
       performCloudBackup(currentState);
     }
   };
   window.addEventListener('google_interactive_login', handleInteractiveLogin);
   return () => window.removeEventListener('google_interactive_login', handleInteractiveLogin);
 }, []);

 useEffect(() => {
   if (isAndroid) return;
   const unsub = useStore.subscribe((state, prevState) => {
     if (!state.autoBackupEnabled) {
       if (backupTimeoutRef.current) {
         clearTimeout(backupTimeoutRef.current);
         backupTimeoutRef.current = null;
       }
       return;
     }

     const dataChanged =
       state.roster !== prevState.roster ||
       state.trackedWeapons !== prevState.trackedWeapons ||
       state.inventory !== prevState.inventory ||
       state.serverRegion !== prevState.serverRegion ||
       state.showDbBuilder !== prevState.showDbBuilder;

     if (dataChanged) {
       if (backupTimeoutRef.current) {
         clearTimeout(backupTimeoutRef.current);
       }
       backupTimeoutRef.current = setTimeout(() => {
         backupTimeoutRef.current = null;
         const currentState = useStore.getState();
         saveLocalSnapshot(currentState);
         performCloudBackup(currentState);
       }, 4000);
     }
   });

   return () => {
     unsub();
     if (backupTimeoutRef.current) clearTimeout(backupTimeoutRef.current);
   };
 }, []);

 const currentTab = new URLSearchParams(location.search).get('tab');
 const plannerTab = location.pathname === '/planner' ? currentTab || 'daily_action' : null;
 const inventoryTab = location.pathname === '/inventory' ? currentTab || 'currency_exp' : null;

 const renderNavItem = (item) => {
   if (item.id === 'nav-planner') {
     if (isDesktopCollapsed) {
       return (
         <div key={item.to} className="flyout-container relative flex flex-col">
           <div
             title={item.label}
             className={`sidebar-nav-link cursor-pointer flex items-center justify-center ${location.pathname.startsWith('/planner') ? 'active' : ''}`}
             onClick={() => setActiveFlyout(activeFlyout === 'planner' ? null : 'planner')}
           >
             <span className="nav-icon text-base w-5 text-center flex items-center justify-center">
               {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
             </span>
             <span className="hidden">{item.label}</span>
           </div>
           {activeFlyout === 'planner' && (
             <div className="absolute left-full top-0 ml-3 w-52 bg-[rgb(0,4,30)]/85 backdrop-blur-[12px] border border-[var(--border)] rounded-xl py-2 shadow-2xl z-[9999]">
               <div className="px-4 py-2 border-b border-[var(--border)] mb-1">
                 <p className="text-xs font-semibold text-primary uppercase tracking-wider">{item.label}</p>
               </div>
               {PLANNER_TABS.map(tab => (
                 <Link
                   key={tab.id}
                   to={`/planner?tab=${tab.id}`}
                   className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
                   onClick={() => setActiveFlyout(null)}
                 >
                   <span className="w-5 flex items-center justify-center">{tab.icon.includes('.png') ? <img src={tab.icon} alt={tab.label} className="w-5 h-5 object-contain" /> : tab.icon}</span>
                   <span>{tab.label}</span>
                 </Link>
               ))}
             </div>
           )}
         </div>
       );
     }
     return (
       <div key={item.to} className="flex flex-col">
         <div
           className={`sidebar-nav-link cursor-pointer flex items-center justify-between ${location.pathname === '/planner' ? 'active' : ''}`}
           onClick={() => setIsPlannerOpen(!isPlannerOpen)}
         >
           <div className="flex items-center">
             <span className="nav-icon text-base w-5 text-center mr-2 flex items-center justify-center">
               {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
             </span>
             <span>{item.label}</span>
           </div>
           <span className={`text-xs text-gray-500 transition-transform ${isPlannerOpen ? 'rotate-180' : ''}`}>▼</span>
         </div>
         {isPlannerOpen && (
           <div className="flex flex-col mt-1 mb-2">
             {PLANNER_TABS.map(tab => {
               const isTabActive = location.pathname === '/planner' && plannerTab === tab.id;
               return (
                 <Link
                   key={tab.id}
                   to={`/planner?tab=${tab.id}`}
                   className={`flex items-center gap-2 py-2.5 min-h-[40px] pl-12 pr-4 text-xs transition-colors ${
                     isTabActive ? 'text-primary ' : 'text-[var(--muted)] hover:text-gray-200'
                   }`}
                   onClick={() => setSidebarOpen(false)}
                 >
                   <span className="opacity-70 w-5 flex items-center justify-center">{tab.icon.includes('.png') ? <img src={tab.icon} alt={tab.label} className="w-5 h-5 object-contain" /> : tab.icon}</span>
                   <span>{tab.label}</span>
                 </Link>
               )
             })}
           </div>
         )}
       </div>
     );
   }

   if (item.id === 'nav-inventory') {
     if (isDesktopCollapsed) {
       return (
         <div key={item.to} className="flyout-container relative flex flex-col">
           <div
             title={item.label}
             className={`sidebar-nav-link cursor-pointer flex items-center justify-center ${location.pathname.startsWith('/inventory') ? 'active' : ''}`}
             onClick={() => setActiveFlyout(activeFlyout === 'inventory' ? null : 'inventory')}
           >
             <span className="nav-icon text-base w-5 text-center flex items-center justify-center">
               {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
             </span>
             <span className="hidden">{item.label}</span>
           </div>
           {activeFlyout === 'inventory' && (
             <div className="absolute left-full top-0 ml-3 w-52 bg-[rgb(0,4,30)]/85 backdrop-blur-[12px] border border-[var(--border)] rounded-xl py-2 shadow-2xl z-[9999]">
               <div className="px-4 py-2 border-b border-[var(--border)] mb-1">
                 <p className="text-xs font-semibold text-primary uppercase tracking-wider">{item.label}</p>
               </div>
               {INVENTORY_TABS.map(tab => (
                 <Link
                   key={tab.id}
                   to={`/inventory?tab=${tab.id}`}
                   className="flex items-center gap-3 px-4 py-2 text-sm text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors"
                   onClick={() => setActiveFlyout(null)}
                 >
                   <span className="w-5 flex items-center justify-center">{tab.icon.includes('.png') ? <img src={tab.icon} alt={tab.label} className="w-5 h-5 object-contain" /> : tab.icon}</span>
                   <span>{tab.label}</span>
                 </Link>
               ))}
             </div>
           )}
         </div>
       );
     }
     return (
       <div key={item.to} className="flex flex-col">
         <div
           className={`sidebar-nav-link cursor-pointer flex items-center justify-between ${location.pathname === '/inventory' ? 'active' : ''}`}
           onClick={() => setIsInventoryOpen(!isInventoryOpen)}
         >
           <div className="flex items-center">
             <span className="nav-icon text-base w-5 text-center mr-2 flex items-center justify-center">
               {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
             </span>
             <span>{item.label}</span>
           </div>
           <span className={`text-xs text-gray-500 transition-transform ${isInventoryOpen ? 'rotate-180' : ''}`}>▼</span>
         </div>
         {isInventoryOpen && (
           <div className="flex flex-col mt-1 mb-2">
             {INVENTORY_TABS.map(tab => {
               const isTabActive = location.pathname === '/inventory' && inventoryTab === tab.id;
               return (
                 <Link
                   key={tab.id}
                   to={`/inventory?tab=${tab.id}`}
                   className={`flex items-center gap-2 py-2.5 min-h-[40px] pl-12 pr-4 text-xs transition-colors ${
                     isTabActive ? 'text-primary ' : 'text-[var(--muted)] hover:text-gray-200'
                   }`}
                   onClick={() => setSidebarOpen(false)}
                 >
                   <span className="opacity-70 w-5 flex items-center justify-center">{tab.icon.includes('.png') ? <img src={tab.icon} alt={tab.label} className="w-5 h-5 object-contain" /> : tab.icon}</span>
                   <span>{tab.label}</span>
                 </Link>
               )
             })}
           </div>
         )}
       </div>
     );
   }

   return (
     <NavLink
       key={item.to}
       to={item.to}
       end={item.to === '/'}
       id={item.id}
       title={item.label}
       className={({ isActive }) =>
         `sidebar-nav-link ${isActive ? 'active' : ''}`
       }
       onClick={() => setSidebarOpen(false)}
     >
       <span className="nav-icon text-base w-5 text-center flex items-center justify-center">
         {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
       </span>
       <span>{item.label}</span>
     </NavLink>
   );
 };

 return (
 <div className={`bg-[url('/bg.webp')] bg-[#030712]/70 bg-blend-overlay bg-cover bg-fixed bg-right bg-no-repeat min-h-screen w-full ${isDesktopCollapsed ? 'desktop-collapsed' : ''} has-telemetry-shell`}>

  {/* Skip to Main Content Link */}
  <a
    href="#page-content"
    className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[99999] focus:px-4 focus:py-2 focus:bg-[var(--primary,#FAB632)] focus:text-black focus:font-bold focus:rounded-lg focus:shadow-xl focus:outline-none"
  >
    Skip to main content
  </a>

  {/* ── Top Bar (Full Width) ────────────────────────────────── */}
  <header className="topbar" id="app-topbar">
    {/* Primary Row */}
    <div className="flex items-center justify-between w-full h-14 md:h-16 px-3 sm:px-4 md:px-0">
      {/* Left: Menu (mobile) + Brand + Desktop resource trackers */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Mobile burger */}
        <button
          id="sidebar-toggle"
          type="button"
          className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-light)] transition-all flex-shrink-0 cursor-pointer text-base"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle sidebar"
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
        >
          ☰
        </button>

        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 sm:gap-3 pl-0 md:pl-5 transition-all w-auto lg:w-[240px] shrink-0 cursor-pointer hover:opacity-80">
          <img src="/logo.svg" alt="Site Logo" className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-md" />
          <div className="brand-text">
            <h1 className="text-base sm:text-lg leading-tight text-[var(--text)] font-cinzel">
              Traveler's
            </h1>
            <p className="text-base sm:text-lg leading-tight text-primary font-cinzel">
              Toolkit
            </p>
          </div>
        </Link>

        {/* Left stats: Resin & Realm Currency counters (Desktop only) */}
        {hasCookie && syncPayload && (
          <div className="hidden md:flex items-center gap-3 shrink-0 ml-2">
            <ResinTracker syncData={syncPayload.resin} variant="compact" />
            <RealmCurrencyTracker syncData={syncPayload.realm_currency} variant="compact" />
          </div>
        )}
      </div>

      {/* Center action: HoYoLAB Sync Button (Desktop: centered; Mobile: right-aligned before avatar) */}
      <div className="flex items-center justify-end md:justify-center md:flex-1 min-w-0 px-1 sm:px-2">
        {hoyolabConnected && (
          <button
            type="button"
            id="global-hoyolab-sync-btn"
            data-testid="global-hoyolab-sync-btn"
            onClick={() => setIsHoyolabSyncOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30 hover:bg-blue-500/20 hover:text-blue-300 hover:border-blue-400/50 transition-all shrink-0 cursor-pointer shadow-sm text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 min-h-[40px] sm:min-h-0"
            aria-label="Sync characters with HoYoLAB"
            title={
              lastHoyolabCharacterSyncAt
                ? `Sync characters with HoYoLAB • Last synced ${getTimeAgo(lastHoyolabCharacterSyncAt)}`
                : 'Sync characters with HoYoLAB'
            }
          >
            <span aria-hidden="true" className="text-base sm:text-sm shrink-0">🔄</span>
            <span className="hidden lg:inline whitespace-nowrap" data-testid="hoyolab-sync-desktop-label">Sync with HoYoLAB</span>
            <span className="hidden md:inline lg:hidden whitespace-nowrap" data-testid="hoyolab-sync-medium-label">HoYoLAB Sync</span>
          </button>
        )}
      </div>

      {/* Right controls: Armory, Roster, Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] shrink-0" title="My Armory">
          <img src="/Weapons.png" alt="My Armory" className="w-5 h-5 object-contain" />
          <span className="text-sm font-semibold whitespace-nowrap text-[var(--text)]">
            {trackedWeapons.length}
          </span>
        </div>
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] shrink-0" title="Roster">
          <img src="/Characters.png" alt="Roster" className="w-5 h-5 object-contain" />
          <span className="text-sm font-semibold whitespace-nowrap text-[var(--text)]">
            {rosterCount}
          </span>
        </div>

        {/* Avatar & Dropdown */}
        <div className="relative" ref={dropdownRef}>
        {!googleUser ? (
          <button
            type="button"
            id="user-avatar-logged-out"
            className="w-9 h-9 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm cursor-pointer transition-all hover:scale-105 flex-shrink-0 bg-gray-600 text-white border-0"
            title="Sign In with Google"
            aria-label="Sign in with Google"
            onClick={() => login()}
          >
            ?
          </button>
        ) : (
          <button
            type="button"
            id="user-avatar-logged-in"
            className="w-9 h-9 sm:w-9 sm:h-9 rounded-full cursor-pointer transition-all hover:scale-105 flex-shrink-0 border-2 border-[var(--border)] overflow-hidden p-0 bg-transparent"
            aria-label={`Google account menu for ${googleUser.name}`}
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            {googleUser.picture ? (
              <img src={googleUser.picture} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="font-semibold text-xs">{googleUser.name?.charAt(0) || 'U'}</span>
            )}
          </button>
        )}

        {dropdownOpen && googleUser && (
          <div className="absolute right-0 mt-2 w-48 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto bg-[var(--elevated)] border border-[var(--border)] rounded-md shadow-lg py-1 z-50">
            <div className="px-4 py-2 border-b border-[var(--border)]">
              <p className="text-sm font-semibold text-[var(--text)] truncate">{googleUser.name}</p>
              <p className="text-xs text-[var(--muted)] truncate">{googleUser.email}</p>
            </div>
            <button
              type="button"
              className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
              onClick={() => {
                disconnectGoogleSession();
                setDropdownOpen(false);
              }}
            >
              Sign Out / Disconnect
            </button>
          </div>
        )}
        </div>
      </div>
    </div>

        {/* Secondary Telemetry Strip (< 768px, always rendered on mobile to show local Armory & Roster counters; Resin & Realm shown when live data is available) */}
    <div
      id="mobile-telemetry-strip"
      data-testid="mobile-telemetry-strip"
      className={`md:hidden flex items-center ${hasCookie && syncPayload ? 'justify-between' : 'justify-center'} w-full h-9 px-2 sm:px-3 border-t border-[var(--border)] bg-[#00041e]/80 backdrop-blur-md gap-2 sm:gap-3`}
      aria-label="Mobile resource telemetry"
    >
      {hasCookie && syncPayload && (
        <div className="flex items-center gap-2 min-w-0" data-testid="mobile-telemetry-resources">
          <ResinTracker syncData={syncPayload.resin} variant="compact" />
          <RealmCurrencyTracker syncData={syncPayload.realm_currency} variant="compact" />
        </div>
      )}
      <div className="flex items-center gap-2.5 shrink-0" data-testid="mobile-telemetry-counts">
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] text-xs"
          title="My Armory"
          data-testid="mobile-armory-tracker"
        >
          <img src="/Weapons.png" alt="My Armory" className="w-4 h-4 object-contain" />
          <span className="font-semibold text-[var(--text)]">
            {trackedWeapons.length}
          </span>
        </div>
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] text-xs"
          title="Roster"
          data-testid="mobile-roster-tracker"
        >
          <img src="/Characters.png" alt="Roster" className="w-4 h-4 object-contain" />
          <span className="font-semibold text-[var(--text)]">
            {rosterCount}
          </span>
        </div>
      </div>
    </div>
  </header>

 {/* ── Sidebar ────────────────────────────────── */}
 <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} id="app-sidebar">
  {/* Navigation */}
  <nav className={`sidebar-main-nav flex-1 min-h-0 py-4 ${isDesktopCollapsed ? 'max-md:overflow-y-auto max-md:overflow-x-hidden md:overflow-visible' : 'overflow-y-auto overflow-x-hidden'}`} aria-label="Main navigation">
  <div className="nav-header px-5 mb-2 flex items-center justify-between">
    <p className="nav-section-title text-xs text-[var(--muted)] tracking-widest uppercase m-0">
      Navigation
    </p>
    <button
      className="nav-toggle-btn hidden md:flex w-8 h-8 rounded-md items-center justify-center text-xs text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors cursor-pointer flex-shrink-0"
      onClick={() => setIsDesktopCollapsed(!isDesktopCollapsed)}
      title={isDesktopCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
    >
      {isDesktopCollapsed ? '▶' : '◀'}
    </button>
  </div>
  {navSections.map((section, idx) => (
    <div
      key={section.id}
      id={`nav-section-${section.id}`}
      data-testid={`nav-section-${section.id}`}
      className="nav-section-group"
      role="group"
      aria-labelledby={`nav-group-title-${section.id}`}
    >
      {idx > 0 && (
        <div
          className="nav-group-divider my-2 border-t border-[var(--border)] opacity-60 mx-4"
          role="separator"
          aria-hidden="true"
        />
      )}
      <h2
        id={`nav-group-title-${section.id}`}
        data-testid={`nav-group-title-${section.id}`}
        className="nav-group-label px-5 mb-1.5 mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)] opacity-60 select-none"
      >
        {section.label}
      </h2>
      <div className="nav-group-items flex flex-col gap-0.5">
        {section.items.map(renderNavItem)}
      </div>
    </div>
  ))}
  </nav>

  {/* Sidebar Legal Links */}
  <nav
    className="sidebar-legal-nav shrink-0 px-3 py-2 border-t border-[var(--border)] bg-[#00041e]/60 text-xs"
    aria-label="Legal navigation"
  >
    <div className="flex flex-col gap-1">
      <NavLink
        to="/privacy"
        id="sidebar-privacy-link"
        title="Privacy Policy"
        aria-label="Privacy Policy"
        className={({ isActive }) =>
          `sidebar-legal-link flex items-center gap-2 px-3 py-2 min-h-[40px] rounded text-xs text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors focus-visible:ring-1 focus-visible:ring-primary ${
            isActive ? 'text-primary font-semibold' : ''
          }`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <span className="legal-link-icon text-sm shrink-0" aria-hidden="true">📜</span>
        <span className="legal-link-label">Privacy Policy</span>
      </NavLink>
      <NavLink
        to="/terms"
        id="sidebar-terms-link"
        title="Terms of Service"
        aria-label="Terms of Service"
        className={({ isActive }) =>
          `sidebar-legal-link flex items-center gap-2 px-3 py-2 min-h-[40px] rounded text-xs text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors focus-visible:ring-1 focus-visible:ring-primary ${
            isActive ? 'text-primary font-semibold' : ''
          }`
        }
        onClick={() => setSidebarOpen(false)}
      >
        <span className="legal-link-icon text-sm shrink-0" aria-hidden="true">⚖️</span>
        <span className="legal-link-label">Terms of Service</span>
      </NavLink>
    </div>
  </nav>

 {/* Dev Tools */}
 {!isAndroid && showDbBuilder && (
 <nav className="sidebar-dev-nav shrink-0 pt-2 pb-2 border-t border-b border-[var(--border)] bg-[#00041e]/90 relative z-10" aria-label="Dev navigation">
 <p className="nav-section-title px-5 mb-2 text-xs text-primary/60 tracking-widest uppercase">
 Dev Tools
 </p>
 {devItems.map((item) => (
 <NavLink
 key={item.to}
 to={item.to}
 id={item.id}
 title={item.label}
 className={({ isActive }) =>
 `sidebar-nav-link ${isActive ? 'active' : ''}`
 }
 onClick={() => setSidebarOpen(false)}
 >
 <span className="nav-icon text-base w-5 text-center flex items-center justify-center">
   {item.icon.includes('.png') ? <img src={item.icon} alt={item.label} className="w-5 h-5 object-contain" /> : item.icon}
 </span>
 <span>{item.label}</span>
 </NavLink>
 ))}
 </nav>
 )}
 </aside>

 {/* Mobile overlay */}
 {sidebarOpen && (
 <div
 className="fixed inset-0 bg-black/50 z-50 md:hidden"
 onClick={() => setSidebarOpen(false)}
 />
 )}

 {/* ── Main Content ───────────────────────────── */}
  <div className="main-content flex flex-col min-h-screen min-w-0">

  {/* Page Content */}
  <main className="flex-1 min-w-0 px-4 py-4 sm:px-6 md:px-8 md:py-8" id="page-content" tabIndex={-1}>
  <Outlet />
  </main>

  {/* Footer */}
  <footer className="mt-auto px-4 py-6 sm:px-6 md:px-8 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted)] bg-[#030712]/40">
    <div className="flex items-center gap-4">
      <Link to="/privacy" className="hover:text-[var(--text)] transition-colors">Privacy Policy</Link>
      <span>•</span>
      <Link to="/terms" className="hover:text-[var(--text)] transition-colors">Terms of Service</Link>
    </div>
    <p className="text-center sm:text-right">
      Traveler&apos;s Toolkit is an independent fan-made tool and is not affiliated with HoYoverse.
    </p>
  </footer>
  </div>

    <HoyolabSyncPreviewModal
      isOpen={!isAndroid && isHoyolabSyncOpen}
      onClose={() => setIsHoyolabSyncOpen(false)}
    />
    <NotificationContainer />
 </div>
 )
}
