import type * as React from "react"
import { RoleAccess } from "@workspace/shared"
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router"

import { DashboardLayout } from "@/components/dashboard-layout"
import { NotFoundView } from "@/components/not-found-view"
import { AccreditationAuditsView } from "@/features/accreditation/components/audits-view"
import { CriteriaFormPage } from "@/features/accreditation/components/criteria-form-page"
import { InstrumentsView } from "@/features/accreditation/components/instruments-view"
import { AmiEvaluationPage } from "@/features/ami/components/ami-evaluation-page"
import { AmiView } from "@/features/ami/components/ami-view"
import { LoginView } from "@/features/auth/components/login-view"
import { DashboardWelcome } from "@/features/dashboard/components/dashboard-welcome"
import { HomePage } from "@/features/home/components/home-page"
import {
  DashboardProvider,
  useDashboard,
} from "@/features/dashboard/context/dashboard-context"
import { DocumentsView } from "@/features/documents/components/documents-view"
import { ProfileView } from "@/features/profile/components/profile-view"
import { RoleAccessView } from "@/features/roles/components/role-access-view"
import { SidebarMenusView } from "@/features/sidebar-menus/components/sidebar-menus-view"
import { useMySidebarMenusQuery } from "@/features/sidebar-menus/queries"
import { CyclesView } from "@/features/spmi/components/cycles-view"
import { SpmiItemFormPage } from "@/features/spmi/components/spmi-item-form-page"
import { StandardsView } from "@/features/spmi/components/standards-view"
import { SurveyFillPage } from "@/features/surveys/components/survey-fill-page"
import { SurveysView } from "@/features/surveys/components/surveys-view"
import { UsersView } from "@/features/users/components/users-view"
import { useSession } from "@/lib/auth-client"

function RootComponent() {
  return (
    <DashboardProvider>
      <Outlet />
    </DashboardProvider>
  )
}

function DashboardShell() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  )
}

function RouteAccessGuard({
  path,
  requiredRoles,
  children,
}: {
  path: string
  requiredRoles?: RoleAccess[]
  children: React.ReactNode
}) {
  const { data: session, isPending: isSessionPending } = useSession()
  const myMenusQuery = useMySidebarMenusQuery(Boolean(session?.user))

  if (isSessionPending || (session?.user && myMenusQuery.isPending)) {
    return null
  }

  const roleAccess = (session?.user as { roleAccess?: RoleAccess } | undefined)
    ?.roleAccess

  if (requiredRoles && (!roleAccess || !requiredRoles.includes(roleAccess))) {
    return <NotFoundView />
  }

  if (roleAccess === RoleAccess.SUPER_ADMIN) {
    return <>{children}</>
  }

  const hasAccess = (myMenusQuery.data ?? []).some(
    (menu) => menu.path === path && menu.is_active
  )

  if (!hasAccess) {
    return <NotFoundView />
  }

  return <>{children}</>
}

function UsersRouteContent() {
  const {
    rawUsers,
    roles,
    meta,
    isLoading,
    error,
    setQuery,
    addUser,
    updateUser,
    resetUserPassword,
    toggleStatus,
    deleteUser,
  } = useDashboard()

  return (
    <UsersView
      users={rawUsers}
      roles={roles}
      meta={meta}
      isLoading={isLoading}
      error={error}
      onQueryChange={setQuery}
      onAddUser={addUser}
      onUpdateUser={updateUser}
      onResetPassword={resetUserPassword}
      onToggleStatus={toggleStatus}
      onDeleteUser={deleteUser}
    />
  )
}

const rootRoute = createRootRoute({ component: RootComponent })

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginView,
})

const dashboardLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_dashboard",
  component: DashboardShell,
})

const dashboardRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/dashboard",
  component: DashboardWelcome,
})

const cyclesRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/spmi/cycles",
  component: () => (
    <RouteAccessGuard
      path="/spmi/cycles"
      requiredRoles={[RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM]}
    >
      <CyclesView />
    </RouteAccessGuard>
  ),
})

const standardsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/spmi/standards",
  component: () => (
    <RouteAccessGuard path="/spmi/standards">
      <StandardsView />
    </RouteAccessGuard>
  ),
})

const spmiItemNewRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/spmi/standards/$standardId/items/new",
  component: function SpmiItemNewRouteComponent() {
    const { standardId } = spmiItemNewRoute.useParams()
    return (
      <RouteAccessGuard path="/spmi/standards">
        <SpmiItemFormPage standardId={standardId} />
      </RouteAccessGuard>
    )
  },
})

const instrumentsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/accreditation/instruments",
  component: () => (
    <RouteAccessGuard path="/accreditation/instruments">
      <InstrumentsView />
    </RouteAccessGuard>
  ),
})

const criteriaNewRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/accreditation/instruments/$categoryId/new",
  component: function CriteriaNewRouteComponent() {
    const { categoryId } = criteriaNewRoute.useParams()
    return (
      <RouteAccessGuard path="/accreditation/instruments">
        <CriteriaFormPage categoryId={categoryId} />
      </RouteAccessGuard>
    )
  },
})

const documentsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/documents",
  component: () => (
    <RouteAccessGuard path="/documents">
      <DocumentsView />
    </RouteAccessGuard>
  ),
})

const amiRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/ami",
  component: () => (
    <RouteAccessGuard path="/ami">
      <AmiView />
    </RouteAccessGuard>
  ),
})

const amiEvaluationRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/ami/$scheduleId/$evaluationId",
  component: function AmiEvalRouteComponent() {
    const { scheduleId, evaluationId } = amiEvaluationRoute.useParams()
    return (
      <RouteAccessGuard path="/ami">
        <AmiEvaluationPage
          scheduleId={scheduleId}
          evaluationId={evaluationId}
        />
      </RouteAccessGuard>
    )
  },
})

const accredAuditsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/accreditation/audits",
  component: () => (
    <RouteAccessGuard path="/accreditation/audits">
      <AccreditationAuditsView />
    </RouteAccessGuard>
  ),
})

const surveysRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/surveys",
  component: () => (
    <RouteAccessGuard path="/surveys">
      <SurveysView />
    </RouteAccessGuard>
  ),
})

const surveyFillRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/surveys/$periodId/fill",
  component: function SurveyFillRouteComponent() {
    const { periodId } = surveyFillRoute.useParams()
    return (
      <RouteAccessGuard path="/surveys">
        <SurveyFillPage periodId={periodId} />
      </RouteAccessGuard>
    )
  },
})

const profileRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/profile",
  component: ProfileView,
})

const usersRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/users",
  component: () => (
    <RouteAccessGuard path="/users">
      <UsersRouteContent />
    </RouteAccessGuard>
  ),
})

const roleAccessRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/users/roles",
  component: () => (
    <RouteAccessGuard path="/users/roles">
      <RoleAccessView />
    </RouteAccessGuard>
  ),
})

const sidebarMenusRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: "/sidebar-menus",
  component: () => (
    <RouteAccessGuard
      path="/sidebar-menus"
      requiredRoles={[RoleAccess.SUPER_ADMIN]}
    >
      <SidebarMenusView />
    </RouteAccessGuard>
  ),
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  dashboardLayoutRoute.addChildren([
    dashboardRoute,
    cyclesRoute,
    standardsRoute,
    spmiItemNewRoute,
    instrumentsRoute,
    criteriaNewRoute,
    documentsRoute,
    amiRoute,
    amiEvaluationRoute,
    accredAuditsRoute,
    surveysRoute,
    surveyFillRoute,
    profileRoute,
    usersRoute,
    roleAccessRoute,
    sidebarMenusRoute,
  ]),
])

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFoundView,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
