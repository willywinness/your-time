"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

export default function MorePage() {
  const { user } = useStore();
  const items = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/history", label: "History" },
    { href: "/statistics", label: "Statistics" },
    ...(user?.isOwner ? [{ href: "/admin", label: "Admin" }] : []),
    { href: "/settings", label: "Profile" },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8">
      <h1 className="text-3xl font-medium tracking-tight">More</h1>
      <div className="mt-8 flex flex-col">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="border-b border-line py-5 text-lg"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
