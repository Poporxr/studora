import { ClerkProvider } from '@clerk/nextjs'
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Fira_Code, Geist, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import "./globals.css";
import "@cyntler/react-doc-viewer/dist/index.css";
import { cn } from "@/lib/utils";


const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-admin",
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Studora",
  description: "Student workspace for academic resources, Sage study support, campus updates, planning, and smarter academic progress.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      signInUrl="/login"
      signUpUrl="/signup"
      signInFallbackRedirectUrl="/student/onboarding"
      signUpFallbackRedirectUrl="/student/onboarding"
      afterSignOutUrl="/"
      taskUrls={{
        "choose-organization": "/student/onboarding",
        "reset-password": "/student/onboarding",
        "setup-mfa": "/student/onboarding",
      }}
    >
      <html
        lang="en"
        suppressHydrationWarning
        className={cn(
          "h-full",
          "antialiased",
          plusJakartaSans.variable,
          geist.variable,
          firaCode.variable,
          "font-student",
        )}
      >
        <body className="min-h-full flex flex-col">
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
          <Analytics />
          <SpeedInsights />
        </body>
      </html>
    </ClerkProvider>

  );
}
