
import { motion } from "motion/react";
import Container from "../components/ui/Container";

const sections = [
  {
    title: "1. Introduction",
    text: "PaisaKeeper is a personal finance application designed to help users manage income, expenses, budgets and bill reminders. This policy explains the general data-related features of the application and website."
  },
  {
    title: "2. Information in the application",
    text: "The information you enter into PaisaKeeper may include transaction details, account names, categories, budgets, savings information and bill reminders. These records are used to provide the app's features."
  },
  {
    title: "3. Local data and backups",
    text: "PaisaKeeper provides local data management and a Google Drive backup feature. When you choose to use Google Drive backup, the app interacts with Google services to perform the backup. The availability and handling of that service are subject to Google's applicable terms and privacy policies."
  },
  {
    title: "4. Data security",
    text: "The app includes safeguards for its backup functionality. No method of electronic storage or transmission can be guaranteed to be completely secure. You should keep your device and Google account secure."
  },
  {
    title: "5. Permissions and notifications",
    text: "Some features may require device permissions, such as notification permission. You can manage these permissions through your device settings."
  },
  {
    title: "6. Third-party services",
    text: "If you use Google Drive backup, Google services are involved. Your use of those services is also governed by Google's policies and terms."
  },
  {
    title: "7. Children's privacy",
    text: "PaisaKeeper is not designed to knowingly collect personal information from children. If you believe a child has provided personal information through a service, please contact us through the project support channel."
  },
  {
    title: "8. Changes to this policy",
    text: "This policy may be updated as the app and its features evolve. Updated versions will be published on this page with a revised date."
  },
  {
    title: "9. Contact",
    text: "For questions about this policy or the app, use the PaisaKeeper GitHub project support page."
  }
];

export default function PrivacyPage() {
  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <section className="bg-night pb-16 pt-36 text-white sm:pt-40">
        <Container>
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-blue-300">Legal information</span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-6xl">Privacy policy</h1>
          <p className="mt-5 text-sm text-slate-300">Last updated: December 11, 2026</p>
        </Container>
      </section>

      <Container className="max-w-4xl py-16 sm:py-20">
        <p className="mb-10 text-base leading-8 text-muted">
          We believe information about how an application works should be easy to understand. Please read this policy to learn about PaisaKeeper's data-related features.
        </p>
        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-bold text-ink">{section.title}</h2>
              <p className="mt-3 text-sm leading-8 text-muted">{section.text}</p>
            </section>
          ))}
        </div>
      </Container>
    </motion.main>
  );
}
