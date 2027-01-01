import React from "react";
import { MotionConfig } from "framer-motion";
import DashboardShowcase from "../components/landing/DashboardShowcase";
import FAQSection from "../components/landing/FAQSection";
import FeaturesSection from "../components/landing/FeaturesSection";
import FeatureVisualsSection from "../components/landing/FeatureVisualsSection";
import FinalCTA from "../components/landing/FinalCTA";
import Footer from "../components/landing/Footer";
import HeroSection from "../components/landing/HeroSection";
import { GlobalCyberBackdrop } from "../components/landing/CyberBackground";
import Navbar from "../components/landing/Navbar";
import PythonProfilingSection from "../components/landing/PythonProfilingSection";
import TechnologySection from "../components/landing/TechnologySection";
import UseCasesSection from "../components/landing/UseCasesSection";
import WhyTachyonPulse from "../components/landing/WhyTachyonPulse";
import WorkflowSection from "../components/landing/WorkflowSection";

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip bg-[#080D18] text-[#E5ECF5]">
        <GlobalCyberBackdrop />
        <Navbar />
        <main className="relative z-10">
          <HeroSection />
          <DashboardShowcase />
          <FeatureVisualsSection />
          <FeaturesSection />
          <PythonProfilingSection />
          <WorkflowSection />
          <UseCasesSection />
          <TechnologySection />
          <WhyTachyonPulse />
          <FAQSection />
          <FinalCTA />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
