
import { Link } from "react-router-dom";
import { ArrowUpRight, Github } from "lucide-react";
import Container from "../ui/Container";

export default function Footer() {
  return (
    <footer className="bg-night text-white">
      <Container className="py-14">
        <div className="grid gap-10 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/assets/paisakeeper-logo.png"
                alt="PaisaKeeper"
                className="h-10 w-10 rounded-xl"
              />
              <span className="text-xl font-bold">PaisaKeeper</span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              A simpler way to understand your money, manage your expenses and
              stay on top of your financial life.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link to="/features" className="hover:text-white">Features</Link>
              <Link to="/privacy" className="hover:text-white">Privacy policy</Link>
              <Link to="/terms" className="hover:text-white">Terms & conditions</Link>
              <Link to="/support" className="hover:text-white">Support</Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Project</h3>
            <a
              href="https://github.com/Praveenkanth2805/PaisaKeeper"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <Github size={17} /> GitHub repository <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PaisaKeeper. All rights reserved.</p>
          <p>
            Created by{" "}
            <a
              href="https://github.com/Praveenkanth2805"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 transition hover:text-white"
            >
              Praveenkanth G
            </a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
