
type Props = {
  enabled?: boolean;
  label?: string;
};

export default function AdSlot({ enabled = false, label = "Advertisement" }: Props) {
  if (!enabled) return null;

  return (
    <div className="mx-auto my-10 flex min-h-24 w-full max-w-5xl items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4">
      <span className="text-xs font-medium uppercase tracking-widest text-slate-400">
        {label}
      </span>
    </div>
  );
}
