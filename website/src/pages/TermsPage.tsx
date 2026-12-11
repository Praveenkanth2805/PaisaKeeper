
import { motion } from "motion/react";
import Container from "../components/ui/Container";

const sections = [
  ["1. Acceptance of terms", "By downloading, installing or using PaisaKeeper, you agree to these terms. If you do not agree, please stop using the application."],
  ["2. Application purpose", "PaisaKeeper is a personal finance management tool. It helps organise income, expenses, budgets, bill reminders and related records. It is not a bank, financial institution, accounting service or investment adviser."],
  ["3. Your responsibility", "You are responsible for the accuracy of the information you enter, maintaining access to your device and accounts, and keeping any backups you create secure."],
  ["4. No financial advice", "Information and summaries shown in the app are for personal tracking and informational purposes. They should not be treated as financial, tax, legal or investment advice."],
  ["5. Backups and third-party services", "Google Drive backup depends on Google services and your account access. Third-party services are subject to their own terms, policies and availability."],
  ["6. Availability and changes", "Features may change, be updated or become temporarily unavailable as the application evolves. We do not guarantee uninterrupted availability."],
  ["7. Limitation", "To the extent permitted by applicable law, the application is provided without a guarantee that it will meet every user's specific requirements. Keep independent copies of important information."],
  ["8. Updates to these terms", "These terms may be revised when app functionality or applicable requirements change. Continued use after an updated version is published constitutes acceptance of the revised terms, to the extent permitted by law."]
];

export default function TermsPage() {
  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <section className="bg-night pb-16 pt-36 text-white sm:pt-40">
        <Container>
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-blue-300">Legal information</span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-6xl">Terms & conditions</h1>
          <p className="mt-5 text-sm text-slate-300">Last updated: December 11, 2026</p>
        </Container>
      </section>

      <Container className="max-w-4xl py-16 sm:py-20">
        <p className="mb-10 text-base leading-8 text-muted">
          These terms describe the basic conditions for using PaisaKeeper. Please read them carefully before using the application.
        </p>
        <div className="space-y-10">
          {sections.map(([title, text]) => (
            <section key={title}>
              <h2 className="text-xl font-bold text-ink">{title}</h2>
              <p className="mt-3 text-sm leading-8 text-muted">{text}</p>
            </section>
          ))}
        </div>
      </Container>
    </motion.main>
  );
}
