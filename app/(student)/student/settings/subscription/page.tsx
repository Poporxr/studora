import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentBillingData, toMobileBillingPayload } from "@/lib/student-billing-data";
import { PlansClient } from "./plans-client";
export const dynamic = "force-dynamic";
export default async function StudentSubscriptionPage({ searchParams }: { searchParams: Promise<{ checkoutError?: string }> }) {
  const user = await requireStudentUser();
  const data = toMobileBillingPayload(await getStudentBillingData(user.id));
  return <PlansClient data={data} checkoutError={(await searchParams).checkoutError} />;
}
