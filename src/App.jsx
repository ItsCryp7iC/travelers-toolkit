import React, { useEffect, useRef, Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useParams, useSearchParams } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import ScrollManager from './components/ScrollManager'
import Dashboard from './pages/Dashboard'
import useStore from './store/useStore'
import { isAndroid } from './platform/android'
import AndroidNavigation from './platform/AndroidNavigation'

const Planner = lazy(() => import('./pages/Planner'))
const Inventory = lazy(() => import('./pages/Inventory'))
const Characters = lazy(() => import('./pages/Characters'))
const Weapons = lazy(() => import('./pages/Weapons'))
const Builds = lazy(() => import('./pages/Builds'))
const Achievements = lazy(() => import('./pages/Achievements'))
const ActivityHistory = lazy(() => import('./pages/ActivityHistory'))
const Settings = lazy(() => import('./pages/Settings'))
const DevBuilder = import.meta.env.MODE === 'android' ? null : lazy(() => import('./pages/DevBuilder'))
const Changelog = lazy(() => import('./pages/Changelog'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))

function LoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center w-full h-full min-h-[50vh]"
    >
      <span className="text-[var(--color-text-muted)] text-sm animate-pulse">Loading...</span>
    </div>
  )
}

const withSuspense = (Component) => (
  <Suspense fallback={<LoadingFallback />}>
    <Component />
  </Suspense>
)

function LegacyBuildsRedirect() {
  const { characterId } = useParams();
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role');
  const params = new URLSearchParams();
  if (characterId) params.set('character', characterId);
  if (role) params.set('role', role);
  return <Navigate to={`/builds?${params.toString()}`} replace />;
}

export default function App() {
  const showDbBuilder = useStore((s) => s.showDbBuilder)
  const checkHoyolabSession = useStore((s) => s.checkHoyolabSession)
  const handleSyncNotes = useStore((s) => s.handleSyncNotes)
  const checkGoogleSession = useStore((s) => s.checkGoogleSession)
  const isInitializing = useRef(true)

  useEffect(() => {
    if (!isAndroid && isInitializing.current) {
      isInitializing.current = false;
      checkHoyolabSession().then((isConnected) => {
        if (isConnected) {
          handleSyncNotes(true);
        }
      });
      checkGoogleSession();
    }
  }, [checkHoyolabSession, handleSyncNotes, checkGoogleSession]);

  return (
    <BrowserRouter>
      <AndroidNavigation>
      <ScrollManager />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route
            path="characters"
            element={withSuspense(Characters)}
          />
          <Route
            path="weapons"
            element={withSuspense(Weapons)}
          />
          <Route path="builds" element={withSuspense(Builds)} />
          <Route path="builds/:characterId" element={<LegacyBuildsRedirect />} />
          <Route path="planner"   element={withSuspense(Planner)} />
          <Route path="inventory" element={withSuspense(Inventory)} />
          <Route path="achievements" element={withSuspense(Achievements)} />
          <Route path="activity" element={withSuspense(ActivityHistory)} />
          <Route path="changelog" element={withSuspense(Changelog)} />
          <Route path="settings" element={withSuspense(Settings)} />
          <Route path="privacy" element={withSuspense(PrivacyPolicy)} />
          <Route path="terms" element={withSuspense(TermsOfService)} />
          <Route path="builder" element={!isAndroid && showDbBuilder ? withSuspense(DevBuilder) : <Navigate to="/" replace />} />
          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </AndroidNavigation>
    </BrowserRouter>
  )
}
