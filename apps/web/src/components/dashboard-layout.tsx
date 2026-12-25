import * as React from "react"
import { Link, useNavigate, useRouterState } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  Cancel01Icon,
  DashboardSquare01Icon,
  Logout01Icon,
  Menu01Icon,
  Moon02Icon,
  Notification01Icon,
  Search01Icon,
  Settings01Icon,
  Shield01Icon,
  Sun01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import { ROLE_ACCESS_LABELS } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { useTheme } from "@/components/theme-provider"
import { markNotificationRead } from "@/features/si-imut/api"
import {
  useDashboardSummaryQuery,
  useInvalidateSiImut,
} from "@/features/si-imut/queries"
import { resolveSidebarIcon } from "@/features/sidebar-menus/icon-map"
import { useMySidebarMenusQuery } from "@/features/sidebar-menus/queries"
import { getSession, signOut, useSession } from "@/lib/auth-client"
import { queryClient } from "@/lib/query-client"

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

interface SubNavItem {
  to: string
  label: string
}

interface NavItem {
  to?: string
  label: string
  icon: typeof DashboardSquare01Icon
  children?: SubNavItem[]
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [openDropdown, setOpenDropdown] = React.useState<string | null>(null)
  const [notifOpen, setNotifOpen] = React.useState(false)
  const [userMenuOpen, setUserMenuOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [logoutConfirmOpen, setLogoutConfirmOpen] = React.useState(false)
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)

  const navRef = React.useRef<HTMLDivElement>(null)
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { data: session, isPending } = useSession()
  const myMenusQuery = useMySidebarMenusQuery(Boolean(session?.user))
  const summaryQuery = useDashboardSummaryQuery()
  const invalidate = useInvalidateSiImut()

  const currentUser = session?.user as
    | { name: string; email: string; roleAccess?: number }
    | undefined

