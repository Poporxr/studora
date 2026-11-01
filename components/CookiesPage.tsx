"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { Cookie, X } from "lucide-react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import LegalPage from "@/components/LegalPage";

const cookiePreferenceKey = "studora:cookie-preferences:v1";

const highlights = [
  "Cookies and similar technologies may be used to keep the site functioning and improve the product experience.",
  "Some cookies help with preferences, session continuity, security, and performance.",
  "Analytics-related technologies may help Studora understand traffic, feature usage, and product interest.",
  "Students can manage cookies through browser settings, though disabling them may affect some parts of the site.",
] as const;

const sections = [
  {
    title: "What Cookies Are",
    body: [
      "Cookies are small data files stored on a browser or device that help websites remember information across visits or sessions.",
      "Studora may also use similar technologies such as local storage, session identifiers, or analytics tools where they support product reliability, personalization, or measurement.",
    ],
  },
  {
    title: "How Studora Uses Cookies",
    body: [
      "Studora may use cookies to support essential functions like navigation, session continuity, preferences, security, and remembering product settings that improve usability.",
      "We may also use measurement or analytics tools to understand which pages are visited, which product areas receive the most interest, and how students move through the website or app.",
    ],
  },
  {
    title: "Types of Cookies We May Use",
    body: [
      "Essential cookies help the site function properly. Preference cookies help remember interface or session choices. Performance or analytics cookies help us understand usage patterns and improve the product over time.",
      "If Studora adds more advanced integrations, authentication providers, or embedded services, additional cookie types may be introduced and reflected on this page.",
    ],
  },
  {
    title: "Managing Cookies",
    body: [
      "Most browsers allow students to review, block, or delete cookies through browser settings. Students can choose how much cookie access they want to allow.",
      "Blocking some cookies may reduce functionality, affect site performance, or make certain flows less consistent across sessions or devices.",
    ],
  },
  {
    title: "Updates to This Page",
    body: [
      "Studora may update this cookie page as product features, analytics tools, or infrastructure partners change.",
      "When updates are made, the effective date on this page may be revised to reflect the latest version.",
    ],
  },
] as const;

export default function CookiesPage({ controls = false }: { controls?: boolean }) {
  const [open, setOpen] = useState(false);
  const [optionalAllowed, setOptionalAllowed] = useState(false);
  const [draftOptional, setDraftOptional] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const consentRef = useRef(false);
  const hasChoiceRef = useRef(false);

  useEffect(() => {
    if (!controls) return;
    function readChoice() {
      let saved: string | null = null;
      try { saved = window.localStorage.getItem(cookiePreferenceKey); } catch { /* Default to essential only. */ }
      hasChoiceRef.current = saved === "all" || saved === "essential";
      consentRef.current = saved === "all";
      setOptionalAllowed(consentRef.current);
      setDraftOptional(consentRef.current);
      return hasChoiceRef.current;
    }
    const hasChoice = readChoice();
    // Opening after hydration also lets the guest feed's observer see the dialog.
    setOpen(!hasChoice);
    const showSettings = () => { setDraftOptional(consentRef.current); setOpen(true); };
    const syncChoice = (event: StorageEvent) => { if (event.key === cookiePreferenceKey || event.key === null) readChoice(); };
    window.addEventListener("studora-cookie-settings", showSettings);
    window.addEventListener("storage", syncChoice);
    return () => {
      window.removeEventListener("studora-cookie-settings", showSettings);
      window.removeEventListener("storage", syncChoice);
    };
  }, [controls]);

  function saveChoice(allowOptional: boolean) {
    // Existing SDK callbacks also read this ref, so revoking consent stops events
    // even if their script was already loaded earlier in the visit.
    consentRef.current = allowOptional;
    hasChoiceRef.current = true;
    setOptionalAllowed(allowOptional);
    setDraftOptional(allowOptional);
    try {
      window.localStorage.setItem(cookiePreferenceKey, allowOptional ? "all" : "essential");
      setStorageUnavailable(false);
    } catch { setStorageUnavailable(true); }
    setOpen(false);
    window.dispatchEvent(new Event("studora-cookie-saved"));
  }

  if (controls) return <>
    {optionalAllowed ? <>
      <Analytics beforeSend={(event) => consentRef.current ? event : null} />
      <SpeedInsights beforeSend={(event) => consentRef.current ? event : null} />
    </> : null}
    <Dialog.Root open={open} onOpenChange={(isOpen) => { if (!isOpen) saveChoice(consentRef.current); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/35 backdrop-blur-[2px]" />
        <Dialog.Content data-cookie-dialog onCloseAutoFocus={(event) => event.preventDefault()} className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[111] max-h-[calc(100dvh-32px)] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 overflow-y-auto rounded-[32px] bg-white p-6 text-slate-950 shadow-2xl outline-none dark:bg-[#141414] dark:text-white">
          <div className="flex items-center justify-between"><Cookie className="h-7 w-7 text-[#1d9bf0]" /><Dialog.Close aria-label="Close cookie preferences" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"><X size={23} /></Dialog.Close></div>
          <Dialog.Title className="mt-3 text-xl font-bold tracking-tight">Your cookie choices</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Essential storage keeps Studora working. Optional analytics helps us understand usage and improve performance. You choose whether to allow it.</Dialog.Description>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-white/10">
            <div className="flex items-center justify-between py-3"><span className="text-sm font-semibold">Essential</span><span className="text-xs text-slate-500">Always on</span></div>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-3 text-sm font-semibold">Optional analytics
              <input type="checkbox" role="switch" checked={draftOptional} onChange={(event) => setDraftOptional(event.target.checked)} className="relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-[#1d9bf0] checked:before:translate-x-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d9bf0] dark:bg-white/20 dark:checked:bg-[#1d9bf0]" />
            </label>
          </div>
          {storageUnavailable ? <p role="status" className="mt-2 text-xs text-amber-600">Your browser could not save the last choice. It applies for this visit only.</p> : null}
          <Link href="/cookies" className="mt-2 inline-flex text-xs text-[#1d9bf0] underline" onClick={() => saveChoice(consentRef.current)}>Read our cookie policy</Link>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => saveChoice(false)} className="min-h-11 rounded-full bg-slate-100 px-3 text-xs font-bold dark:bg-white/10">Essential only</button>
            <button type="button" onClick={() => saveChoice(draftOptional)} className="min-h-11 rounded-full bg-[#1d9bf0] px-3 text-xs font-bold text-white">Save preferences</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;

  return (
    <>
    <button type="button" onClick={() => window.dispatchEvent(new Event("studora-cookie-settings"))} className="fixed bottom-5 right-4 z-50 rounded-full bg-[#1d9bf0] px-4 py-3 text-sm font-semibold text-white shadow-lg">Cookie preferences</button>
    <LegalPage
      eyebrow="Cookie Policy"
      title="How Studora uses cookies and similar technologies."
      description="This page explains the general role cookies may play across the Studora website and product, including essential functionality, preferences, analytics, and session continuity."
      updatedLabel="April 24, 2026"
      highlights={[...highlights]}
      sections={[...sections]}
    />
    </>
  );
}
