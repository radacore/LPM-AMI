import { Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  Layers01Icon,
  Menu01Icon,
  Settings01Icon,
  Shield01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons"
import type { DashboardSummaryDto } from "@workspace/shared"

export function SuperAdminDashboard({
  data,
  userName,
}: {
  data: DashboardSummaryDto
  userName: string
}) {
  const sys = data.system_overview
  const usersByRole = sys?.users_by_role ?? []
  const maxRoleCount = Math.max(1, ...usersByRole.map((r) => r.count))

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            <span className="text-foreground">System Console, </span>
            <span className="text-muted-foreground font-normal">{userName}</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            Manajemen pengguna, hak akses 10 role (RBAC), menu sidebar dinamis, & kesehatan infrastruktur PostgreSQL
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/users"
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs"
          >
            + Kelola Pengguna
          </Link>
          <Link
            to="/sidebar-menus"
            className="bg-card border-border hover:border-primary inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold shadow-xs"
          >
            Kelola Menu Sidebar
          </Link>
        </div>
      </div>

      {/* Top 3-Column System Bento */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left (3 cols): System Health Card + Menu Count */}
        <div className="flex flex-col gap-5 lg:col-span-3">
          <div className="bg-card border-border rounded-[28px] border p-4 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
            <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#111815] via-[#173628] to-[#15804d] p-5 text-white shadow-md">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 uppercase">
                  PostgreSQL Online
                </span>
                <HugeiconsIcon icon={Settings01Icon} className="size-5 opacity-80" />
              </div>
              <p className="mt-5 text-[11px] text-emerald-100/80">
                Total Pengguna Aktif
              </p>
              <p className="font-heading mt-0.5 text-3xl font-bold">
                {data.kpis.total_users} Akun
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 text-[11px] text-emerald-100">
                <span>10 Role RBAC</span>
                <span>{data.kpis.total_units} Unit Kerja</span>
              </div>
            </div>
          </div>

          <div className="bg-card border-border flex items-center justify-between rounded-[24px] border p-5 shadow-xs">
            <div>
              <p className="text-muted-foreground text-xs">Menu Sidebar Dinamis</p>
              <p className="font-heading mt-1 text-2xl font-bold">
                {sys?.total_menus ?? 0} Item
              </p>
            </div>
            <Link
              to="/users/roles"
              className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-bold hover:underline"
            >
              RBAC →
            </Link>
          </div>
        </div>

        {/* Center (5 cols): Striped Bar Chart of Users by Role */}
        <div className="bg-card border-border flex flex-col justify-between rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">Distribusi Pengguna per Role</h2>
              <p className="text-muted-foreground text-[11px]">
                Sebaran akun aktif berdasarkan peran akses
              </p>
            </div>
            <Link
              to="/users"
              className="bg-muted hover:bg-secondary hover:text-primary flex size-8 items-center justify-center rounded-full"
            >
              <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
            </Link>
          </div>

          <div className="mt-8 flex h-52 items-end justify-between gap-2.5 px-1 pt-6">
            {usersByRole.slice(0, 6).map((r, idx) => {
              const pct = Math.max(18, Math.round((r.count / maxRoleCount) * 100))
              return (
                <div
                  key={r.role_id}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div className="flex w-full flex-1 flex-col items-center justify-end">
                    <span
                      className={`mb-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        idx === 0
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {r.count}
                    </span>
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full max-w-[40px] rounded-full ${
                        idx === 0 ? "bg-striped-emerald" : "bg-striped-sage"
                      }`}
                    />
                  </div>
                  <span className="text-muted-foreground line-clamp-1 text-center text-[10px] font-semibold">
                    {r.role_name.split(" ")[0]}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right (4 cols): Quick System Admin Controls */}
        <div className="bg-card border-border rounded-[28px] border p-5 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-4">
          <h2 className="text-sm font-bold">Panel Konfigurasi Sistem</h2>
          <p className="text-muted-foreground text-[11px]">
            Pintasan cepat pengaturan inti platform
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { label: "Daftar Pengguna", sub: `${data.kpis.total_users} akun`, to: "/users", icon: UserMultipleIcon },
              { label: "Role & Akses", sub: "10 role aktif", to: "/users/roles", icon: Shield01Icon },
              { label: "Menu Sidebar", sub: `${sys?.total_menus ?? 0} menu`, to: "/sidebar-menus", icon: Menu01Icon },
              { label: "Siklus & Versi", sub: "Master SPMI", to: "/spmi/cycles", icon: Layers01Icon },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="border-border hover:border-primary/40 bg-muted/30 flex flex-col justify-between rounded-2xl border p-3.5 transition-colors"
              >
                <div className="bg-secondary text-primary flex size-8 items-center justify-center rounded-full">
                  <HugeiconsIcon icon={item.icon} className="size-4" />
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold">{item.label}</p>
                  <p className="text-muted-foreground text-[11px]">{item.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Recent Users + Org Unit Summary */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Pengguna Terbaru Terdaftar</h2>
              <p className="text-muted-foreground text-xs">
                Akun lintas role dengan Nomor Identitas (NIM/NIDN) & unit kerja
              </p>
            </div>
            <Link to="/users" className="text-primary text-xs font-bold hover:underline">
              Semua Pengguna →
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground border-b border-border text-xs">
                <tr>
                  <th className="pb-3 font-medium">Nama & ID</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Unit Kerja</th>
                  <th className="pb-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {(sys?.recent_users ?? []).map((u) => (
                  <tr key={u.id}>
                    <td className="py-3">
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-muted-foreground font-mono text-xs">
                        {u.identity_number ?? "-"}
                      </p>
                    </td>
                    <td className="py-3">
                      <span className="bg-secondary text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        {u.role_name}
                      </span>
                    </td>
                    <td className="text-muted-foreground py-3 text-xs">
                      {u.unit_name ?? "-"}
                    </td>
                    <td className="py-3 text-right text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {u.status === 1 ? "• Aktif" : "• Nonaktif"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-card border-border rounded-[28px] border p-6 shadow-[0_2px_18px_rgba(15,23,20,0.04)] lg:col-span-4">
          <h2 className="text-base font-bold">Struktur Organisasi & Data</h2>
          <p className="text-muted-foreground text-xs">
            Ringkasan entitas yang tersimpan di database
          </p>
          <div className="mt-4 space-y-2">
            {(sys?.units_summary ?? []).map((u) => (
              <div
                key={u.type}
                className="bg-muted/40 flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs"
              >
                <span className="font-semibold">{u.type}</span>
                <span className="bg-card rounded-full px-2.5 py-0.5 font-bold">
                  {u.count} Unit
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 text-xs">
            <div className="bg-secondary/60 rounded-2xl p-3">
              <p className="text-muted-foreground text-[11px]">Standar SPMI</p>
              <p className="font-heading text-lg font-bold text-primary">
                {data.kpis.total_standards}
              </p>
            </div>
            <div className="bg-secondary/60 rounded-2xl p-3">
              <p className="text-muted-foreground text-[11px]">Dokumen PDF/Link</p>
              <p className="font-heading text-lg font-bold text-primary">
                {data.kpis.total_documents}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
