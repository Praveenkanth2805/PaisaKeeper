
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

type Props = {
  children: ReactNode;
  href?: string;
  external?: boolean;
  variant?: "primary" | "secondary" | "light";
  className?: string;
};

export default function Button({
  children,
  href = "#",
  external = false,
  variant = "primary",
  className = ""
}: Props) {
  const styles = {
    primary: "bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand-dark hover:shadow-xl",
    secondary: "border border-white/20 bg-white/10 text-white hover:bg-white/15",
    light: "bg-white text-night hover:bg-blue-50"
  };

  const content = (
    <>
      {children}
      <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
    </>
  );

  const classes = `group inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 active:scale-95 ${styles[variant]} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {content}
      </a>
    );
  }

  return (
    <Link to={href} className={classes}>
      {content}
    </Link>
  );
}
