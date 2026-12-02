import { useEffect, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, History, Search } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { AdminCustomer, Order, Pagination } from "../Types";
import { formatDate, formatKes, readableStatus } from "../Utils/format";

export function CustomersPage({ token }: { token: string }) {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPhone, setSelectedPhone] = useState("");
  const [history, setHistory] = useState<Order[]>([]);
  const [historyPagination, setHistoryPagination] = useState<Pagination | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi.customers(token, { page, limit: 24, search: search || undefined })
      .then((result) => {
        if (!active) return;
        setCustomers(result.items);
        setPagination(result.pagination);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Customers could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page, search]);

  useEffect(() => {
    if (!selectedPhone) return;
    let active = true;
    setHistoryLoading(true);
    adminApi.customerOrders(token, selectedPhone, { page: historyPage, limit: 10 })
      .then((result) => {
        if (!active) return;
        setHistory(result.items);
        setHistoryPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Order history could not be loaded.");
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, selectedPhone, historyPage]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setSelectedPhone("");
  }

  function toggleHistory(customer: AdminCustomer) {
    if (selectedPhone === customer.phone) {
      setSelectedPhone("");
      return;
    }
    setHistory([]);
    setHistoryPage(1);
    setSelectedPhone(customer.phone);
  }

  return (
    <>
      <PageHeading eyebrow="People who shop with you" title="Customers">
        <span className="rounded-full bg-gold-pale px-3 py-2 text-xs font-semibold text-green">
          {pagination?.total ?? 0} customers
        </span>
      </PageHeading>
      {error && <Notice>{error}</Notice>}
      <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Customers are grouped by phone number from their order history.</p>
          <form onSubmit={submitSearch} className="flex min-w-[240px] flex-1 gap-2 sm:max-w-md">
            <label className="relative flex-1">
              <span className="sr-only">Search customers</span>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" size={16} />
              <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name, email, or phone" className="w-full rounded-xl border border-line py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green" />
            </label>
            <button type="submit" className="rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-paper">Search</button>
          </form>
        </div>
        {loading ? <LoadingState label="Loading your customers..." /> : customers.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-serif text-xl font-semibold text-ink">{search ? "No matching customers" : "No customers yet"}</p>
            <p className="mt-2 text-sm text-muted">{search ? "Try another name, email, or phone number." : "Customer profiles are created from completed checkout details."}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                <tr><th className="pb-3">Customer</th><th className="pb-3">Orders</th><th className="pb-3">Paid sales</th><th className="pb-3">Last order</th><th className="pb-3">Recent order</th><th className="pb-3 text-right">History</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {customers.map((customer) => (
                  <tr key={customer.phone} className="align-top">
                    <td className="py-4">
                      <p className="font-semibold text-ink">{customer.name}</p>
                      <a href={`tel:${customer.phone}`} className="mt-1 block text-xs text-green hover:underline">{customer.phone}</a>
                      {customer.email && <a href={`mailto:${customer.email}`} className="mt-1 block text-xs text-muted hover:underline">{customer.email}</a>}
                    </td>
                    <td className="py-4 font-medium">{customer.orderCount}</td>
                    <td className="py-4 font-semibold">{formatKes(customer.paidSalesKes)}</td>
                    <td className="py-4 text-muted">{formatDate(customer.lastOrderAt)}</td>
                    <td className="py-4"><span className="font-medium text-ink">{customer.latestOrder.orderNumber}</span><span className="mt-1 block text-xs capitalize text-muted">{readableStatus(customer.latestOrder.status)} · {formatKes(customer.latestOrder.totalKes)}</span></td>
                    <td className="py-4 text-right">
                      <button type="button" onClick={() => toggleHistory(customer)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-paper">
                        <History size={14} /> {selectedPhone === customer.phone ? "Hide" : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {selectedPhone && (
              <div className="mt-5 rounded-xl bg-paper p-4 sm:p-5">
                <h2 className="font-serif text-lg font-semibold text-ink">Order history</h2>
                {historyLoading ? <p className="mt-3 text-sm text-muted">Loading order history...</p> : history.length === 0 ? <p className="mt-3 text-sm text-muted">No orders were found for this customer.</p> : (
                  <ul className="mt-3 divide-y divide-line">
                    {history.map((order) => (
                      <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div><p className="font-semibold text-ink">{order.orderNumber}</p><p className="mt-1 text-xs text-muted">{formatDate(order.createdAt)} · {order.items.length} line items</p></div>
                        <div className="text-right"><p className="font-semibold">{formatKes(order.totalKes)}</p><p className="mt-1 text-xs capitalize text-muted">{readableStatus(order.status)} · {order.paymentStatus}</p></div>
                      </li>
                    ))}
                  </ul>
                )}
                {historyPagination && historyPagination.pages > 1 && (
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <span>Page {historyPagination.page} of {historyPagination.pages}</span>
                    <div className="flex gap-2">
                      <button type="button" disabled={historyPage <= 1} onClick={() => setHistoryPage((current) => current - 1)} aria-label="Previous customer order history page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeft size={15} /></button>
                      <button type="button" disabled={historyPage >= historyPagination.pages} onClick={() => setHistoryPage((current) => current + 1)} aria-label="Next customer order history page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRight size={15} /></button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {pagination && pagination.pages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
            <span>Page {pagination.page} of {pagination.pages} · {pagination.total} customers</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} aria-label="Previous customer page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
              <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)} aria-label="Next customer page" className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
