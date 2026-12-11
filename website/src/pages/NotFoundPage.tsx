
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import Container from "../components/ui/Container";

export default function NotFoundPage() {
  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Container className="flex min-h-[75vh] flex-col items-center justify-center py-32 text-center">
        <p className="text-sm font-bold tracking-[0.25em] text-brand">404 ERROR</p>
        <h1 className="mt-5 text-6xl font-extrabold tracking-tight text-ink">Lost your way?</h1>
        <p className="mt-5 max-w-md text-sm leading-7 text-muted">The page you're looking for doesn't exist or may have moved.</p>
        <Link to="/" className="mt-8 rounded-full bg-brand px-7 py-4 text-sm font-semibold text-white transition hover:bg-brand-dark">
          Back to home
        </Link>
      </Container>
    </motion.main>
  );
}
