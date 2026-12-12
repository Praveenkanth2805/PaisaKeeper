
// import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  // Menu,
  // X,
  House,
  LayoutGrid,
  ShieldCheck,
   Headset,
} from "lucide-react";
import Button from "../ui/Button";

const links = [
  { label: "Home", href: "/", icon: House },
  { label: "Features", href: "/features", icon: LayoutGrid },
  { label: "Privacy", href: "/privacy", icon: ShieldCheck },
  { label: "Support", href: "/support", icon:  Headset }
];

const downloadUrl =
  "https://github.com/Praveenkanth2805/PaisaKeeper/releases/download/v1.2.0/PaisaKeeper-v1.2.0.apk";

export default function Navbar() {
  // const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const isActive = (href: string) => pathname === href;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-night/90 text-white shadow-lg shadow-black/5 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/assets/paisakeeper-logo.png"
              alt="PaisaKeeper logo"
              className="h-10 w-10 rounded-xl object-contain"
            />
            <span className="text-lg font-bold tracking-tight">PaisaKeeper</span>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {links.filter((link) => link.href !== "/").map((link) => {
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className="relative rounded-full px-4 py-2 text-sm font-medium"
                  aria-current={active ? "page" : undefined}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-active-tab"
                      className="absolute inset-0 rounded-full bg-white/10"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className={`relative z-10 ${active ? "text-white" : "text-slate-300 transition-colors hover:text-white"}`}>
                    {link.label}
                  </span>
                </Link>
              );
            })}

            <Button
              href={downloadUrl}
              external
              variant="light"
              className="ml-4 px-5 py-2.5"
            >
              Download app
            </Button>
          </nav>

          {/* <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="rounded-xl p-2 transition hover:bg-white/10 md:hidden"
          >
            {open ? <X /> : <Menu />}
          </button> */}
        </div>

        {/* {open && (
          <nav className="border-t border-white/10 bg-night px-5 py-6 md:hidden">
            <div className="flex flex-col gap-5">
              {links.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setOpen(false)}
                  className={`text-sm font-medium ${isActive(link.href) ? "text-white" : "text-slate-300"}`}
                >
                  {link.label}
                </Link>
              ))}

              <Button
                href={downloadUrl}
                external
                variant="light"
              >
                Download app
              </Button>
            </div>
          </nav>
        )} */}
      </header>


<nav className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:hidden">
  <div className="mx-auto flex max-w-md items-center justify-around gap-1 rounded-2xl border border-slate-200/70 bg-white/95 px-2 py-2 shadow-[0_-4px_30px_rgba(23,33,59,0.10)] backdrop-blur-xl">
    {links.map((link) => {
      const Icon = link.icon;
      const active = isActive(link.href);

      return (
        <Link
          key={link.href}
          to={link.href}
          aria-label={link.label}
          aria-current={active ? "page" : undefined}
          className="relative flex min-h-12 min-w-0 items-center justify-center"
        >
          {active && (
            <motion.span
              layoutId="mobile-active-tab"
              className="absolute inset-0 rounded-xl bg-brand"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
          )}

          <span className={`relative z-10 flex items-center justify-center gap-2 px-3 ${active ? "text-white" : "text-slate-500"}`}>
            <Icon size={20} strokeWidth={active ? 2.5 : 2} />

            <AnimatePresence initial={false}>
              {active && (
                <motion.span
                  key={link.href}
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden whitespace-nowrap text-sm font-semibold"
                >
                  {link.label}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </Link>
      );
    })}
  </div>
</nav>

    </>
  );
}
