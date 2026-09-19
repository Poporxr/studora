"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { settingsButton } from "../_components/settings-screen";
export function CheckoutSubmitButton({ label, disabled = false }: { label: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending || disabled} aria-busy={pending} className={settingsButton}>{pending && <Loader2 size={18} className="animate-spin" />}{pending ? "Please wait..." : label}</button>;
}
