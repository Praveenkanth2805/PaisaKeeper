
import { motion } from "motion/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ellipsis,
  TrendingUp,
  ShoppingBag,
  Home,
  Coffee
} from "lucide-react";

const transactions = [
  { icon: ShoppingBag, title: "Shopping", date: "Today", amount: "-₹1,250", color: "bg-rose-50 text-rose-500" },
  { icon: Home, title: "Rent", date: "Yesterday", amount: "-₹8,000", color: "bg-blue-50 text-blue-600" },
  { icon: Coffee, title: "Coffee", date: "Yesterday", amount: "-₹180", color: "bg-amber-50 text-amber-600" }
];

export default function DashboardPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 35, rotate: 2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-[520px]"
    >
      <div className="absolute -inset-8 rounded-[3rem] bg-blue-500/20 blur-3xl" />

      <div className="ambient-float relative rounded-[2rem] border border-white/15 bg-white/10 p-3 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-4">
        <div className="overflow-hidden rounded-[1.5rem] bg-[#F5F7FB] p-4 text-ink sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-brand p-2">
                <img
                  src="/assets/paisakeeper-logo.png"
                  alt="PaisaKeeper"
                  className="h-[18px] w-[18px] object-contain"
                />
              </div>
              <span className="text-sm font-bold">PaisaKeeper</span>
            </div>
            <Ellipsis className="text-slate-400" />
          </div>

          <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#3157D5] to-[#2445B5] p-5 text-white shadow-xl shadow-blue-900/15">
            <p className="text-xs font-medium text-blue-100">TOTAL BALANCE</p>
            <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">₹48,250.00</p>
            <div className="mt-6 flex items-center gap-2 text-xs text-blue-100">
              <TrendingUp size={15} /> Your money at a glance
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs text-muted">
                <ArrowDownLeft size={15} className="text-income" /> Income
              </div>
              <p className="mt-3 text-lg font-bold text-ink">₹32,000</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs text-muted">
                <ArrowUpRight size={15} className="text-expense" /> Expense
              </div>
              <p className="mt-3 text-lg font-bold text-ink">₹12,450</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Recent transactions</p>
              <span className="text-xs font-semibold text-brand">View all</span>
            </div>
            <div className="mt-4 space-y-4">
              {transactions.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-center gap-3">
                    <div className={`rounded-xl p-2.5 ${item.color}`}>
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">{item.title}</p>
                      <p className="mt-1 text-[10px] text-muted">{item.date}</p>
                    </div>
                    <span className="text-xs font-bold">{item.amount}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-center text-[10px] text-slate-400">
            Illustrative preview · Not live account data
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1, duration: 0.7 }}
        className="absolute -right-3 top-16 hidden rounded-2xl border border-white/60 bg-white p-4 shadow-xl sm:block lg:-right-12"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <span className="rounded-lg bg-emerald-50 p-2 text-income">
            <TrendingUp size={15} />
          </span>
          Budget progress
        </div>
        <div className="mt-3 h-2 w-36 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-[68%] rounded-full bg-income" />
        </div>
        <p className="mt-2 text-[10px] text-muted">68% of monthly budget</p>
      </motion.div>
    </motion.div>
  );
}
