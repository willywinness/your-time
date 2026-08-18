"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { StoreProvider, useStore } from "@/lib/store";
import { AppShell } from "./AppShell";

const AUTH_ROUTES = new Set(["/login", "/onboarding"]);

function Gate({ children }: { children: React.ReactNode }) {
  const { ready, user, unlocked } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user && pathname !== "/onboarding") router.replace("/onboarding");
    else if (user && !unlocked && pathname !== "/login") router.replace("/login");
    else if (user && unlocked && AUTH_ROUTES.has(pathname)) router.replace("/");
  }, [ready, user, unlocked, pathname, router]);

  if (!ready) {
    return <div className="min-h-dvh bg-canvas" />;
  }

  if (!user && pathname !== "/onboarding") return <div className="min-h-dvh bg-canvas" />;
  if (user && !unlocked && pathname !== "/login") return <div className="min-h-dvh bg-canvas" />;

  if (AUTH_ROUTES.has(pathname)) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <Gate>{children}</Gate>
    </StoreProvider>
  );
}
