import HeroSection from "@/components/HeroSection";
import LandingTrustedBy from "@/components/LandingTrustedBy";
import LandingToolsShowcase from "@/components/LandingToolsShowcase";
import LandingValueProps from "@/components/LandingValueProps";
import LandingWhySection from "@/components/LandingWhySection";
import NavBar from "@/components/NavBar";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <HeroSection />
        <LandingTrustedBy />
        <LandingToolsShowcase />
        <LandingValueProps />
        <LandingWhySection />
      </main>
    </div>
  );
}
