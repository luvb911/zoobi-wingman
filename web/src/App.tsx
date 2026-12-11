import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './lib/useAuth'
import { isConfigured } from './lib/supabase'
import { ToastProvider } from './components/Toast'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AdminSurface } from './components/AdminSurface'
import { ADMIN_HOST, IS_ADMIN_HOST, IS_LOCAL_HOST, adminPanelUrl } from './lib/hosts'
import { useTitle } from './lib/useTitle'
import { ConfigBanner } from './components/ConfigBanner'
import { AppShell } from './components/AppShell'
import { Spinner } from './components/ui/Spinner'

import { Landing } from './pages/public/Landing'
import { Features } from './pages/public/Features'
import { HowItWorks } from './pages/public/HowItWorks'
import { Pricing } from './pages/public/Pricing'
import { Faq } from './pages/public/Faq'
import { Privacy } from './pages/public/Privacy'
import { Terms } from './pages/public/Terms'
import { Contact } from './pages/public/Contact'
import { AuthPage } from './pages/public/AuthPage'
import { Onboarding } from './pages/app/Onboarding'
import { Home } from './pages/app/Home'
import { ScreenshotTool } from './pages/app/ScreenshotTool'
import { ManualTool } from './pages/app/ManualTool'
import { PickupTool } from './pages/app/PickupTool'
import { Upgrade } from './pages/app/Upgrade'
import { UpgradeReturn } from './pages/app/UpgradeReturn'
import { Profile } from './pages/app/Profile'
import { Settings } from './pages/app/Settings'
import { Admin } from './pages/app/Admin'
import { NotFound } from './pages/NotFound'
import { Setup } from './pages/Setup'

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center gap-2 bg-ink text-sm text-mist">
      <Spinner /> Loading ZOOBI…
    </div>
  )
}

/**
 * The panel has its own host. On the public site we send people there, unless
 * we are on localhost (where the panel renders in place for development).
 */
function PanelRedirect() {
  if (IS_LOCAL_HOST) return <Admin />

  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-4">
      <div className="max-w-md text-center">
        <p className="text-sm text-white">The admin panel is on its own address.</p>
        <p className="mt-1 text-xs text-mist">
          Public site: zoobi-wingman.vercel.app · Admin: {ADMIN_HOST}
        </p>
        <a
          href={adminPanelUrl()}
          onClick={(event) => {
            event.preventDefault()
            window.location.replace(adminPanelUrl())
          }}
          className="mt-4 inline-flex h-11 items-center rounded-full bg-punch px-5 text-sm font-medium text-white"
        >
          Open {ADMIN_HOST}
        </a>
      </div>
    </div>
  )
}

function Protected({ children, allowOnboarding = false }: { children: React.ReactNode; allowOnboarding?: boolean }) {
  const { session, profile, loading } = useApp()
  const location = useLocation()

  // Without a backend the app renders in clearly-labelled preview mode.
  if (!isConfigured) return <>{children}</>
  if (loading) return <Splash />
  // Remember where they were headed, so /admin lands on /admin after signing in.
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // The admin panel must never be blocked by onboarding.
  if (!allowOnboarding && profile && !profile.onboarding_completed && !location.pathname.startsWith('/app/admin')) {
    return <Navigate to="/onboarding" replace />
  }
  return <>{children}</>
}

function OnboardingGate() {
  const { session, profile, loading } = useApp()
  if (!isConfigured) return <Onboarding />
  if (loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  if (profile?.onboarding_completed) return <Navigate to="/app" replace />
  return <Onboarding />
}

// Derived from the Vite base so the same build works at /zoobi-wingman/ or at a domain root.
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function TitleManager() {
  useTitle()
  return null
}

export default function App() {
  return (
    <ErrorBoundary>
    <AppProvider>
      <ToastProvider>
        <BrowserRouter basename={BASENAME}>
          <TitleManager />
          {IS_ADMIN_HOST ? null : <ConfigBanner />}
          {IS_ADMIN_HOST ? (
            <Routes>
              <Route
                path="*"
                element={
                  <Protected allowOnboarding>
                    <AdminSurface />
                  </Protected>
                }
              />
            </Routes>
          ) : (
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/features" element={<Features />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/setup" element={<Setup />} />
            {/* The panel lives on its own host; the public site only points at it. */}
            <Route path="/admin" element={<PanelRedirect />} />
            <Route path="/admin/*" element={<PanelRedirect />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/onboarding" element={<OnboardingGate />} />

            <Route
              path="/app"
              element={
                <Protected>
                  <AppShell />
                </Protected>
              }
            >
              <Route index element={<Home />} />
              <Route path="screenshot" element={<ScreenshotTool />} />
              <Route path="manual" element={<ManualTool />} />
              <Route path="pickup" element={<PickupTool />} />
              <Route path="upgrade" element={<Upgrade />} />
              <Route path="upgrade/return" element={<UpgradeReturn />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
              <Route path="admin" element={<PanelRedirect />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          )}
        </BrowserRouter>
      </ToastProvider>
    </AppProvider>
    </ErrorBoundary>
  )
}