  React.useEffect(() => {
    if (isPending || session?.user) return
    let cancelled = false
    getSession()
      .then((res) => {
        if (!cancelled && !res.data?.user) navigate({ to: "/login" })
      })
      .catch(() => {
        if (!cancelled) navigate({ to: "/login" })
      })
    return () => {
      cancelled = true
    }
  }, [isPending, session, navigate])

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
        setNotifOpen(false)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)

  const navItems: NavItem[] = React.useMemo(() => {
    const dynamicMenus = myMenusQuery.data
    if (!dynamicMenus || dynamicMenus.length === 0) return []

    const byParent = new Map<number | null, typeof dynamicMenus>()
    for (const menu of dynamicMenus) {
      const key = menu.parent_id ?? null
      const list = byParent.get(key) ?? []
      list.push(menu)
      byParent.set(key, list)
    }

    const topLevel = (byParent.get(null) ?? [])
      .filter((m) => m.path !== "/profile")
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)

    return topLevel.map((parent) => {
      const children = (byParent.get(parent.id) ?? [])
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .filter((c) => Boolean(c.path))
        .map((c) => ({ to: c.path!, label: c.title }))

      if (children.length > 0) {
        return {
          label: parent.title,
          icon: resolveSidebarIcon(parent.icon),
          children,
        }
      }
      return {
        to: parent.path ?? "/dashboard",
        label: parent.title,
        icon: resolveSidebarIcon(parent.icon),
      }
    })
  }, [myMenusQuery.data])

  const flatLinks = React.useMemo(() => {
    const list: { label: string; to: string }[] = []
    for (const item of navItems) {
      if (item.children) {
        for (const c of item.children) {
          list.push({ label: `${item.label} — ${c.label}`, to: c.to })
        }
      } else if (item.to) {
        list.push({ label: item.label, to: item.to })
      }
    }
    list.push({ label: "Profil Akun", to: "/profile" })
    return list
  }, [navItems])

  const isPathActive = (to?: string) => {
    if (!to) return false
    if (to === "/") return pathname === "/"
    return pathname === to || pathname.startsWith(`${to}/`)
  }

  const isItemActive = (item: NavItem) => {
    if (item.children) {
      return item.children.some((c) => isPathActive(c.to))
    }
    return isPathActive(item.to)
  }

  const railPrimary = navItems.slice(0, 4)
  const railSecondary = navItems.slice(4)
  const notifications = summaryQuery.data?.recent_notifications ?? []
  const unreadCount = notifications.filter((n) => !n.is_read).length

  const displayName = currentUser?.name ?? "Memuat..."
  const displayRole = currentUser
    ? (ROLE_ACCESS_LABELS[currentUser.roleAccess ?? 10] ?? "Pengguna")
    : "..."
  const displayInitials = currentUser ? getInitials(currentUser.name) : ".."

  return (
    <div className="bg-background text-foreground min-h-svh w-full">
      <div className="mx-auto max-w-[1440px] px-3 py-3 sm:px-5 sm:py-4">
        {/* FLOATING PILL TOP NAVBAR (Quixotic Style) */}
        <header
          ref={navRef}
          className="bg-card border-border sticky top-3 z-40 flex h-16 items-center justify-between gap-3 rounded-full border px-3 shadow-[0_4px_24px_rgba(15,23,20,0.04)] sm:px-5"
        >
          {/* Left: Brand + Mobile Menu Button */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="bg-muted hover:bg-muted/80 flex size-9 items-center justify-center rounded-full lg:hidden"
              aria-label="Buka menu"
            >
              <HugeiconsIcon icon={Menu01Icon} className="size-4" />
            </button>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-full shadow-xs">
                <HugeiconsIcon icon={Shield01Icon} className="size-4.5" />
              </div>
              <div className="leading-tight">
                <span className="font-heading text-base font-bold tracking-tight">
                  Qalibra
                </span>
                <span className="text-muted-foreground ml-1.5 hidden rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground sm:inline-block">
                  SPMI
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Pill Nav Tabs (Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="bg-muted/85 hidden items-center gap-0.5 rounded-full p-1 lg:flex"
          >
            {navItems.map((item) => {
              const active = isItemActive(item)
              if (item.children) {
                const isOpen = openDropdown === item.label
                return (
                  <div key={item.label} className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown(isOpen ? null : item.label)
                      }
                      className={cn(
                        "flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                        active
                          ? "bg-card text-foreground font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{item.label}</span>
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        className={cn(
                          "size-3.5 transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen ? (
                      <div className="bg-popover border-border absolute top-full left-0 z-50 mt-2 min-w-48 rounded-2xl border p-1.5 shadow-lg">
                        {item.children.map((child) => (
                          <Link
                            key={child.to}
                            to={child.to}
                            onClick={() => setOpenDropdown(null)}
                            className={cn(
                              "flex items-center rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                              isPathActive(child.to)
                                ? "bg-secondary text-secondary-foreground font-semibold"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              }

              return (
                <Link
                  key={item.to}
                  to={item.to!}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Right: Circular Search, Bell, Avatar */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari menu"
              className="bg-muted/80 hover:bg-muted text-foreground flex size-9 items-center justify-center rounded-full transition-colors"
            >
              <HugeiconsIcon icon={Search01Icon} className="size-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p)
                  setUserMenuOpen(false)
                }}
                aria-label="Notifikasi"
                className="bg-muted/80 hover:bg-muted text-foreground relative flex size-9 items-center justify-center rounded-full transition-colors"
              >
                <HugeiconsIcon icon={Notification01Icon} className="size-4" />
                {unreadCount > 0 ? (
                  <span className="bg-primary border-card absolute top-1.5 right-1.5 size-2 rounded-full border" />
                ) : null}
              </button>

              {notifOpen ? (
                <div className="bg-popover border-border absolute right-0 z-50 mt-2 w-80 rounded-2xl border p-3 shadow-xl">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <p className="text-xs font-semibold">
                      Notifikasi ({unreadCount} baru)
                    </p>
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-muted-foreground py-4 text-center text-xs">
                        Belum ada notifikasi.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "rounded-xl p-2.5 text-xs",
                            n.is_read ? "bg-muted/30" : "bg-secondary/60"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{n.title}</p>
                            {!n.is_read ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await markNotificationRead(n.id)
                                  invalidate(["si-imut", "dashboard"])
                                }}
                                className="text-primary shrink-0 text-[10px] font-bold hover:underline"
                              >
                                Dibaca
                              </button>
                            ) : null}
                          </div>
                          <p className="text-muted-foreground mt-0.5 text-[11px]">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* User Avatar Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((p) => !p)
                  setNotifOpen(false)
                }}
                className="hover:bg-muted flex items-center gap-2 rounded-full p-1 pr-2.5 transition-colors"
              >
                <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-full text-xs font-bold">
                  {displayInitials}
                </div>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  className="text-muted-foreground hidden size-3.5 sm:block"
                />
              </button>

              {userMenuOpen ? (
                <div className="bg-popover border-border absolute right-0 z-50 mt-2 w-60 rounded-2xl border p-2 shadow-xl">
                  <div className="border-b border-border px-2.5 py-2">
                    <p className="truncate text-xs font-bold">{displayName}</p>
                    <p className="text-muted-foreground truncate text-[11px]">
                      {displayRole}
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        navigate({ to: "/profile" })
                      }}
                      className="hover:bg-muted flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium"
                    >
                      <HugeiconsIcon icon={UserIcon} className="size-4" />
                      Profil Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme(isDark ? "light" : "dark")}
                      className="hover:bg-muted flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium"
                    >
                      <span className="flex items-center gap-2.5">
                        <HugeiconsIcon
                          icon={isDark ? Sun01Icon : Moon02Icon}
                          className="size-4"
                        />
                        {isDark ? "Mode Terang" : "Mode Gelap"}
                      </span>
                    </button>
                    <div className="bg-border my-1 h-px" />
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        setLogoutConfirmOpen(true)
                      }}
                      className="text-destructive hover:bg-destructive/10 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                    >
                      <HugeiconsIcon icon={Logout01Icon} className="size-4" />
                      Keluar
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* BODY: FLOATING LEFT ICON RAIL + MAIN CONTENT */}
        <div className="mt-5 flex items-start gap-5">
          {/* Desktop Floating Vertical Icon Rail */}
          <aside className="sticky top-24 hidden shrink-0 flex-col items-center gap-4 lg:flex">
            {/* Capsule 1 */}
            <div className="bg-card border-border flex flex-col items-center gap-2 rounded-full border p-2 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
              {railPrimary.map((item) => {
                const active = isItemActive(item)
                const target = item.to ?? item.children?.[0]?.to ?? "/"
                return (
                  <Link
                    key={item.label}
                    to={target}
                    title={item.label}
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full transition-all",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <HugeiconsIcon icon={item.icon} className="size-4.5" />
                  </Link>
                )
              })}
            </div>

            {/* Capsule 2 */}
            {railSecondary.length > 0 ? (
              <div className="bg-card border-border flex flex-col items-center gap-2 rounded-full border p-2 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
                {railSecondary.map((item) => {
                  const active = isItemActive(item)
                  const target = item.to ?? item.children?.[0]?.to ?? "/"
                  return (
                    <Link
                      key={item.label}
                      to={target}
                      title={item.label}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full transition-all",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <HugeiconsIcon icon={item.icon} className="size-4.5" />
                    </Link>
                  )
                })}
              </div>
            ) : null}

            {/* Capsule 3 (Settings / Profile & Logout) */}
            <div className="bg-card border-border mt-4 flex flex-col items-center gap-2 rounded-full border p-2 shadow-[0_2px_18px_rgba(15,23,20,0.04)]">
              <Link
                to="/profile"
                title="Profil & Pengaturan"
                className={cn(
                  "flex size-10 items-center justify-center rounded-full transition-all",
                  isPathActive("/profile")
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <HugeiconsIcon icon={Settings01Icon} className="size-4.5" />
              </Link>
              <button
                type="button"
                title="Keluar"
                onClick={() => setLogoutConfirmOpen(true)}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive flex size-10 items-center justify-center rounded-full transition-colors"
              >
                <HugeiconsIcon icon={Logout01Icon} className="size-4.5" />
              </button>
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="min-w-0 flex-1 pb-10">{children}</main>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="bg-card relative z-10 flex h-full w-72 flex-col p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <span className="font-heading text-base font-bold">Qalibra</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="bg-muted flex size-8 items-center justify-center rounded-full"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
              </button>
            </div>
            <div className="mt-4 flex-1 space-y-1.5 overflow-y-auto">
              {flatLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "block rounded-xl px-3.5 py-2.5 text-sm font-medium",
                    isPathActive(link.to)
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Quick Search / Jump Modal (Centered) */}
      {searchOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-card border-border w-full max-w-md rounded-3xl border p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari halaman atau modul (mis. AMI, Dokumen, Survei)..."
              className="border-input bg-muted/50 h-11 w-full rounded-2xl border px-4 text-sm outline-none"
            />
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {flatLinks
                .filter((l) =>
                  l.label.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((l) => (
                  <button
                    key={l.to}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false)
                      setSearchQuery("")
                      navigate({ to: l.to })
                    }}
                    className="hover:bg-secondary/70 flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium"
                  >
                    <span>{l.label}</span>
                    <span className="text-muted-foreground text-xs">{l.to}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Centered Logout Confirmation Modal */}
      {logoutConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="bg-card border-border w-full max-w-sm rounded-3xl border p-6 shadow-2xl">
            <h3 className="text-base font-bold">Konfirmasi Keluar</h3>
            <p className="text-muted-foreground mt-1.5 text-sm">
              Apakah Anda yakin ingin mengakhiri sesi Qalibra Anda?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                isDisabled={isLoggingOut}
                onPress={() => setLogoutConfirmOpen(false)}
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                className="rounded-full"
                isDisabled={isLoggingOut}
                onPress={async () => {
                  setIsLoggingOut(true)
                  try {
                    await signOut()
                    queryClient.clear()
                    setLogoutConfirmOpen(false)
                    navigate({ to: "/login" })
                  } finally {
                    setIsLoggingOut(false)
                  }
                }}
              >
                {isLoggingOut ? "Keluar..." : "Ya, Keluar"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
