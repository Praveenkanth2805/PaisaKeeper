
import { motion } from "motion/react";
import { LockKeyhole, Smartphone, Cloud, ArrowUpRight } from "lucide-react";
import Container from "../ui/Container";
import Button from "../ui/Button";

const points = [
  { icon: Smartphone, title: "Your personal finance space", text: "Manage your everyday financial records through the PaisaKeeper app." },
  { icon: LockKeyhole, title: "Backup when you choose", text: "Use the available Google Drive backup feature to keep a backup of your app data." },
  { icon: Cloud, title: "Understand the details", text: "Read our privacy policy to learn how app features and connected services work." }
];

export default function PrivacySection() {
  return (
    <section className="overflow-hidden bg-[#F5F7FB] py-24 sm:py-32">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand">Designed with care</span>
            <h2 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
              Your money deserves a more organised space.
            </h2>
            <p className="mt-6 text-base leading-8 text-muted">
              PaisaKeeper brings your daily money management tools together, with clear features and accessible information about your data.
            </p>
            <div className="mt-9">
              <Button href="/privacy">Read privacy policy</Button>
            </div>
          </motion.div>

          <div className="space-y-4">
            {points.map((point, index) => {
              const Icon = point.icon;
              return (
                <motion.div
                  key={point.title}
                  initial={{ opacity: 0, x: 25 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.12 }}
                  className="flex gap-5 rounded-2xl border border-white bg-white p-6 shadow-sm"
                >
                  <div className="h-fit rounded-xl bg-brand-soft p-3 text-brand"><Icon size={21} /></div>
                  <div>
                    <h3 className="font-bold text-ink">{point.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted">{point.text}</p>
                  </div>
                  <ArrowUpRight className="ml-auto shrink-0 text-slate-300" size={18} />
                </motion.div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
