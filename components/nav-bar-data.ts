import { marketingConfig } from "@/lib/marketing-config";

export const navItems = [
  { name: "Home", href: "/", match: "home" },
  { name: "About", href: "/about", match: "about" },
  { name: "Tools", href: marketingConfig.toolsHref, match: "tools" },
  { name: "FAQ", href: "/faqs", match: "faqs" },
  { name: "Contact", href: "/contact", match: "contact" },
] as const;

export type NavItem = (typeof navItems)[number];
