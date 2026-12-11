
import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Button from "../ui/Button";

const links = [
  { label: "Features", href: "/features" },
  { label: "Privacy", href: "/privacy" },
  { label: "Support", href: "/support" }
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-night/90 text-white shadow-lg shadow-black/5 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
          <img
            src="/assets/paisakeeper-logo.png"
            alt="PaisaKeeper logo"
            className="h-10 w-10 rounded-xl object-contain"
          />
          <span className="text-lg font-bold tracking-tight">PaisaKeeper</span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}

          <Button
            href="https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk"
            external
            variant="light"
            className="px-5 py-2.5"
          >
            Download app
          </Button>
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="rounded-xl p-2 transition hover:bg-white/10 md:hidden"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-white/10 bg-night px-5 py-6 md:hidden">
          <div className="flex flex-col gap-5">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className="text-sm font-medium text-slate-200"
              >
                {link.label}
              </Link>
            ))}

            <Button
              href="https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk"
              external
              variant="light"
            >
              Download app
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
