import { useEffect, useState } from "react";
import { BarChart3, Banknote, ShoppingBag, Users } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { DashboardResponse } from "../Types";
import { formatKes, readableStatus } from "../Utils/format";

export function AnalyticsPage({ token }: { token: string }) {
  const [range, setRange] = useState(30);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi.dashboard(token, range)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Analytics could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, range]);

  const trend = data?.analytics.salesTrend ?? [];
  const sales = trend.reduce((total, point) => total + point.salesKes, 0);
  const paidOrders = trend.reduce((total, point) => total + point.orderCount, 0);
  const maxSales = Math.max(1, ...trend.map((point) => point.salesKes));
  const metrics = [
    { label: `Paid sales · ${range} days`, value: formatKes(sales), icon: Banknote },
    { label: `Paid orders · ${range} days`, value: paidOrders.toLocaleString("en-KE"), icon: ShoppingBag },
    { label: "Average paid order", value: formatKes(paidOrders ? sales / paidOrders : 0), icon: BarChart3 },
    { label: "Unique customers", value: (data?.analytics.customerCount ?? 0).toLocaleString("en-KE"), icon: Users },
  ];

  return (
    <>
      <PageHeading eyebrow="Understand your shop" title="Sales & performance">
        <label className="flex items-center gap-2 text-xs font-semibold text-muted">
          Period
          <select value={range} onChange={(event) => setRange(Number(event.target.value))} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-green">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </label>
      </PageHeading>
      {error && <Notice>{error}</Notice>}
      {loading ? <LoadingState label="Gathering sales and order trends..." /> : data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon }) => (
              <article key={label} className="rounded-2xl border border-line bg-white p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-gold-pale text-green"><Icon size={19} /></span>
                <p className="mt-5 text-xs text-muted">{label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">{value}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">Paid sales trend</h2>
                  <p className="mt-1 text-xs text-muted">Sales are counted when payment is recorded as paid.</p>
                </div>
                <strong className="text-sm text-ink">{formatKes(sales)}</strong>
              </div>
              {paidOrders === 0 ? (
                <div className="mt-6 grid h-48 place-items-center rounded-xl bg-paper text-center text-sm text-muted">
                  No paid orders in this period yet.
                </div>
              ) : (
                <div role="img" aria-label={`Daily paid sales for the last ${range} days`} className="mt-6">
                  <div className="flex h-48 items-end gap-1 border-b border-line px-1">
                    {trend.map((point) => (
                      <div key={point.date} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                        <div
                          title={`${point.date}: ${formatKes(point.salesKes)} · ${point.orderCount} orders`}
                          className="w-full max-w-7 rounded-t-md bg-green transition-colors group-hover:bg-ink"
                          style={{ height: `${point.salesKes ? Math.max(4, (point.salesKes / maxSales) * 100) : 0}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] text-soft">
                    {trend.filter((_, index) => index === 0 || index === trend.length - 1 || index % Math.ceil(trend.length / 6) === 0).map((point) => (
                      <span key={point.date}>{new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${point.date}T00:00:00Z`))}</span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Orders by status</h2>
              <p className="mt-1 text-xs text-muted">All orders currently recorded.</p>
              {data.analytics.orderStatuses.length === 0 ? (
                <p className="mt-6 rounded-xl bg-paper p-5 text-center text-sm text-muted">Orders will appear here as customers check out.</p>
              ) : (
                <ul className="mt-5 space-y-3">
                  {data.analytics.orderStatuses.map(({ _id, count }) => {
                    const total = data.analytics.orderStatuses.reduce((sum, item) => sum + item.count, 0);
                    return (
                      <li key={_id}>
                        <div className="mb-1 flex justify-between gap-3 text-xs">
                          <span className="font-medium text-ink">{readableStatus(_id)}</span>
                          <span className="text-muted">{count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#e9e3dc]">
                          <div className="h-full rounded-full bg-green" style={{ width: `${(count / total) * 100}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <section className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-5">
              <h2 className="font-serif text-xl font-semibold text-ink">Best sellers</h2>
              <p className="mt-1 text-xs text-muted">Ranked by sales from paid orders.</p>
            </div>
            {data.analytics.topProducts.length === 0 ? (
              <p className="rounded-xl bg-paper p-5 text-center text-sm text-muted">Paid product sales will appear here.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                    <tr><th className="pb-3">Product</th><th className="pb-3 text-right">Units sold</th><th className="pb-3 text-right">Paid sales</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.analytics.topProducts.map((product) => (
                      <tr key={product._id}><td className="py-3 font-medium text-ink">{product.name}</td><td className="py-3 text-right text-muted">{product.units}</td><td className="py-3 text-right font-semibold">{formatKes(product.salesKes)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
