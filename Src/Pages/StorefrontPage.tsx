import { useEffect, useState, type FormEvent } from "react";
import { Check, Store } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { Storefront } from "../Types";

interface StorefrontForm {
  name: string;
  description: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  announcement: string;
  deliveryFeeKes: string;
  freeDeliveryFromKes: string;
  pickupEnabled: boolean;
}

function formFromStorefront(storefront: Storefront): StorefrontForm {
  return {
    name: storefront.name,
    description: storefront.description,
    email: storefront.email,
    phone: storefront.phone,
    whatsapp: storefront.whatsapp,
    address: storefront.address,
    announcement: storefront.announcement,
    deliveryFeeKes: String(storefront.deliveryFeeKes),
    freeDeliveryFromKes: storefront.freeDeliveryFromKes == null ? "" : String(storefront.freeDeliveryFromKes),
    pickupEnabled: storefront.pickupEnabled,
  };
}

export function StorefrontPage({ token }: { token: string }) {
  const [form, setForm] = useState<StorefrontForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    adminApi.storefront(token)
      .then(({ storefront }) => {
        if (active) {
          setForm(formFromStorefront(storefront));
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Store settings could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { storefront } = await adminApi.updateStorefront(token, {
        name: form.name.trim(),
        description: form.description.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        address: form.address.trim(),
        announcement: form.announcement.trim(),
        deliveryFeeKes: Number(form.deliveryFeeKes),
        freeDeliveryFromKes: form.freeDeliveryFromKes.trim() ? Number(form.freeDeliveryFromKes) : null,
        pickupEnabled: form.pickupEnabled,
      });
      setForm(formFromStorefront(storefront));
      setNotice("Your storefront settings are up to date.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Store settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function update<K extends keyof StorefrontForm>(key: K, value: StorefrontForm[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current);
  }

  return (
    <>
      <PageHeading eyebrow="Your boutique details" title="Storefront settings">
        <span className="inline-flex items-center gap-2 rounded-full bg-gold-pale px-3 py-2 text-xs font-semibold text-green"><Store size={15} /> Shared with your website</span>
      </PageHeading>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      {loading ? <LoadingState label="Loading your storefront..." /> : form && (
        <form onSubmit={save} className="max-w-4xl rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
          <section>
            <h2 className="font-serif text-xl font-semibold text-ink">Shop identity</h2>
            <p className="mt-1 text-sm text-muted">These details appear across your customer-facing storefront.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted sm:col-span-2">Store name<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => update("name", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted sm:col-span-2">Description<textarea maxLength={2000} rows={3} value={form.description} onChange={(event) => update("description", event.target.value)} className="admin-input resize-y" /></label>
              <label className="text-xs font-semibold text-muted">Customer email<input type="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted">Phone number<input maxLength={32} value={form.phone} onChange={(event) => update("phone", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted">WhatsApp number<input maxLength={32} value={form.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted">Shop address<input maxLength={500} value={form.address} onChange={(event) => update("address", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted sm:col-span-2">Announcement (optional)<textarea maxLength={300} rows={2} value={form.announcement} onChange={(event) => update("announcement", event.target.value)} className="admin-input resize-y" /><span className="mt-1 block font-normal text-soft">Keep this short; it may appear as a banner on your storefront.</span></label>
            </div>
          </section>
          <section className="mt-8 border-t border-line pt-7">
            <h2 className="font-serif text-xl font-semibold text-ink">Delivery & pickup</h2>
            <p className="mt-1 text-sm text-muted">Set how delivery is priced and whether customers can collect orders.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted">Delivery fee (KES)<input type="number" min={0} max={1000000} step={1} required value={form.deliveryFeeKes} onChange={(event) => update("deliveryFeeKes", event.target.value)} className="admin-input" /></label>
              <label className="text-xs font-semibold text-muted">Free delivery from (KES)<input type="number" min={0} max={10000000} step={1} value={form.freeDeliveryFromKes} onChange={(event) => update("freeDeliveryFromKes", event.target.value)} className="admin-input" /><span className="mt-1 block font-normal text-soft">Leave empty to turn off the free-delivery threshold.</span></label>
              <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink sm:col-span-2"><input type="checkbox" checked={form.pickupEnabled} onChange={(event) => update("pickupEnabled", event.target.checked)} className="size-4 accent-gold" />Allow customers to collect orders from the shop</label>
            </div>
          </section>
          <div className="mt-8 flex justify-end border-t border-line pt-5">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-green disabled:opacity-60"><Check size={16} />{saving ? "Saving..." : "Save settings"}</button>
          </div>
        </form>
      )}
    </>
  );
}
