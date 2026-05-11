import type { ReactNode } from "react";

type StudentToolsLayoutProps = {
  children: ReactNode;
};

export default function StudentToolsLayout({ children }: StudentToolsLayoutProps) {
  return <div className="student-tools-theme">{children}</div>;
}
