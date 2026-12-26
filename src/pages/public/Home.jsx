import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import HeroSection from "../../components/landing/HeroSection.jsx";
import ProblemSection from "../../components/landing/ProblemSection.jsx";
import FeaturesGrid from "../../components/landing/FeaturesGrid.jsx";
import HowItWorksSection from "../../components/landing/HowItWorksSection.jsx";
import ProductShowcaseSection from "../../components/landing/ProductShowcaseSection.jsx";
import WhyPlacementPilotSection from "../../components/landing/WhyPlacementPilotSection.jsx";
import CtaSection from "../../components/landing/CtaSection.jsx";
import "./Home.css";

function scrollToId(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  target.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });
}

function Home() {
  usePageTitle(
    "Placement Preparation Platform",
    "One platform to manage company applications, identify skill gaps, follow personalized preparation roadmaps, and track your placement readiness."
  );

  const location = useLocation();
  const [activeShowcaseTab, setActiveShowcaseTab] = useState("dashboard");

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    if (!id) return;
    const rafId = window.requestAnimationFrame(() => scrollToId(id));
    return () => window.cancelAnimationFrame(rafId);
  }, [location.hash]);

  function handleExplorePlatform(event) {
    event.preventDefault();
    scrollToId("preparation-modules");
  }

  function handleSelectModule(moduleTab) {
    setActiveShowcaseTab(moduleTab);
    scrollToId("preparation-modules");
  }

  return (
    <>
      <HeroSection onExplorePlatform={handleExplorePlatform} />
      <ProblemSection />
      <FeaturesGrid onSelectModule={handleSelectModule} />
      <HowItWorksSection />
      <ProductShowcaseSection
        activeTab={activeShowcaseTab}
        onTabChange={setActiveShowcaseTab}
      />
      <WhyPlacementPilotSection />
      <CtaSection />
    </>
  );
}

export default Home;
