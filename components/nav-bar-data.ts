import { marketingConfig } from "@/lib/marketing-config";

export const navItems = [
  { name: "Home", href: "/", match: "home" },
  { name: "Tools", href: marketingConfig.toolsHref, match: "tools" },
  { name: "About", href: "/about", match: "about" },
  { name: "FAQs", href: "/faqs", match: "faqs" },
  { name: "Contact", href: "/contact", match: "contact" },
] as const;

export type NavItem = (typeof navItems)[number];
