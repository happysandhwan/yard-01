/**
 * Portline — homepage.
 * The story of one container: open ocean → quay crane → terminal → the
 * five-chapter Container Journey (lift, load, road, dock, doors) → footer.
 * The journey ends inside the open container, which hands over to the footer.
 */
import Header from "@/components/portline/layout/Header";
import Footer from "@/components/portline/layout/Footer";
import HeroSection from "@/components/portline/sections/HeroSection";
import AboutSection from "@/components/portline/sections/AboutSection";
import ServicesSection from "@/components/portline/sections/ServicesSection";
import InfrastructureSection from "@/components/portline/sections/InfrastructureSection";
import ContainerJourney from "@/components/container-journey/ContainerJourney";

export default function Home() {
  return (
    <>
      {/* Brand loader: the two slashes draw, then lift away (CSS only, first paint) */}
      <div className="loader" aria-hidden="true">
        <span className="flex">
          <span className="loader__bar" />
          <span className="loader__bar" />
        </span>
      </div>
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
        {/* Road transport now lives inside the journey (chapter 03); keeps the services link working */}
        <span id="transport" aria-hidden="true" className="block h-0" />
        <ContainerJourney />
      </main>
      <Footer />
    </>
  );
}
