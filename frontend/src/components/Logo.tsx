import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * WorkForcePro brand logo (transparent PNG). On dark surfaces (`onDark`) it
 * sits on a clean white chip so the navy wordmark stays legible.
 */
export function Logo({
  height = 48,
  onDark = false,
  href,
  className,
}: {
  height?: number;
  onDark?: boolean;
  href?: string;
  className?: string;
}) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo.png"
      alt="WorkForcePro"
      style={{ height }}
      className="w-auto block select-none"
      draggable={false}
    />
  );

  const content = onDark ? (
    <span
      className="inline-flex items-center rounded-xl bg-white shadow-sm"
      style={{ paddingInline: height * 0.28, paddingBlock: height * 0.18 }}
    >
      {img}
    </span>
  ) : (
    img
  );

  if (href) {
    return (
      <Link href={href} className={cn("inline-flex items-center", className)} aria-label="WorkForcePro home">
        {content}
      </Link>
    );
  }
  return <span className={cn("inline-flex items-center", className)}>{content}</span>;
}
