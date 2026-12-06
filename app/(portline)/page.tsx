/**
 * Portline — homepage.
 * The story of one orange box: open ocean → quay crane → terminal → road → you.
 * <main> sits above the footer (z-10) so the footer is revealed like a curtain.
 */
import Header from "@/components/portline/layout/Header";
import Footer from "@/components/portline/layout/Footer";
import HeroSection from "@/components/portline/sections/HeroSection";
import AboutSection from "@/components/portline/sections/AboutSection";
import ServicesSection from "@/components/portline/sections/ServicesSection";
import InfrastructureSection from "@/components/portline/sections/InfrastructureSection";
import TransportSection from "@/components/portline/sections/TransportSection";
import ContainerJourney from "@/components/container-journey/ContainerJourney";

export default function Home() {
  return (
    <>
      <a
        href="#about"
        className="fixed left-4 top-4 z-[60] -translate-y-24 rounded-full bg-ink px-5 py-3 type-nav text-white focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <Header />
      <main className="relative z-10 bg-paper">
        <HeroSection />
        <AboutSection />
        <ServicesSection />
        <InfrastructureSection />
        <ContainerJourney />
        <TransportSection />
      </main>
      <Footer />
    </>
  );
}
