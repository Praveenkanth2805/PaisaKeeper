
import { motion } from "motion/react";
import { Github, Bug, MessageCircle, ExternalLink } from "lucide-react";
import Container from "../components/ui/Container";

const supportUrl = "https://github.com/Praveenkanth2805/PaisaKeeper/issues";

export default function SupportPage() {
  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <section className="bg-night pb-16 pt-36 text-white sm:pt-40">
        <Container>
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-blue-300">We're here to help</span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-6xl">PaisaKeeper support</h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
            Need help with the app or found something that isn't working as expected? Reach the project support channel.
          </p>
        </Container>
      </section>

      <Container className="py-16 sm:py-24">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { icon: MessageCircle, title: "Ask a question", text: "Share your question about using PaisaKeeper." },
            { icon: Bug, title: "Report a bug", text: "Describe the issue and include steps to reproduce it." },
            { icon: Github, title: "Project support", text: "Open the official repository's issue tracker." }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-3xl border border-slate-100 p-7 shadow-sm">
                <div className="inline-flex rounded-2xl bg-brand-soft p-3 text-brand"><Icon size={22} /></div>
                <h2 className="mt-6 text-xl font-bold text-ink">{item.title}</h2>
                <p className="mt-3 text-sm leading-7 text-muted">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-3xl bg-[#F5F7FB] p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-ink">Visit the GitHub support page</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">
            Use the official PaisaKeeper repository to report problems, ask questions or share feedback.
          </p>
          <a href={supportUrl} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 text-sm font-semibold text-white transition hover:bg-brand-dark">
            Open support <ExternalLink size={16} />
          </a>
        </div>
      </Container>
    </motion.main>
  );
}
