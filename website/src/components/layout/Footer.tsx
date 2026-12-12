
import { Link } from "react-router-dom";
import { Github, Download, ArrowUpRight } from "lucide-react";
import Container from "../ui/Container";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-night text-white">
      <Container className="py-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src="/assets/paisakeeper-logo.png"
                alt="PaisaKeeper"
                className="h-9 w-9 rounded-lg"
              />
              <span className="text-lg font-bold">PaisaKeeper</span>
            </Link>
            <p className="mt-2 text-xs text-slate-400">
              Take control of your finances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-slate-400">
            <Link to="/features" className="transition hover:text-white">
              Features
            </Link>
            <Link to="/privacy" className="transition hover:text-white">
              Privacy
            </Link>
            <Link to="/terms" className="transition hover:text-white">
              Terms
            </Link>
            <Link to="/support" className="transition hover:text-white">
              Support
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/Praveenkanth2805/PaisaKeeper"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub repository"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <Github size={17} />
            </a>
            <a
              href="https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk"
              aria-label="Download PaisaKeeper APK"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <Download size={17} />
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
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
