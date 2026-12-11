
import { motion } from "motion/react";
import Container from "../ui/Container";
import SectionHeading from "../ui/SectionHeading";
import { features } from "../../data/features";

export default function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 bg-white py-24 sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="Everything in one place"
          title="A clearer picture of your money."
          description="Practical tools designed to make everyday personal finance easier to manage."
        />

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.number}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
                whileHover={{ y: -7 }}
                className="group rounded-3xl border border-slate-100 bg-white p-7 shadow-[0_8px_35px_rgba(23,33,59,0.04)] transition-shadow duration-300 hover:shadow-[0_20px_55px_rgba(23,33,59,0.09)]"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-2xl p-3.5 ${feature.color}`}>
                    <Icon size={23} />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-slate-300">{feature.number}</span>
                </div>
                <h3 className="mt-8 text-xl font-bold tracking-tight text-ink">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">{feature.description}</p>
                <div className="mt-7 h-1 w-10 rounded-full bg-brand/20 transition-all duration-500 group-hover:w-20 group-hover:bg-brand" />
              </motion.article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
