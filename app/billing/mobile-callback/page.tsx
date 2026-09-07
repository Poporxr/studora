import { safeMobileBillingReturnUrl } from "@/lib/mobile-billing-return-url";
import { OpenBillingApp } from "./open-app";

function getFirstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function MobileBillingCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{
    reference?: string | string[];
    returnUrl?: string | string[];
    trxref?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const reference = getFirstParam(query.reference) || getFirstParam(query.trxref) || "";
  const returnUrl = safeMobileBillingReturnUrl(getFirstParam(query.returnUrl));
  const separator = returnUrl.includes("?") ? "&" : "?";
  const deepLink = `${returnUrl}${separator}reference=${encodeURIComponent(reference)}`;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-white px-5 py-12 text-[#0F1419]">

      <section className="w-full max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF4FF] text-2xl">
          S
        </div>
        <h1 className="mt-6 text-[28px] font-black leading-tight">
          Returning to Studora
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-7 text-[#536471]">
          We are sending you back to the app to confirm your payment.
        </p>

        <OpenBillingApp href={deepLink} />
      </section>
    </main>
  );
}
