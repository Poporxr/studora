import Link from "next/link";
import { Mail } from "lucide-react";

import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { marketingConfig } from "@/lib/marketing-config";

const baseProductLinks: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Features", href: "/#features" },
  { label: "Tools", href: "/tools" },
] as const;

const companyLinks: ReadonlyArray<{ label: string; href: string }> = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

const legalLinks: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Cookie Policy", href: "/cookies" },
] as const;

const socialLinks: ReadonlyArray<{
  label: string;
  href: string;
  icon: () => React.JSX.Element;
}> = [
  { label: "Instagram", href: "https://instagram.com", icon: InstagramIcon },
  { label: "Facebook", href: "https://facebook.com", icon: FacebookIcon },
  { label: "TikTok", href: "https://tiktok.com", icon: TikTokIcon },
  { label: "WhatsApp", href: "https://whatsapp.com", icon: WhatsAppIcon },
] as const;

export default function Footer() {
  const productLinks = marketingConfig.waitlistEnabled
    ? baseProductLinks
    : [...baseProductLinks, { label: "Pricing", href: "/pricing" }];

  return (
    <footer
      id="contact"
      className="border-t border-[var(--student-border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.82)_0%,rgba(248,250,252,0.96)_100%)]"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-10 border-b border-[var(--student-border)] pb-10 lg:grid-cols-[minmax(0,1.25fr)_repeat(3,minmax(0,0.75fr))] lg:gap-8">
          <div className="max-w-[28rem]">
            <Link href="/" aria-label="Studora home" className="inline-flex">
              <StudoraLogo
                compact
                className="h-10 w-auto text-[var(--student-text)]"
              />
            </Link>

            <p className="mt-4 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
              Studora helps students stay organized with smarter academic tools,
              course resources, study workflows, and focused learning experiences
              in one calm platform.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;

                return (
                  <Link
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--student-border)] bg-white/80 text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-white hover:text-[var(--student-text)]"
                  >
                    <Icon />
                  </Link>
                );
              })}

              <Link
                href="mailto:hello@studora.app"
                className="inline-flex items-center gap-2 rounded-[12px] border border-[var(--student-border)] bg-white/80 px-3.5 py-2.5 text-[13px] font-medium text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-white hover:text-[var(--student-text)]"
              >
                <Mail className="h-4 w-4" strokeWidth={2} />
                hello@studora.app
              </Link>
            </div>
          </div>

          <div>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Product
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {productLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[14px] text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Company
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {companyLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[14px] text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Legal
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {legalLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[14px] text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-5 text-[13px] text-[var(--student-text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 Studora. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/privacy"
              className="transition hover:text-[var(--student-text)]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="transition hover:text-[var(--student-text)]"
            >
              Terms
            </Link>
            <Link
              href="/cookies"
              className="transition hover:text-[var(--student-text)]"
            >
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.3" cy="6.9" r="1.2" fill="currentColor" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
      <path d="M13.2 20.5v-7.1h2.4l.36-2.77H13.2V8.9c0-.8.22-1.35 1.37-1.35H16V5.08c-.24-.03-1.05-.08-2-.08-1.98 0-3.34 1.2-3.34 3.45v2.02H8.4v2.77h2.26v7.1h2.54Z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
      <path d="M14.9 3c.2 1.7 1.2 3.32 2.8 4.25 1 .6 2.08.89 3.2.9v2.84a8.2 8.2 0 0 1-3.13-.62 8.87 8.87 0 0 1-1.63-.9v5.63c0 1.46-.47 2.82-1.28 3.92A5.82 5.82 0 0 1 10.16 21 5.89 5.89 0 0 1 6 19.33a5.83 5.83 0 0 1-1.7-4.13 5.87 5.87 0 0 1 5.86-5.86c.35 0 .68.03 1 .1v2.96a3.1 3.1 0 0 0-1-.17 2.95 2.95 0 0 0-2.1.87 2.95 2.95 0 0 0-.86 2.1c0 .82.33 1.57.86 2.1.54.53 1.28.86 2.1.86a2.98 2.98 0 0 0 2.98-2.97V3h2.76Z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
      <path d="M12.04 2.5a9.38 9.38 0 0 0-8.1 14.1L2.5 21.5l5.05-1.32a9.53 9.53 0 0 0 4.49 1.15h.01A9.42 9.42 0 0 0 21.5 11.9 9.4 9.4 0 0 0 12.04 2.5Zm0 17.14a7.9 7.9 0 0 1-4.03-1.1l-.29-.17-3 .78.8-2.92-.19-.3a7.8 7.8 0 0 1-1.2-4.09 7.92 7.92 0 1 1 7.91 7.8Zm4.34-5.9c-.24-.12-1.43-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.65-1.21-1.45-1.35-1.69-.14-.24-.01-.37.1-.49.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.77-.2-.49-.4-.42-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.33.98 2.5c.12.16 1.68 2.57 4.08 3.6.57.24 1.02.38 1.37.48.58.18 1.1.16 1.52.1.46-.07 1.43-.58 1.63-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
    </svg>
  );
}
