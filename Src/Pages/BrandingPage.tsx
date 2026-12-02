import { useEffect, useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, Check, Eye, ImagePlus, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../Api/adminApi";
import { LoadingState, Notice, PageHeading } from "../Components/PanelUI";
import type { ContentPage, SiteContent } from "../Types";
import { resolveAdminMediaUrl } from "../Utils/media";

type ContentPageKey = keyof SiteContent["pages"];
type HomeTextKey = Exclude<keyof SiteContent["home"], "differenceItems">;
type FooterTextKey = keyof SiteContent["footer"];
type EditorTab = "brand" | "home" | "pages" | "footer";
const storefrontPreviewUrl =
  import.meta.env.VITE_STOREFRONT_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:5173/" : "/");

const pageLabels: Record<ContentPageKey, string> = {
  about: "Our story",
  faq: "FAQs",
  deliveryReturns: "Delivery & returns",
  privacy: "Privacy",
  terms: "Terms",
  contact: "Contact",
  categories: "Categories",
};

const homeFields: Array<{ key: HomeTextKey; label: string; multiline?: boolean }> = [
  { key: "heroEyebrow", label: "Hero eyebrow" },
  { key: "heroTitle", label: "Hero heading" },
  { key: "heroAccent", label: "Highlighted heading" },
  { key: "heroEnding", label: "Heading ending" },
  { key: "heroPrimaryCta", label: "Main button" },
  { key: "heroSecondaryCta", label: "Secondary button" },
  { key: "spotlightLabel", label: "Spotlight label" },
  { key: "spotlightEmptyTitle", label: "Spotlight card heading" },
  { key: "spotlightEmptyText", label: "Spotlight card text", multiline: true },
  { key: "categoriesEyebrow", label: "Categories eyebrow" },
  { key: "categoriesTitle", label: "Categories heading" },
  { key: "featuredEyebrow", label: "Featured eyebrow" },
  { key: "featuredTitle", label: "Featured heading" },
  { key: "featuredEmptyTitle", label: "Empty collection heading" },
  { key: "featuredEmptyText", label: "Empty collection text", multiline: true },
  { key: "storyEyebrow", label: "Story banner eyebrow" },
  { key: "storyTitle", label: "Story banner heading" },
  { key: "storyText", label: "Story banner text", multiline: true },
  { key: "storyCardTitle", label: "Story side-card heading" },
  { key: "storyCardText", label: "Story side-card text", multiline: true },
  { key: "differenceEyebrow", label: "Values section eyebrow" },
  { key: "differenceTitle", label: "Values heading" },
  { key: "differenceAccent", label: "Highlighted values heading" },
  { key: "closingEyebrow", label: "Closing banner eyebrow" },
  { key: "closingTitle", label: "Closing banner heading" },
  { key: "closingAccent", label: "Highlighted closing heading" },
  { key: "closingCta", label: "Closing button" },
  { key: "shopEyebrow", label: "Shop page eyebrow" },
  { key: "shopTitle", label: "Shop page heading" },
  { key: "shopText", label: "Shop page introduction", multiline: true },
  { key: "shopSearchText", label: "Search results introduction", multiline: true },
  { key: "shopCategoryText", label: "Category results introduction ({category} is replaced automatically)", multiline: true },
  { key: "shopLoadMore", label: "Load more button" },
  { key: "shopSearchEmptyTitle", label: "Search empty-state heading" },
  { key: "shopSearchEmptyText", label: "Search empty-state text", multiline: true },
  { key: "shopCategoryEmptyTitle", label: "Category empty-state heading" },
  { key: "shopCategoryEmptyText", label: "Category empty-state text", multiline: true },
  { key: "shopEmptyTitle", label: "Shop empty-state heading" },
  { key: "shopEmptyText", label: "Shop empty-state text", multiline: true },
  { key: "categoriesEmptyTitle", label: "Categories empty-state heading" },
  { key: "categoriesEmptyText", label: "Categories empty-state text", multiline: true },
];

const footerFields: Array<{ key: FooterTextKey; label: string; multiline?: boolean }> = [
  { key: "aboutText", label: "Footer introduction", multiline: true },
  { key: "exploreTitle", label: "Explore column heading" },
  { key: "contactTitle", label: "Contact column heading" },
  { key: "helpTitle", label: "Help column heading" },
  { key: "connectedTitle", label: "Stay connected heading" },
  { key: "connectedText", label: "Stay connected text", multiline: true },
  { key: "closingText", label: "Footer closing line" },
];

function TextEditor({
  label,
  value,
  onChange,
  multiline = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  maxLength?: number;
}) {
  const classes = "admin-input";
  return (
    <label className="block text-xs font-semibold text-muted">
      {label}
      {multiline ? (
        <textarea
          rows={3}
          maxLength={maxLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${classes} resize-y`}
        />
      ) : (
        <input
          maxLength={maxLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={classes}
        />
      )}
    </label>
  );
}

function ImageEditor({
  label,
  value,
  token,
  onChange,
}: {
  label: string;
  value: string;
  token: string;
  onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image files must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const { url } = await adminApi.uploadMedia(token, file);
      onChange(url);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-cream p-4">
      <label className="block text-xs font-semibold text-ink">{label}</label>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white">
          {value ? (
            <img src={resolveAdminMediaUrl(value)} alt={`${label} preview`} className="size-full object-contain" />
          ) : (
            <ImagePlus className="text-soft" size={23} />
          )}
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="block text-[11px] font-medium text-muted">Paste an HTTPS image URL or upload a file</label>
          <input
            type="url"
            value={value.startsWith("/api/media/") ? "" : value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://example.com/image.jpg"
            className="admin-input"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-paper">
              <ImagePlus size={14} /> {uploading ? "Uploading..." : "Choose image"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => void upload(event)}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            {value && (
              <button type="button" onClick={() => onChange("")} className="text-xs font-semibold text-danger hover:underline">
                Remove image
              </button>
            )}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-soft">PNG, JPEG, or WebP; maximum 5 MB. Uploaded images are stored in the shop database.</p>
          {value.startsWith("/api/media/") && <p className="mt-1 break-all text-[10px] text-green">Saved image URL: {value}</p>}
          {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function ImageGalleryEditor({
  label,
  images,
  token,
  onChange,
}: {
  label: string;
  images: string[];
  token: string;
  onChange: (images: string[]) => void;
}) {
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const galleryInputId = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  function addImageUrl() {
    const value = url.trim();
    const uploadedMediaPath = /^\/api\/media\/[a-f\d]{24}$/i.test(value);
    let isHttpsUrl = false;
    try {
      isHttpsUrl = new URL(value).protocol === "https:";
    } catch {
      isHttpsUrl = false;
    }

    if (!uploadedMediaPath && !isHttpsUrl) {
      setError("Enter a valid HTTPS image URL.");
      return;
    }
    if (images.length >= 12) {
      setError(`${label} can have up to 12 images.`);
      return;
    }
    onChange([...images, value]);
    setUrl("");
    setError("");
  }

  async function uploadImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    if (images.length + files.length > 12) {
      setError(`${label} can have up to 12 images.`);
      return;
    }
    const invalidFile = files.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024,
    );
    if (invalidFile) {
      setError("Choose PNG, JPEG, or WebP images no larger than 5 MB each.");
      return;
    }

    setUploading(true);
    setError("");
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        const result = await adminApi.uploadMedia(token, file);
        uploaded.push(result.url);
        onChange([...images, ...uploaded]);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
            : `The ${label.toLowerCase()} images could not be uploaded.`,
      );
    } finally {
      setUploading(false);
    }
  }

  function moveImage(index: number, offset: -1 | 1) {
    const destination = index + offset;
    if (destination < 0 || destination >= images.length) return;
    const reordered = [...images];
    [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
    onChange(reordered);
  }

  return (
    <section className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{label} images</h3>
          <p className="mt-1 text-xs text-muted">Add up to 12 images for the {label.toLowerCase()}. Select several in the file picker, or use this button again to add images one at a time.</p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted">{images.length}/12 images</span>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-xs font-semibold text-ink hover:bg-paper">
          <ImagePlus size={15} /> {uploading ? "Uploading..." : images.length ? "Add more images" : "Choose images"}
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => void uploadImages(event)}
            disabled={uploading || images.length >= 12}
            className="sr-only"
          />
        </label>
        <div className="flex min-w-[240px] flex-1 gap-2">
          <label className="sr-only" htmlFor={`${galleryInputId}-image-url`}>HTTPS {label.toLowerCase()} image URL</label>
          <input
            id={`${galleryInputId}-image-url`}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste an HTTPS image URL"
            className="admin-input"
            disabled={images.length >= 12}
          />
          <button
            type="button"
            onClick={addImageUrl}
            disabled={images.length >= 12 || !url.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink px-3 text-xs font-semibold text-white hover:bg-green disabled:opacity-50"
          >
            <Plus size={14} /> Add URL
          </button>
        </div>
      </div>
      {images.length > 0 ? (
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <li className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white p-2" key={`${image}-${index}`}>
              <img
                src={resolveAdminMediaUrl(image)}
                alt={`${label} slide ${index + 1}`}
                className="size-16 shrink-0 rounded-lg bg-cream object-cover"
              />
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">Slide {index + 1}</span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${label.toLowerCase()} slide ${index + 1} up`}
                  onClick={() => moveImage(index, -1)}
                  disabled={index === 0}
                  className="grid size-8 place-items-center rounded-lg text-muted hover:bg-paper disabled:opacity-30"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${label.toLowerCase()} slide ${index + 1} down`}
                  onClick={() => moveImage(index, 1)}
                  disabled={index === images.length - 1}
                  className="grid size-8 place-items-center rounded-lg text-muted hover:bg-paper disabled:opacity-30"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${label.toLowerCase()} slide ${index + 1}`}
                  onClick={() => onChange(images.filter((_, imageIndex) => imageIndex !== index))}
                  className="grid size-8 place-items-center rounded-lg text-danger hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-0 mt-4 rounded-lg border border-dashed border-line bg-white/70 p-4 text-xs text-muted">
          No {label.toLowerCase()} images yet. The storefront will use its built-in background until you add images.
        </p>
      )}
      {error && <p role="alert" className="mb-0 mt-3 text-xs text-danger">{error}</p>}
      <p className="mb-0 mt-3 text-[10px] leading-4 text-soft">Upload PNG, JPEG, or WebP files up to 5 MB each, or add an HTTPS URL.</p>
    </section>
  );
}

