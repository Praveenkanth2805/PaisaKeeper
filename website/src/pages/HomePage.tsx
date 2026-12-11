
import { motion } from "motion/react";
import HeroSection from "../components/sections/HeroSection";
import FeaturesSection from "../components/sections/FeaturesSection";
import PrivacySection from "../components/sections/PrivacySection";
import DownloadSection from "../components/sections/DownloadSection";
import AdSlot from "../components/sections/AdSlot";

export default function HomePage() {
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <HeroSection />
      <AdSlot />
      <FeaturesSection />
      <PrivacySection />
      <AdSlot />
      <DownloadSection />
    </motion.main>
  );
}
