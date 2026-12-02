import { useEffect, useState } from "react";
import { ArrowRight, Banknote, Boxes, CircleAlert, ClipboardList, Download, PackageX, Paintbrush, Users, Warehouse } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import type { AdminSection } from "../Components/AdminShell";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { DashboardSummary, Order } from "../Types";
import { formatDate, formatKes, readableStatus } from "../Utils/format";

const metrics: Array<{
  key: keyof DashboardSummary;
  label: string;
  icon: typeof Boxes;
  format?: (value: number) => string;
}> = [
  { key: "activeProducts", label: "Active products", icon: Boxes },
  { key: "pendingOrders", label: "Orders to follow up", icon: ClipboardList },
  { key: "lowStockProducts", label: "Low stock", icon: CircleAlert },
  { key: "paidSalesKes", label: "Paid sales", icon: Banknote, format: formatKes },
];

export function DashboardPage({
  token,
  onNavigate,
}: {
  token: string;
  onNavigate: (section: AdminSection) => void;
}) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      adminApi.dashboard(token),
      adminApi.orders(token, { page: 1, limit: 6 }),
    ])
      .then(([dashboard, recentOrders]) => {
        if (!active) return;
        setSummary(dashboard.summary);
        setCustomerCount(dashboard.analytics.customerCount);
        setOrders(recentOrders.items);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Dashboard could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <>
      <PageHeading eyebrow="Your shop at a glance" title="Good day. Here's the overview." />
      {error && <Notice>{error}</Notice>}
      {loading ? <LoadingState label="Gathering your shop numbers..." /> : summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ key, label, icon: Icon, format }) => (
              <article key={key} className="rounded-2xl border border-line bg-white p-5 shadow-sm shadow-ink/[0.02]">
                <div className="mb-6 flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-gold-pale text-green"><Icon size={19} /></span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-soft">Live</span>
                </div>
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
                  {format ? format(summary[key]) : summary[key].toLocaleString("en-KE")}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_0.8fr]">
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">Recent orders</h2>
                  <p className="mt-1 text-xs text-muted">The latest activity from your customers.</p>
                </div>
                <button type="button" onClick={() => onNavigate("orders")} className="inline-flex items-center gap-1 text-xs font-semibold text-green hover:underline">
                  All orders <ArrowRight size={14} />
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="rounded-xl bg-paper px-4 py-8 text-center">
                  <PackageX className="mx-auto mb-2 text-soft" size={22} />
                  <p className="text-sm font-medium text-ink">No orders yet</p>
                  <p className="mt-1 text-xs text-muted">New orders will appear here.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                      <tr><th className="pb-3">Order</th><th className="pb-3">Customer</th><th className="pb-3">Status</th><th className="pb-3 text-right">Total</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {orders.map((order) => (
                        <tr key={order._id}>
                          <td className="py-3 font-semibold text-ink">{order.orderNumber}<span className="mt-1 block text-[11px] font-normal text-soft">{formatDate(order.createdAt)}</span></td>
                          <td className="py-3 text-muted">{order.customer.name}</td>
                          <td className="py-3"><span className="rounded-full bg-gold-pale px-2.5 py-1 text-[11px] font-semibold capitalize text-green">{readableStatus(order.status)}</span></td>
                          <td className="py-3 text-right font-semibold">{formatKes(order.totalKes)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="rounded-2xl bg-ink p-6 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold-bright">Inventory watch</p>
              <h2 className="mt-3 font-serif text-2xl">Keep your best finds in stock.</h2>
              <p className="mt-2 text-sm leading-6 text-white/80">A little stock check now can keep a customer from missing out later.</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/10 p-4"><p className="text-xs text-white/80">Low stock</p><p className="mt-1 text-2xl font-semibold">{summary.lowStockProducts}</p></div>
                <div className="rounded-xl bg-white/10 p-4"><p className="text-xs text-white/80">Out of stock</p><p className="mt-1 text-2xl font-semibold">{summary.outOfStockProducts}</p></div>
              </div>
              <button type="button" onClick={() => onNavigate("products")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold-bright px-4 py-2.5 text-sm font-semibold text-ink hover:bg-gold-bright">
                Manage products <ArrowRight size={16} />
              </button>
              <p className="mt-5 border-t border-white/15 pt-4 text-xs text-white/80">{summary.paidOrderCount} paid orders recorded</p>
            </section>
          </div>
          <section className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-serif text-xl font-semibold text-ink">Keep the shop moving</h2>
              <p className="mt-1 text-xs text-muted">Go straight to the next task that needs your attention.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Import products", detail: "Add items from the owner's catalog", section: "catalog" as const, icon: Download },
                { label: "Review inventory", detail: `${summary.lowStockProducts + summary.outOfStockProducts} products need a stock check`, section: "inventory" as const, icon: Warehouse },
                { label: "Customer history", detail: `${customerCount.toLocaleString("en-KE")} customer profiles`, section: "customers" as const, icon: Users },
                { label: "Update the website", detail: "Edit imagery, pages, and brand details", section: "content" as const, icon: Paintbrush },
              ].map(({ label, detail, section, icon: Icon }) => (
                <button key={section} type="button" onClick={() => onNavigate(section)} className="flex items-start gap-3 rounded-xl border border-line p-4 text-left transition hover:border-gold hover:bg-cream">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gold-pale text-green"><Icon size={17} /></span>
                  <span><span className="block text-sm font-semibold text-ink">{label}</span><span className="mt-1 block text-xs leading-5 text-muted">{detail}</span></span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
