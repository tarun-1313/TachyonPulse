import React from "react";
import DashboardShowcase from "../components/landing/DashboardShowcase";
import FAQSection from "../components/landing/FAQSection";
import FeaturesSection from "../components/landing/FeaturesSection";
import FinalCTA from "../components/landing/FinalCTA";
import Footer from "../components/landing/Footer";
import HeroSection from "../components/landing/HeroSection";
import Navbar from "../components/landing/Navbar";
import PythonProfilingSection from "../components/landing/PythonProfilingSection";
import TechnologySection from "../components/landing/TechnologySection";
import UseCasesSection from "../components/landing/UseCasesSection";
import WhyTachyonPulse from "../components/landing/WhyTachyonPulse";
import WorkflowSection from "../components/landing/WorkflowSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#060B14] text-slate-100">
      <Navbar />
      <main>
        <HeroSection />
        <DashboardShowcase />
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
  );
}
