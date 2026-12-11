
import { motion } from "motion/react";
import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import Container from "../ui/Container";
import Button from "../ui/Button";
import DashboardPreview from "./DashboardPreview";

const downloadUrl = "https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk";

export default function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-night pb-24 pt-36 text-white sm:pb-32 sm:pt-44">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_30%,rgba(49,87,213,0.28),transparent_45%),radial-gradient(ellipse_at_85%_70%,rgba(22,167,121,0.13),transparent_40%)]" />
      <div className="ambient-pulse absolute -right-40 top-10 -z-10 h-96 w-96 rounded-full bg-brand/20 blur-[120px]" />

      <Container>
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_1.05fr]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-blue-200">
              <Sparkles size={14} /> PERSONAL FINANCE, SIMPLIFIED
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              Take control of your money.
              <span className="mt-2 block bg-gradient-to-r from-blue-300 via-indigo-300 to-emerald-300 bg-clip-text text-transparent">
                One simple place.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Track expenses, manage budgets and stay on top of your bills with PaisaKeeper. Make every money decision with more clarity.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button href={downloadUrl} external>
                Download PaisaKeeper
              </Button>
              <Button href="/#features" variant="secondary">
                Explore features
              </Button>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-7 gap-y-4 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-400" /> Personal finance tools</span>
              <span className="flex items-center gap-2"><Zap size={16} className="text-blue-300" /> Simple to use</span>
            </div>
          </motion.div>

          <DashboardPreview />
        </div>
      </Container>

      <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </section>
  );
}
