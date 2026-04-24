export const marketingConfig = {
  waitlistEnabled: process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true",
  waitlistHref: "/#waitlist",
  signupHref: "/signup",
  toolsHref: "/tools",
} as const;

export function getPrimaryCta() {
  if (marketingConfig.waitlistEnabled) {
    return {
      href: marketingConfig.waitlistHref,
      label: "Join waitlist",
    } as const;
  }

  return {
    href: marketingConfig.signupHref,
    label: "Get started free",
  } as const;
}
