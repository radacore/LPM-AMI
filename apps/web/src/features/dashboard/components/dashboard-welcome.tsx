import { RoleAccess } from "@workspace/shared"

import { AuditorAsesorDashboard } from "@/features/dashboard/components/auditor-asesor-dashboard"
import { LpmUpmDashboard } from "@/features/dashboard/components/lpm-upm-dashboard"
import { RespondenDashboard } from "@/features/dashboard/components/responden-dashboard"
import { SuperAdminDashboard } from "@/features/dashboard/components/super-admin-dashboard"
import { UnitRoleDashboard } from "@/features/dashboard/components/unit-role-dashboard"
import { useDashboardSummaryQuery } from "@/features/si-imut/queries"
import { useSession } from "@/lib/auth-client"

export function DashboardWelcome() {
  const { data: session } = useSession()
  const summaryQuery = useDashboardSummaryQuery()
  const data = summaryQuery.data
  const userName = session?.user?.name ?? "Pengguna"

  if (summaryQuery.isPending || !data) {
    return (
      <div className="bg-card border-border rounded-[28px] border p-12 text-center text-sm text-muted-foreground">
        Memuat dashboard sesuai role Anda...
      </div>
    )
  }

  switch (data.role_access) {
    case RoleAccess.SUPER_ADMIN:
      return <SuperAdminDashboard data={data} userName={userName} />

    case RoleAccess.ADMIN_LPM:
      return <LpmUpmDashboard data={data} userName={userName} isUpm={false} />

    case RoleAccess.UPM:
      return <LpmUpmDashboard data={data} userName={userName} isUpm={true} />

    case RoleAccess.GKM:
    case RoleAccess.KAPRODI:
    case RoleAccess.PIMPINAN_PIC:
      return <UnitRoleDashboard data={data} userName={userName} />

    case RoleAccess.AUDITOR:
    case RoleAccess.OBSERVER:
    case RoleAccess.ASESOR:
      return <AuditorAsesorDashboard data={data} userName={userName} />

    case RoleAccess.RESPONDEN:
    default:
      return <RespondenDashboard data={data} userName={userName} />
  }
}
