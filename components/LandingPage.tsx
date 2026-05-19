import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import LandingFaqs from "@/components/LandingFaqs";
import LandingFinalCta from "@/components/LandingFinalCta";
import LandingHowItHelps from "@/components/LandingHowItHelps";
import LandingHowItWorks from "@/components/LandingHowItWorks";
import LandingResourceNetwork from "@/components/LandingResourceNetwork";
import LandingStudentFeedback from "@/components/LandingStudentFeedback";
import LandingTrustedBy from "@/components/LandingTrustedBy";
import LandingToolsShowcase from "@/components/LandingToolsShowcase";
import LandingWaitlistSection from "@/components/LandingWaitlistSection";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { marketingConfig } from "@/lib/marketing-config";

export default function LandingPage() {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-6 sm:space-y-12 sm:px-6 sm:pt-8 lg:space-y-14 lg:px-8 lg:pt-10">
        <HeroSection />
        <LandingTrustedBy />
        <LandingResourceNetwork />
        <LandingHowItHelps />
        <LandingHowItWorks />
        <LandingToolsShowcase />
        <LandingStudentFeedback />
        {marketingConfig.waitlistEnabled ? <LandingWaitlistSection /> : null}
        <LandingFaqs />
        <LandingFinalCta />
      </main>

      <Footer />
    </PublicPageShell>
  );
}
