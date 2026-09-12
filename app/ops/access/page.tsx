import type { Metadata } from "next";
import { Suspense } from "react";
import { OpsAccessForm } from "./_components/OpsAccessForm";

export const metadata: Metadata = {
  title: "Operations Access | Studora",
  description: "Internal administrative access portal.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function OpsAccessPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#090D16]" />}>
      <OpsAccessForm />
    </Suspense>
  );
}
