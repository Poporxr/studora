import type { ReactNode } from "react";

export default function PublicPageShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`public-light ${className}`.trim()}>{children}</div>;
}