export function BrandingPage({
  token,
  onLogoChange,
}: {
  token: string;
  onLogoChange: (value: string) => void;
}) {
  const [storeName, setStoreName] = useState("");
  const [content, setContent] = useState<SiteContent | null>(null);
  const [savedContent, setSavedContent] = useState<{ storeName: string; content: SiteContent } | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>("brand");
  const [selectedPage, setSelectedPage] = useState<ContentPageKey>("about");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    adminApi.storefront(token)
      .then(({ storefront }) => {
        if (!active) return;
        setStoreName(storefront.name);
        const normalizedContent = {
          ...storefront.siteContent,
          images: {
            ...storefront.siteContent.images,
            shopHero: storefront.siteContent.images.shopHero ?? "",
            heroImages: storefront.siteContent.images.heroImages?.length
              ? storefront.siteContent.images.heroImages
              : storefront.siteContent.images.hero
                ? [storefront.siteContent.images.hero]
                : [],
            footerImages: storefront.siteContent.images.footerImages?.length
              ? storefront.siteContent.images.footerImages
              : storefront.siteContent.images.footer
                ? [storefront.siteContent.images.footer]
                : [],
          },
        };
        setContent(normalizedContent);
        setSavedContent({ storeName: storefront.name, content: normalizedContent });
        onLogoChange(storefront.siteContent.branding.logoUrl);
        setError("");
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Site content could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onLogoChange, token]);

  function updateBranding<K extends keyof SiteContent["branding"]>(
    key: K,
    value: SiteContent["branding"][K],
  ) {
    setContent((current) => current
      ? { ...current, branding: { ...current.branding, [key]: value } }
      : current);
  }

  function updateImages<K extends keyof SiteContent["images"]>(
    key: K,
    value: SiteContent["images"][K],
  ) {
    setContent((current) => current
      ? { ...current, images: { ...current.images, [key]: value } }
      : current);
  }

  function updateHeroImages(images: string[]) {
    setContent((current) => current
      ? {
          ...current,
          images: {
            ...current.images,
            heroImages: images,
            hero: images[0] ?? "",
          },
        }
      : current);
  }

  function updateFooterImages(images: string[]) {
    setContent((current) => current
      ? {
          ...current,
          images: {
            ...current.images,
            footerImages: images,
            footer: images[0] ?? "",
          },
        }
      : current);
  }

  function updateHome(key: HomeTextKey, value: string) {
    setContent((current) => current
      ? { ...current, home: { ...current.home, [key]: value } }
      : current);
  }

  function updateFooter(key: FooterTextKey, value: string) {
    setContent((current) => current
      ? { ...current, footer: { ...current.footer, [key]: value } }
      : current);
  }

  function updatePage(update: (page: ContentPage) => ContentPage) {
    setContent((current) => current
      ? { ...current, pages: { ...current.pages, [selectedPage]: update(current.pages[selectedPage]) } }
      : current);
  }

  async function save() {
    if (!content) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { storefront } = await adminApi.updateStorefront(token, {
        name: storeName.trim(),
        siteContent: content,
      });
      setStoreName(storefront.name);
      setContent(storefront.siteContent);
      setSavedContent({ storeName: storefront.name, content: storefront.siteContent });
      onLogoChange(storefront.siteContent.branding.logoUrl);
      setNotice("Your site branding and content are saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Site content could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading site content..." />;
  const hasUnsavedChanges = Boolean(
    content &&
    savedContent &&
    (storeName !== savedContent.storeName ||
      JSON.stringify(content) !== JSON.stringify(savedContent.content)),
  );

  function discardChanges() {
    if (!savedContent || !window.confirm("Discard your unsaved website changes?")) return;
    setStoreName(savedContent.storeName);
    setContent(savedContent.content);
    setError("");
    setNotice("Unsaved changes were discarded.");
  }

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: "brand", label: "Brand & images" },
    { id: "home", label: "Homepage" },
    { id: "pages", label: "Pages" },
    { id: "footer", label: "Footer" },
  ];

  return (
    <>
      <PageHeading eyebrow="Your brand, your voice" title="Site branding & content">
        <div className="flex flex-wrap items-center gap-2">
          {hasUnsavedChanges && <span role="status" className="px-2 text-xs font-semibold text-ink">Unsaved changes</span>}
          {hasUnsavedChanges && <button type="button" onClick={discardChanges} className="rounded-xl border border-line bg-white px-3 py-3 text-sm font-semibold text-ink hover:bg-paper">Discard</button>}
          <a href={storefrontPreviewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink hover:bg-paper">
            <Eye size={16} /> View live site
          </a>
          <button type="button" onClick={() => void save()} disabled={saving || !content || !hasUnsavedChanges} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-green disabled:opacity-60">
            <Check size={16} /> {saving ? "Saving..." : hasUnsavedChanges ? "Save site changes" : "All changes saved"}
          </button>
        </div>
      </PageHeading>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      {content && (
        <>
          <div className="mb-6 flex gap-2 overflow-x-auto border-b border-line pb-3">
            {tabs.map((tab) => (
              <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold ${activeTab === tab.id ? "bg-gold-pale text-ink" : "text-muted hover:bg-white"}`}>
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "brand" && (
            <section className="grid gap-5">
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
                <h2 className="font-serif text-xl font-semibold text-ink">Boutique identity</h2>
                <p className="mt-1 text-sm text-muted">Set the name and visual identity used throughout the storefront.</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <TextEditor label="Boutique name" value={storeName} onChange={setStoreName} />
                  <TextEditor label="Brand tagline" value={content.branding.tagline} onChange={(value) => updateBranding("tagline", value)} />
                  <label className="text-xs font-semibold text-muted">Primary brand color<input type="color" value={content.branding.primaryColor} onChange={(event) => updateBranding("primaryColor", event.target.value)} className="admin-input h-12 cursor-pointer p-1" /><span className="mt-1 block font-normal text-soft">Used for the brand name and main theme.</span></label>
                  <label className="text-xs font-semibold text-muted">Accent color<input type="color" value={content.branding.accentColor} onChange={(event) => updateBranding("accentColor", event.target.value)} className="admin-input h-12 cursor-pointer p-1" /><span className="mt-1 block font-normal text-soft">Used for buttons and highlighted details.</span></label>
                </div>
              </div>
              <ImageEditor label="Boutique logo" value={content.branding.logoUrl} token={token} onChange={(value) => updateBranding("logoUrl", value)} />
              <ImageGalleryEditor
                label="Homepage hero"
                images={content.images.heroImages ?? (content.images.hero ? [content.images.hero] : [])}
                token={token}
                onChange={updateHeroImages}
              />
              <ImageEditor label="Shop page hero image" value={content.images.shopHero ?? ""} token={token} onChange={(value) => updateImages("shopHero", value)} />
              <ImageEditor label="Homepage story banner image" value={content.images.story} token={token} onChange={(value) => updateImages("story", value)} />
              <ImageGalleryEditor
                label="Footer background"
                images={content.images.footerImages ?? (content.images.footer ? [content.images.footer] : [])}
                token={token}
                onChange={updateFooterImages}
              />
            </section>
          )}

          {activeTab === "home" && (
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
              <p className="mb-5 text-sm text-muted">Edit the home and shop page headings, calls to action, and section copy. Keep the hero title, accent, and ending short enough to fit on small screens.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {homeFields.map(({ key, label, multiline }) => (
                  <TextEditor key={key} label={label} value={content.home[key]} multiline={multiline} onChange={(value) => updateHome(key, value)} />
                ))}
              </div>
              <div className="mt-8 border-t border-line pt-6">
                <h3 className="font-serif text-lg font-semibold text-ink">Why shop with us</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {content.home.differenceItems.map((item, index) => (
                    <div className="grid gap-3 rounded-xl bg-cream p-4" key={index}>
                      <TextEditor label={`Benefit ${index + 1} heading`} value={item.heading} onChange={(value) => setContent((current) => current ? { ...current, home: { ...current.home, differenceItems: current.home.differenceItems.map((entry, itemIndex) => itemIndex === index ? { ...entry, heading: value } : entry) } } : current)} />
                      <TextEditor label="Description" value={item.body} multiline onChange={(value) => setContent((current) => current ? { ...current, home: { ...current.home, differenceItems: current.home.differenceItems.map((entry, itemIndex) => itemIndex === index ? { ...entry, body: value } : entry) } } : current)} />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeTab === "pages" && (
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
              <label className="block max-w-sm text-xs font-semibold text-muted">
                Page to edit
                <select value={selectedPage} onChange={(event) => setSelectedPage(event.target.value as ContentPageKey)} className="admin-input">
                  {Object.entries(pageLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <TextEditor label="Eyebrow" value={content.pages[selectedPage].eyebrow} onChange={(value) => updatePage((page) => ({ ...page, eyebrow: value }))} />
                <TextEditor label="Page title" value={content.pages[selectedPage].title} onChange={(value) => updatePage((page) => ({ ...page, title: value }))} />
                <div className="sm:col-span-2"><TextEditor label="Introduction" value={content.pages[selectedPage].intro} multiline onChange={(value) => updatePage((page) => ({ ...page, intro: value }))} /></div>
              </div>
              <div className="mt-5">
                <ImageEditor label="Page cover image (optional)" value={content.pages[selectedPage].imageUrl} token={token} onChange={(value) => updatePage((page) => ({ ...page, imageUrl: value }))} />
              </div>
              <div className="mt-7 border-t border-line pt-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div><h3 className="font-serif text-lg font-semibold text-ink">Page sections</h3><p className="mt-1 text-xs text-muted">FAQ sections become expandable questions. Other sections appear as content cards.</p></div>
                  <button type="button" onClick={() => updatePage((page) => ({ ...page, sections: [...page.sections, { heading: "New section", body: "" }] }))} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-paper"><Plus size={14} /> Add</button>
                </div>
                <div className="grid gap-4">
                  {content.pages[selectedPage].sections.map((section, index) => (
                    <div key={index} className="rounded-xl bg-cream p-4">
                      <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[0.15em] text-soft">Section {index + 1}</span><button type="button" aria-label={`Remove section ${index + 1}`} onClick={() => updatePage((page) => ({ ...page, sections: page.sections.filter((_, itemIndex) => itemIndex !== index) }))} className="rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger"><Trash2 size={15} /></button></div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <TextEditor label={selectedPage === "faq" ? "Question" : "Heading"} value={section.heading} onChange={(value) => updatePage((page) => ({ ...page, sections: page.sections.map((entry, itemIndex) => itemIndex === index ? { ...entry, heading: value } : entry) }))} />
                        <TextEditor label={selectedPage === "faq" ? "Answer" : "Body"} value={section.body} multiline onChange={(value) => updatePage((page) => ({ ...page, sections: page.sections.map((entry, itemIndex) => itemIndex === index ? { ...entry, body: value } : entry) }))} />
                      </div>
                    </div>
                  ))}
                  {content.pages[selectedPage].sections.length === 0 && <p className="rounded-xl bg-cream p-5 text-sm text-muted">No content sections yet. Use Add to create one.</p>}
                </div>
              </div>
            </section>
          )}

          {activeTab === "footer" && (
            <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
              <p className="mb-5 text-sm text-muted">Update the shared footer copy. Contact details and help links use your store settings and existing site pages.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {footerFields.map(({ key, label, multiline }) => (
                  <TextEditor key={key} label={label} value={content.footer[key]} multiline={multiline} onChange={(value) => updateFooter(key, value)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
