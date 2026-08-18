import Link from "next/link";
import { cn } from "@/lib/cn";

export function Logo({
  href = "/",
  withName = false,
  className,
}: {
  href?: string;
  withName?: boolean;
  className?: string;
}) {
  const mark = (
    <span className={cn("inline-flex flex-col", className)}>
      <span className="text-[17px] leading-none font-medium tracking-[0.22em]">YT</span>
      {withName ? (
        <span className="mt-1.5 text-[11px] tracking-[0.04em] text-muted">your time</span>
      ) : null}
    </span>
  );
  if (!href) return mark;
  return (
    <Link href={href} className="inline-flex items-center">
      {mark}
    </Link>
  );
}

