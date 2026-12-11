
export default function SectionHeading({
  eyebrow,
  title,
  description,
  light = false
}: {
  eyebrow: string;
  title: string;
  description: string;
  light?: boolean;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className={`text-xs font-bold uppercase tracking-[0.22em] ${light ? "text-blue-300" : "text-brand"}`}>
        {eyebrow}
      </span>
      <h2 className={`mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl ${light ? "text-white" : "text-ink"}`}>
        {title}
      </h2>
      <p className={`mt-5 text-base leading-8 ${light ? "text-slate-300" : "text-muted"}`}>
        {description}
      </p>
    </div>
  );
}
