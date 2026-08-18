"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Folder, MoreHorizontal, Timer } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useNow, useStore } from "@/lib/store";
import { cn } from "@/lib/cn";
import { formatTimer, sessionMs } from "@/lib/format";

const desktop = [
  { href: "/", label: "Timer", icon: Timer },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/history", label: "History", icon: MoreHorizontal },
  { href: "/statistics", label: "Statistics", icon: BarChart3 },
];

const mobile = [
  { href: "/", label: "Timer", icon: Timer },
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/statistics", label: "Stats", icon: BarChart3 },
  { href: "/more", label: "More", icon: MoreHorizontal },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeSession, projects, user } = useStore();
  const now = useNow(!!activeSession);
  const running = activeSession
    ? projects.find((p) => p.id === activeSession.projectId)
    : null;
  const desktopNav = user?.isOwner
    ? [...desktop, { href: "/admin", label: "Admin", icon: MoreHorizontal }]
    : desktop;

  return (
    <div className="flex min-h-dvh bg-canvas">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line px-5 py-8 md:flex">
        <Logo withName />
        <nav className="mt-12 flex flex-1 flex-col gap-1">
          {desktopNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-xl px-3 py-2.5 text-[15px] transition",
                isActive(pathname, item.href) ? "bg-card text-ink" : "text-muted hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {activeSession && running ? (
          <Link href="/" className="mb-6 flex items-center gap-2 text-sm text-live">
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            {running.name} · {formatTimer(sessionMs(activeSession, now))}
          </Link>
        ) : null}
        <Link href="/settings" className="text-[15px] text-muted hover:text-ink">
          {user?.name ?? "Profile"}
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {activeSession && running ? (
          <Link
            href="/"
            className="flex items-center justify-center gap-2 border-b border-line px-4 py-2 text-sm text-live md:hidden"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            {running.name} · {formatTimer(sessionMs(activeSession, now))}
          </Link>
        ) : null}
        <main className="flex-1 pb-24 md:pb-0">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {mobile.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-3 text-[11px]",
                  active ? "text-ink" : "text-muted",
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={1.6} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
