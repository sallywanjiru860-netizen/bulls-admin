import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Archive, Check, ChevronLeft, ChevronRight, Pencil, Plus, Search, X } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { Pagination, Product, ProductInput } from "../Types";
import { formatKes } from "../Utils/format";
import { resolveAdminMediaUrl } from "../Utils/media";

interface ProductForm {
  name: string;
  slug: string;
  description: string;
  category: string;
  sku: string;
  priceKes: string;
  compareAtPriceKes: string;
  stockQuantity: string;
  images: string;
  tags: string;
  status: Product["status"];
  featured: boolean;
}

const emptyForm: ProductForm = {
  name: "", slug: "", description: "", category: "", sku: "", priceKes: "",
  compareAtPriceKes: "", stockQuantity: "0", images: "", tags: "", status: "draft", featured: false,
};

function formFromProduct(product: Product): ProductForm {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    category: product.category,
    sku: product.sku ?? "",
    priceKes: String(product.priceKes),
    compareAtPriceKes: product.compareAtPriceKes ? String(product.compareAtPriceKes) : "",
    stockQuantity: String(product.stockQuantity),
    images: product.images.join("\n"),
    tags: product.tags.join(", "),
    status: product.status,
    featured: product.featured,
  };
}

function toProductInput(form: ProductForm): ProductInput {
  return {
    name: form.name.trim(),
    ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
    description: form.description.trim(),
    category: form.category.trim(),
    ...(form.sku.trim() ? { sku: form.sku.trim() } : {}),
    priceKes: Number(form.priceKes),
    ...(form.compareAtPriceKes ? { compareAtPriceKes: Number(form.compareAtPriceKes) } : {}),
    stockQuantity: Number(form.stockQuantity),
    images: form.images.split(/\r?\n/).map((image) => image.trim()).filter(Boolean),
    tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    status: form.status,
    featured: form.featured,
  };
}

function createSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductsPage({ token }: { token: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageUploadError, setImageUploadError] = useState("");
  const [splitImages, setSplitImages] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi.products(token, {
      page,
      limit: 24,
      search: search || undefined,
      status: statusFilter === "all" ? undefined : statusFilter,
    })
      .then((result) => {
        if (!active) return;
        setProducts(result.items);
        setPagination(result.pagination);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Products could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page, search, statusFilter, reloadKey]);

  function closeForm() {
    setEditingProduct(null);
    setFormOpen(false);
    setForm(emptyForm);
    setSplitImages(false);
  }

  function startCreate() {
    setEditingProduct(null);
    setForm(emptyForm);
    setSplitImages(false);
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function startEdit(product: Product) {
    setEditingProduct(product);
    setForm(formFromProduct(product));
    setSplitImages(false);
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  async function uploadProductImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const currentCount = form.images.split(/\r?\n/).filter((image) => image.trim()).length;
    if (currentCount + files.length > 10) {
      setImageUploadError("A product can have up to 10 images.");
      return;
    }
    const invalidFile = files.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024,
    );
    if (invalidFile) {
      setImageUploadError("Choose PNG, JPEG, or WebP images no larger than 5 MB each.");
      return;
    }

    setUploadingImages(true);
    setImageUploadError("");
    try {
      for (const file of files) {
        const { url } = await adminApi.uploadMedia(token, file);
        setForm((current) => ({
          ...current,
          images: [...current.images.split(/\r?\n/).filter((image) => image.trim()), url].join("\n"),
        }));
      }
    } catch (requestError) {
      setImageUploadError(
        requestError instanceof Error ? requestError.message : "The product image could not be uploaded.",
      );
    } finally {
      setUploadingImages(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const input = toProductInput(form);
      if (editingProduct) {
        await adminApi.updateProduct(token, editingProduct._id, input);
        setNotice("Product changes saved.");
      } else if (splitImages && input.images.length > 1) {
        const baseSlug = input.slug || createSlug(input.name);
        const baseSku = input.sku;
        const created = await Promise.all(
          input.images.map((image, index) => {
            const suffix = index + 1;
            return adminApi.createProduct(token, {
              ...input,
              ...(baseSlug ? { slug: index === 0 ? baseSlug : `${baseSlug}-${suffix}` } : {}),
              ...(baseSku ? { sku: index === 0 ? baseSku : `${baseSku}-${suffix}` } : {}),
              images: [image],
            });
          }),
        );
        setNotice(`${created.length} individual products added using the same details.`);
      } else {
        await adminApi.createProduct(token, input);
        setNotice("Product added to your collection.");
      }
      closeForm();
      setPage(1);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function archiveProduct(product: Product) {
    if (!window.confirm(`Archive "${product.name}"? It will no longer appear in the storefront.`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.archiveProduct(token, product._id);
      setNotice(`${product.name} was archived.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The product could not be archived.");
    }
  }

  return (
    <>
      <PageHeading eyebrow="Collection management" title="Products">
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-green">
          <Plus size={17} /> Add product
        </button>
      </PageHeading>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      {formOpen && (
        <form onSubmit={saveProduct} className="mb-6 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-green">{editingProduct ? "Edit collection" : "New arrival"}</p><h2 className="mt-1 font-serif text-2xl font-semibold text-ink">{editingProduct ? editingProduct.name : "Add a product"}</h2></div>
            <button type="button" onClick={closeForm} aria-label="Close product form" className="rounded-lg p-2 text-muted hover:bg-paper"><X size={19} /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="text-xs font-semibold text-muted">Name<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Category<input required maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Slug (optional)<input maxLength={140} value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Price (KES)<input type="number" min={1} max={10000000} step={1} required value={form.priceKes} onChange={(event) => setForm({ ...form, priceKes: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Original price (optional)<input type="number" min={1} max={10000000} step={1} value={form.compareAtPriceKes} onChange={(event) => setForm({ ...form, compareAtPriceKes: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Stock quantity<input type="number" min={0} max={1000000} step={1} required value={form.stockQuantity} onChange={(event) => setForm({ ...form, stockQuantity: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">SKU (optional)<input maxLength={64} value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} className="admin-input" /></label>
            <label className="text-xs font-semibold text-muted">Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as Product["status"] })} className="admin-input"><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
            <label className="flex items-center gap-3 self-end rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink"><input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} className="size-4 accent-gold" /> Featured on the homepage</label>
            <label className="text-xs font-semibold text-muted sm:col-span-2 xl:col-span-3">Description<textarea required minLength={1} maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="admin-input resize-y" /></label>
            <label className="text-xs font-semibold text-muted sm:col-span-2">Image URLs<textarea rows={2} value={form.images} onChange={(event) => setForm({ ...form, images: event.target.value })} className="admin-input resize-y" /><span className="mt-1 block font-normal text-soft">Paste one HTTPS URL per line, or upload image files (up to 10 total).</span></label>
            <div className="text-xs text-muted">
              <span className="font-semibold">Upload product images</span>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-paper">
                {uploadingImages ? "Uploading..." : "Choose images"}
                <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(event) => void uploadProductImages(event)} disabled={uploadingImages} className="sr-only" />
              </label>
              {imageUploadError && <p role="alert" className="mt-2 text-xs text-danger">{imageUploadError}</p>}
            </div>
            {!editingProduct && (
              <label className="flex items-start gap-3 self-end rounded-xl border border-line px-4 py-3 text-sm text-ink sm:col-span-2 xl:col-span-1">
                <input
                  type="checkbox"
                  checked={splitImages}
                  onChange={(event) => setSplitImages(event.target.checked)}
                  disabled={toProductInput(form).images.length < 2}
                  className="mt-0.5 size-4 shrink-0 accent-gold"
                />
                <span>
                  <span className="block font-semibold">Create one product per image</span>
                  <span className="mt-1 block text-xs leading-4 text-muted">Use the same details for every image.</span>
                </span>
              </label>
            )}
            <label className="text-xs font-semibold text-muted">Tags<input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} className="admin-input" /><span className="mt-1 block font-normal text-soft">Separate tags with commas.</span></label>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={closeForm} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-paper">Cancel</button>
            <button type="submit" disabled={saving || uploadingImages} className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-green disabled:opacity-60"><Check size={16} />{saving ? "Saving..." : "Save product"}</button>
          </div>
        </form>
      )}
      <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap gap-3">
          <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="flex min-w-[240px] flex-1 gap-2">
            <label className="relative flex-1"><span className="sr-only">Search products</span><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" size={16} /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search by name or description" className="w-full rounded-xl border border-line py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green" /></label>
            <button className="rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-paper">Search</button>
          </form>
          <label className="sr-only" htmlFor="product-status-filter">Filter by product status</label>
          <select id="product-status-filter" value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-medium capitalize outline-none focus:border-green">
            <option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option>
          </select>
        </div>
        {loading ? <LoadingState label="Loading your collection..." /> : products.length === 0 ? (
          <div className="py-14 text-center"><p className="font-serif text-xl font-semibold text-ink">Nothing in this view yet</p><p className="mt-2 text-sm text-muted">Add a product or adjust your search filters.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.13em] text-soft"><tr><th className="pb-3">Product</th><th className="pb-3">Category</th><th className="pb-3">Price</th><th className="pb-3">Stock</th><th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-line">
                {products.map((product) => (
                  <tr key={product._id}>
                    <td className="py-3"><div className="flex items-center gap-3"><div className="size-12 shrink-0 overflow-hidden rounded-xl bg-paper">{product.images[0] && <img src={resolveAdminMediaUrl(product.images[0])} alt="" className="size-full object-cover" />}</div><div><p className="font-semibold text-ink">{product.name}</p><p className="text-xs text-soft">{product.featured ? "Featured" : product.sku || product.slug}</p></div></div></td>
                    <td className="py-3 text-muted">{product.category}</td>
                    <td className="py-3 font-semibold">{formatKes(product.priceKes)}</td>
                    <td className="py-3"><span className={product.stockQuantity <= 5 ? "font-semibold text-gold" : "text-muted"}>{product.stockQuantity}</span></td>
                    <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${product.status === "active" ? "bg-green/10 text-green" : product.status === "draft" ? "bg-gold-pale text-ink" : "bg-paper text-muted"}`}>{product.status}</span></td>
                    <td className="py-3"><div className="flex justify-end gap-2"><button type="button" onClick={() => startEdit(product)} aria-label={`Edit ${product.name}`} className="rounded-lg border border-line p-2 text-muted hover:bg-paper"><Pencil size={15} /></button>{product.status !== "archived" && <button type="button" onClick={() => void archiveProduct(product)} aria-label={`Archive ${product.name}`} className="rounded-lg border border-line p-2 text-muted hover:bg-danger/10 hover:text-danger"><Archive size={15} /></button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.pages > 1 && <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted"><span>Page {pagination.page} of {pagination.pages} · {pagination.total} products</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronLeft size={16} /></button><button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-line p-2 disabled:opacity-40"><ChevronRight size={16} /></button></div></div>}
      </section>
    </>
  );
}
