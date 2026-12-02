import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { Order, Pagination } from "../Types";
import { formatDate, formatKes, readableStatus } from "../Utils/format";

const nextStatuses: Record<Order["status"], Order["status"][]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_for_pickup", "shipped", "cancelled"],
  ready_for_pickup: ["completed", "cancelled"],
  shipped: ["completed"],
  completed: [],
  cancelled: [],
  expired: [],
};

export function OrdersPage({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, Order["status"]>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi.orders(token, { page, limit: 30, status: statusFilter || undefined })
      .then((result) => {
        if (!active) return;
        setOrders(result.items);
        setPagination(result.pagination);
        setSelectedStatuses({});
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Orders could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page, statusFilter, reloadKey]);

  async function saveStatus(order: Order) {
    const status = selectedStatuses[order._id];
    if (!status || status === order.status) return;
    setSavingId(order._id);
    setError("");
    setNotice("");
    try {
      await adminApi.updateOrder(token, order._id, { status });
      setNotice(`${order.orderNumber} updated to ${readableStatus(status)}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The order status could not be updated.");
    } finally {
      setSavingId("");
    }
  }

  async function recordPayment(order: Order, paymentStatus: "paid" | "refunded") {
    const prompt = paymentStatus === "paid"
      ? "Only record this payment after confirming that funds have been received. Continue?"
      : "Only record a refund after the funds have been returned to the customer. Continue?";
    if (!window.confirm(prompt)) return;
    setSavingId(order._id);
    setError("");
    setNotice("");
    try {
      await adminApi.updateOrder(token, order._id, { paymentStatus });
      setNotice(`${order.orderNumber} payment marked ${paymentStatus}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The payment status could not be updated.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <>
      <PageHeading eyebrow="Customer activity" title="Orders">
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-paper"><RefreshCw size={15} /> Refresh</button>
      </PageHeading>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Review details and move orders through their available next steps.</p>
          <label className="sr-only" htmlFor="order-status-filter">Filter orders by status</label>
          <select id="order-status-filter" value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-medium capitalize outline-none focus:border-green">
            <option value="">All statuses</option>
            {["pending_payment", "confirmed", "processing", "ready_for_pickup", "shipped", "completed", "cancelled", "expired"].map((status) => <option key={status} value={status}>{readableStatus(status)}</option>)}
          </select>
        </div>
        {loading ? <LoadingState label="Loading your orders..." /> : orders.length === 0 ? (
          <div className="py-14 text-center"><p className="font-serif text-xl font-semibold text-ink">No orders in this view</p><p className="mt-2 text-sm text-muted">Orders will appear here when customers check out.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.13em] text-soft"><tr><th className="pb-3">Order</th><th className="pb-3">Customer</th><th className="pb-3">Fulfilment</th><th className="pb-3">Payment</th><th className="pb-3">Total</th><th className="pb-3">Status</th><th className="pb-3">Update</th></tr></thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => {
                  const candidates = nextStatuses[order.status].filter((status) => {
                    if (status === "ready_for_pickup") return order.fulfillment.method === "pickup";
                    if (status === "shipped") return order.fulfillment.method === "delivery";
                    if (status === "confirmed" && order.paymentMethod === "mpesa") return order.paymentStatus === "paid";
                    return true;
                  });
                  const selected = selectedStatuses[order._id] ?? order.status;
                  const canRecordPayment = order.status !== "cancelled" && order.status !== "expired";
                  return (
                    <tr key={order._id} className="align-top">
                      <td className="py-4"><p className="font-semibold text-ink">{order.orderNumber}</p><p className="mt-1 text-[11px] text-soft">{formatDate(order.createdAt)}</p><p className="mt-2 max-w-48 text-xs text-muted">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</p></td>
                      <td className="py-4"><p className="font-medium text-ink">{order.customer.name}</p><a href={`tel:${order.customer.phone}`} className="mt-1 block text-xs text-green hover:underline">{order.customer.phone}</a>{order.customer.email && <a href={`mailto:${order.customer.email}`} className="mt-1 block text-xs text-muted hover:underline">{order.customer.email}</a>}</td>
                      <td className="py-4"><p className="capitalize text-ink">{order.fulfillment.method}</p>{order.fulfillment.address && <p className="mt-1 max-w-40 text-xs leading-5 text-muted">{order.fulfillment.address}</p>}</td>
                      <td className="py-4"><p className="capitalize text-ink">{readableStatus(order.paymentMethod)}</p><span className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-semibold capitalize ${order.paymentStatus === "paid" ? "bg-green/10 text-green" : order.paymentStatus === "refunded" ? "bg-paper text-muted" : "bg-gold-pale text-ink"}`}>{order.paymentStatus}</span></td>
                      <td className="py-4 font-semibold text-ink">{formatKes(order.totalKes)}</td>
                      <td className="py-4"><span className="rounded-full bg-gold-pale px-2.5 py-1 text-[11px] font-semibold capitalize text-green">{readableStatus(order.status)}</span></td>
                      <td className="py-4">
                        <div className="flex min-w-48 flex-col gap-2">
                          <div className="flex gap-1.5">
                            <select aria-label={`Next status for ${order.orderNumber}`} value={selected} onChange={(event) => setSelectedStatuses((current) => ({ ...current, [order._id]: event.target.value as Order["status"] }))} className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-2 text-xs capitalize outline-none focus:border-green">
                              <option value={order.status}>No change</option>
                              {candidates.map((status) => <option key={status} value={status}>{readableStatus(status)}</option>)}
                            </select>
                            <button type="button" disabled={savingId === order._id || selected === order.status} onClick={() => void saveStatus(order)} className="rounded-lg bg-ink px-2.5 text-xs font-semibold text-white disabled:opacity-40">{savingId === order._id ? "..." : "Save"}</button>
                          </div>
                          {canRecordPayment && order.paymentStatus === "pending" && <button type="button" disabled={savingId === order._id} onClick={() => void recordPayment(order, "paid")} className="text-left text-[11px] font-semibold text-green hover:underline disabled:opacity-40">Record payment received</button>}
                          {order.paymentStatus === "paid" && <button type="button" disabled={savingId === order._id} onClick={() => void recordPayment(order, "refunded")} className="text-left text-[11px] font-semibold text-muted hover:text-danger hover:underline disabled:opacity-40">Record refund</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.pages > 1 && <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted"><span>Page {pagination.page} of {pagination.pages} · {pagination.total} orders</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeft size={16} /></button><button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRight size={16} /></button></div></div>}
      </section>
    </>
  );
}
