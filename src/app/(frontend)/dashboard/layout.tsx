import { getSessionCookie } from 'better-auth/cookies'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { AppSidebarSkeleton } from '@/features/agent-dashboard/ui/components/app-sidebar-skeleton'
import { DashboardContentSkeleton } from '@/features/agent-dashboard/ui/components/dashboard-content-skeleton'
import { DashboardSessionContent } from '@/features/agent-dashboard/ui/components/dashboard-session-content'
import { DashboardSessionMobileNav } from '@/features/agent-dashboard/ui/components/dashboard-session-mobile-nav'
import { DashboardSessionOverlays } from '@/features/agent-dashboard/ui/components/dashboard-session-overlays'
import { DashboardSessionSidebar } from '@/features/agent-dashboard/ui/components/dashboard-session-sidebar'
import { DashboardSignIn } from '@/features/agent-dashboard/ui/components/dashboard-sign-in'
import { SidebarSessionBoundary } from '@/features/agent-dashboard/ui/components/sidebar-session-boundary'
import { MeetingSplashMount } from '@/features/meeting-flow/ui/components/meeting-splash-mount'
import { readTablePreferences } from '@/shared/components/data-table/lib/read-table-preferences'
import { TablePreferencesProvider } from '@/shared/components/data-table/ui/table-preferences-provider'
import { GlobalDialogs } from '@/shared/components/dialogs/modals/global-dialogs'
import { SidebarInset, SidebarProvider } from '@/shared/components/ui/sidebar'
import { ROOTS } from '@/shared/config/roots'
import { OFFICE_TV_COOKIE } from '@/shared/domains/office-tv/constants/office-tv'
import { OfficeTvErrorBoundary } from '@/shared/domains/office-tv/ui/office-tv-error-boundary'
import { OfficeTvRuntime } from '@/shared/domains/office-tv/ui/office-tv-runtime'
import { PwaInstallPrompt } from '@/shared/domains/pwa/ui/pwa-install-prompt'
import { PwaLaunchReady } from '@/shared/domains/pwa/ui/pwa-launch-ready'
import { ServiceWorkerRegistrar } from '@/shared/domains/pwa/ui/service-worker-registrar'

// Nothing here waits on the database. Whether a session cookie is present (a
// header read) picks the sign-in screen or the signed-in shell; the session
// itself is read inside the three Suspense slots, which share one request memo.
// On a cold start the sidebar frame and skeletons stream while the database
// wakes, instead of the whole document waiting on it.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const hasSessionCookie = getSessionCookie(requestHeaders) !== null
  const tvMode = cookieStore.get(OFFICE_TV_COOKIE)?.value === '1'
  if (tvMode && !hasSessionCookie) {
    redirect(ROOTS.officeTv.root())
  }

  const sidebarCookie = cookieStore.get('sidebar_state')
  const defaultOpen = sidebarCookie ? sidebarCookie.value === 'true' : true

  return (
    <>
      {/* Above the sidebar and the template so it is the first paint of a meeting. */}
      {hasSessionCookie && !tvMode && <MeetingSplashMount />}
      {!tvMode && <GlobalDialogs />}
      {!tvMode && <PwaInstallPrompt />}
      {!tvMode && <PwaLaunchReady />}
      <ServiceWorkerRegistrar />
      {tvMode && <OfficeTvRuntime />}
      <TablePreferencesProvider initial={readTablePreferences(cookieStore.getAll())}>
        <SidebarProvider defaultOpen={defaultOpen} data-no-gutter-stable>
          {hasSessionCookie && !tvMode && (
            <SidebarSessionBoundary fallback={<AppSidebarSkeleton />}>
              <DashboardSessionSidebar />
            </SidebarSessionBoundary>
          )}
          <SidebarInset className="h-full min-w-0 overflow-hidden bg-background">
            <div className="flex flex-1 min-h-0 flex-col pt-[env(safe-area-inset-top)]" data-tv={tvMode ? '' : undefined}>
              {hasSessionCookie
                ? (
                    <Suspense fallback={<DashboardContentSkeleton />}>
                      {tvMode
                        ? (
                            <OfficeTvErrorBoundary>
                              <DashboardSessionContent tvMode>{children}</DashboardSessionContent>
                            </OfficeTvErrorBoundary>
                          )
                        : <DashboardSessionContent tvMode={false}>{children}</DashboardSessionContent>}
                    </Suspense>
                  )
                : <DashboardSignIn />}
            </div>
            {hasSessionCookie && !tvMode && (
              <Suspense>
                <DashboardSessionMobileNav />
              </Suspense>
            )}
            {hasSessionCookie && !tvMode && (
              <Suspense>
                <DashboardSessionOverlays />
              </Suspense>
            )}
          </SidebarInset>
        </SidebarProvider>
      </TablePreferencesProvider>
    </>
  )
}
