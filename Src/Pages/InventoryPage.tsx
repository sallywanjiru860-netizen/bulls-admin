import { useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Warehouse } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { DashboardResponse, Pagination, Product } from "../Types";

type StockFilter = "all" | "low" | "out";

export function InventoryPage({ token }: { token: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<DashboardResponse["summary"] | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [adjustments, setAdjustments] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      adminApi.inventory(token, { page, limit: 24, search: search || undefined, stock: stockFilter, threshold: 5 }),
      adminApi.dashboard(token),
    ])
      .then(([inventory, dashboard]) => {
        if (!active) return;
        setProducts(inventory.items);
        setPagination(inventory.pagination);
        setSummary(dashboard.summary);
        setAdjustments({});
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Inventory could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page, search, stockFilter, reloadKey]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function saveAdjustment(product: Product) {
    const adjustment = Number(adjustments[product._id]);
    if (!Number.isInteger(adjustment) || adjustment === 0) {
      setError("Enter a non-zero whole number to add or remove stock.");
      return;
    }
    setSavingId(product._id);
    setError("");
    setNotice("");
    try {
      const { product: updated } = await adminApi.adjustStock(token, product._id, adjustment);
      setNotice(`${updated.name} stock is now ${updated.stockQuantity}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The stock adjustment could not be saved.");
    } finally {
      setSavingId("");
    }
  }

  const metrics = [
    { label: "Active products", value: summary?.activeProducts ?? 0 },
    { label: "Low stock · 1–5", value: summary?.lowStockProducts ?? 0 },
    { label: "Out of stock", value: summary?.outOfStockProducts ?? 0 },
  ];

  return (
    <>
      <PageHeading eyebrow="Keep the collection ready" title="Inventory">
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-paper"><RefreshCw size={15} /> Refresh</button>
      </PageHeading>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {metrics.map(({ label, value }) => (
          <article key={label} className="rounded-2xl border border-line bg-white p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{value.toLocaleString("en-KE")}</p>
          </article>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted"><Warehouse size={16} /> Adjustments apply immediately; orders update stock automatically.</div>
          <div className="flex flex-wrap gap-2">
            <form onSubmit={submitSearch} className="flex min-w-[220px] gap-2">
              <label className="sr-only" htmlFor="inventory-search">Search active products</label>
              <input id="inventory-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search products" className="rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-green" />
              <button type="submit" className="rounded-xl border border-line px-3 text-xs font-semibold text-ink hover:bg-paper">Search</button>
            </form>
            <label className="sr-only" htmlFor="inventory-filter">Filter inventory</label>
            <select id="inventory-filter" value={stockFilter} onChange={(event) => { setPage(1); setStockFilter(event.target.value as StockFilter); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-green">
              <option value="all">All stock</option><option value="low">Low stock (1–5)</option><option value="out">Out of stock</option>
            </select>
          </div>
        </div>
        {loading ? <LoadingState label="Checking product stock..." /> : products.length === 0 ? (
          <div className="py-14 text-center"><p className="font-serif text-xl font-semibold text-ink">No products in this view</p><p className="mt-2 text-sm text-muted">Try another filter or add active products to your collection.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                <tr><th className="pb-3">Product</th><th className="pb-3">Category</th><th className="pb-3">On hand</th><th className="pb-3">Stock status</th><th className="pb-3 text-right">Adjust quantity</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((product) => (
                  <tr key={product._id}>
                    <td className="py-4"><p className="font-semibold text-ink">{product.name}</p><p className="mt-1 text-xs text-soft">{product.sku || product.slug}</p></td>
                    <td className="py-4 text-muted">{product.category}</td>
                    <td className="py-4 text-lg font-semibold">{product.stockQuantity}</td>
                    <td className="py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${product.stockQuantity === 0 ? "bg-danger/10 text-danger" : product.stockQuantity <= 5 ? "bg-gold-pale text-ink" : "bg-green/10 text-green"}`}>{product.stockQuantity === 0 ? "Out of stock" : product.stockQuantity <= 5 ? "Low stock" : "In stock"}</span></td>
                    <td className="py-4">
                      <div className="flex justify-end gap-2">
                        <label className="sr-only" htmlFor={`adjustment-${product._id}`}>Stock adjustment for {product.name}</label>
                        <input id={`adjustment-${product._id}`} type="number" step={1} min={-product.stockQuantity} max={1_000_000 - product.stockQuantity} value={adjustments[product._id] ?? ""} onChange={(event) => setAdjustments((current) => ({ ...current, [product._id]: event.target.value }))} placeholder="+ / −" className="w-24 rounded-lg border border-line px-2 py-2 text-sm outline-none focus:border-green" />
                        <button type="button" disabled={savingId === product._id || !adjustments[product._id]} onClick={() => void saveAdjustment(product)} className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{savingId === product._id ? "..." : "Apply"}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.pages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
            <span>Page {pagination.page} of {pagination.pages} · {pagination.total} products</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} aria-label="Previous inventory page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
              <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)} aria-label="Next inventory page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
