
import { motion } from "motion/react";
import { Download, ShieldCheck } from "lucide-react";
import Container from "../ui/Container";

const downloadUrl = "https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk";

export default function DownloadSection() {
  return (
    <section className="bg-white py-24 sm:py-28">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#101B35] via-[#172B55] to-[#2445B5] px-7 py-16 text-center text-white sm:px-14"
        >
          <div className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-blue-400/20 blur-[90px]" />
          <div className="absolute -bottom-32 -left-20 -z-10 h-80 w-80 rounded-full bg-emerald-400/10 blur-[90px]" />

          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
            <ShieldCheck size={14} /> START MANAGING YOUR MONEY
          </span>

          <h2 className="mx-auto mt-7 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Make your money easier to manage.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
            Get started with PaisaKeeper and bring your everyday money management into one place.
          </p>

          <a
            href={downloadUrl}
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-bold text-night shadow-xl transition hover:-translate-y-1 hover:bg-blue-50"
          >
            <Download size={18} /> Download for Android
          </a>

          <p className="mt-5 text-xs text-blue-200">PaisaKeeper v1.2.0 · Android APK</p>
        </motion.div>
      </Container>
    </section>
  );
}
