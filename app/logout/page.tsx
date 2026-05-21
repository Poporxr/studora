import type { Metadata } from "next";
import { LogoutClient } from "./logout-client";

export const metadata: Metadata = {
  title: "Signing out | Studora",
};

export default async function LogoutPage({
  searchParams,
}: {
  searchParams?: Promise<{ reason?: string | string[] }>;
}) {
  const query = await searchParams;
  const reason = Array.isArray(query?.reason) ? query.reason[0] : query?.reason;

  return <LogoutClient reason={reason} />;
}
