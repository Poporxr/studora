import type { Metadata } from "next";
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
  return <OpsAccessForm />;
}
