import { useState, type ChangeEvent } from "react";
import { Check, FileUp, RotateCcw } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { CatalogImportResult, CatalogPreview } from "../Types";
import { formatKes } from "../Utils/format";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

export function CatalogPage({ token }: { token: string }) {
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<CatalogPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CatalogImportResult | null>(null);

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const format = file.name.toLowerCase().endsWith(".csv")
      ? "csv"
      : file.name.toLowerCase().endsWith(".json")
        ? "json"
        : null;
    if (!format) {
      setError("Choose a CSV or JSON catalog export.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Catalog files must be 2 MB or smaller. Import up to 500 products per file.");
      return;
    }

    setFileName(file.name);
    setPreview(null);
    setResult(null);
    setError("");
    setLoading(true);
    try {
      setPreview(await adminApi.previewCatalog(token, await file.text(), format));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The catalog could not be previewed.");
    } finally {
      setLoading(false);
    }
  }

  async function importProducts() {
    if (!preview || preview.items.length === 0) return;
    setImporting(true);
    setError("");
    try {
      setResult(await adminApi.importCatalog(token, preview.items));
      setPreview(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The catalog could not be imported.");
    } finally {
      setImporting(false);
    }
  }

  function reset() {
    setFileName("");
    setPreview(null);
    setResult(null);
    setError("");
  }

  return (
    <>
      <PageHeading eyebrow="Bring in the owner's collection" title="Product catalog">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-green">
          <FileUp size={16} /> Choose catalog
          <input type="file" accept=".csv,.json,text/csv,application/json" onChange={(event) => void selectFile(event)} className="sr-only" />
        </label>
      </PageHeading>
      {error && <Notice>{error}</Notice>}
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
        <h2 className="font-serif text-xl font-semibold text-ink">Import from a catalog export</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Upload a CSV or JSON file exported from the owner's catalog. The importer accepts common product fields such as title/name, description, category/product type, SKU, price in KES, quantity/availability, image URL, and tags. If a feed only provides availability, “in stock” maps to one unit and “out of stock” maps to zero—verify those quantities. Existing SKUs or slugs are skipped.
        </p>
        <div className="mt-4 rounded-xl bg-paper p-4 text-xs leading-5 text-muted">
          Imported products are saved as drafts and are never published automatically. Review the prices (which must already be in KES), stock, descriptions, and HTTPS image links before publishing. This first importer uses exported files; it does not scrape social sites or request provider credentials.
        </div>
        {fileName && <p className="mt-5 text-sm font-semibold text-ink">Selected file: {fileName}</p>}
      </section>

      {result && (
        <div className="mt-5">
          <Notice tone="success">
            Imported {result.imported} products as drafts. {result.skipped} duplicates were skipped.
            {result.skippedNames.length > 0 && <span className="mt-1 block text-xs">Skipped: {result.skippedNames.join(", ")}</span>}
          </Notice>
          <button type="button" onClick={reset} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-paper"><RotateCcw size={15} /> Import another file</button>
        </div>
      )}

      {loading && <div className="mt-5"><LoadingState label="Reading and validating catalog rows..." /></div>}

      {preview && (
        <section className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">Review before importing</h2>
              <p className="mt-1 text-sm text-muted">{preview.items.length} valid products · {preview.issues.length} rows need attention · {preview.totalRows} total rows</p>
            </div>
            <button type="button" onClick={() => void importProducts()} disabled={importing || preview.items.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-green disabled:opacity-50">
              <Check size={16} /> {importing ? "Importing..." : `Import ${preview.items.length} drafts`}
            </button>
          </div>
          {preview.items.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-line text-[10px] font-bold uppercase tracking-[0.12em] text-soft">
                  <tr><th className="pb-3">Product</th><th className="pb-3">SKU</th><th className="pb-3">Price</th><th className="pb-3">Stock</th><th className="pb-3">Images</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {preview.items.slice(0, 10).map((item, index) => (
                    <tr key={`${item.name}-${index}`}><td className="py-3 font-medium text-ink">{item.name}</td><td className="py-3 text-muted">{item.sku || "—"}</td><td className="py-3">{formatKes(item.priceKes)}</td><td className="py-3">{item.stockQuantity}</td><td className="py-3 text-muted">{item.images.length}</td></tr>
                  ))}
                </tbody>
              </table>
              {preview.items.length > 10 && <p className="mt-2 text-xs text-muted">Showing the first 10 of {preview.items.length} valid products.</p>}
            </div>
          )}
          {preview.issues.length > 0 && (
            <div className="mt-5 rounded-xl border border-gold/30 bg-gold-pale p-4">
              <h3 className="text-sm font-semibold text-ink">Rows not included</h3>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs text-ink">
                {preview.issues.slice(0, 50).map((issue) => <li key={`${issue.row}-${issue.message}`}>Row {issue.row}: {issue.message}</li>)}
              </ul>
              {preview.issues.length > 50 && <p className="mt-2 text-xs text-ink">Showing the first 50 issues.</p>}
            </div>
          )}
        </section>
      )}
    </>
  );
}
