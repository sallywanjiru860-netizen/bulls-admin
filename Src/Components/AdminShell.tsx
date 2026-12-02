import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  Paintbrush,
  Settings2,
  Sparkles,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AdminIdentity } from "../Types";
import { resolveAdminMediaUrl } from "../Utils/media";

export type AdminSection =
  | "dashboard"
  | "analytics"
  | "orders"
  | "customers"
  | "products"
  | "inventory"
  | "catalog"
  | "content"
  | "storefront";

const navigationGroups: Array<{
  label: string;
  items: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    label: "Workspace",
    items: [
      { id: "dashboard", label: "Overview", icon: LayoutDashboard },
      { id: "analytics", label: "Analytics", icon: BarChart3 },
      { id: "orders", label: "Orders", icon: ClipboardList },
      { id: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Catalog",
    items: [
      { id: "products", label: "Products", icon: Boxes },
      { id: "inventory", label: "Inventory", icon: Warehouse },
      { id: "catalog", label: "Import catalog", icon: Download },
    ],
  },
  {
    label: "Website",
    items: [
      { id: "content", label: "Brand, content & images", icon: Paintbrush },
      { id: "storefront", label: "Storefront settings", icon: Settings2 },
    ],
  },
];

const storefrontUrl =
  import.meta.env.VITE_STOREFRONT_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:5173/" : "/");

function BrandMark({
  logoUrl,
  compact = false,
  onImageError,
}: {
  logoUrl: string;
  compact?: boolean;
  onImageError: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const hasLogo = Boolean(logoUrl) && !imageFailed;

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-2xl ${
        compact ? "size-10" : "size-11"
      } ${hasLogo ? "bg-white" : "bg-ink text-gold-bright"}`}
    >
      {hasLogo ? (
        <img
          src={resolveAdminMediaUrl(logoUrl)}
          alt="Boutique logo"
          className="size-full rounded-xl object-contain p-1.5"
          onError={() => {
            setImageFailed(true);
            onImageError();
          }}
        />
      ) : (
        <Sparkles size={compact ? 20 : 21} />
      )}
    </span>
  );
}

export function AdminShell({
  admin,
  active,
  logoUrl,
  logoError,
  onNavigate,
  onSignOut,
  onLogoImageError,
  children,
}: {
  admin: AdminIdentity;
  active: AdminSection;
  logoUrl: string;
  logoError: string;
  onNavigate: (section: AdminSection) => void;
  onSignOut: () => void;
  onLogoImageError: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("boutique-admin-sidebar-collapsed") === "true",
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Workspace: true,
    Catalog: true,
    Website: true,
  });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileCloseButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSidebarRef = useRef<HTMLElement>(null);
  const currentGroup = navigationGroups.find((group) => group.items.some((item) => item.id === active));
  const currentItem = currentGroup?.items.find((item) => item.id === active);

  useEffect(() => {
    localStorage.setItem("boutique-admin-sidebar-collapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    if (!currentGroup) return;
    setOpenGroups((current) => ({ ...current, [currentGroup.label]: true }));
  }, [currentGroup]);

  useEffect(() => {
    if (!mobileOpen) return;
    mobileCloseButtonRef.current?.focus();
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = mobileSidebarRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", handleDialogKeys);
    return () => {
      window.removeEventListener("keydown", handleDialogKeys);
      menuButtonRef.current?.focus();
    };
  }, [mobileOpen]);

  function navigate(section: AdminSection) {
    onNavigate(section);
    setMobileOpen(false);
  }

  function renderNavigation(isCollapsed: boolean, instance: "desktop" | "mobile") {
    return (
      <nav aria-label="Admin navigation" className="space-y-5">
        {navigationGroups.map((group) => {
          const expanded = isCollapsed || openGroups[group.label] !== false;
          const groupId = `admin-nav-${instance}-${group.label.toLowerCase()}`;
          return (
            <section key={group.label}>
              {!isCollapsed && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={groupId}
                  onClick={() => setOpenGroups((current) => ({ ...current, [group.label]: !expanded }))}
                  className="flex w-full items-center justify-between px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-soft hover:text-muted"
                >
                  {group.label}
                  <ChevronDown size={14} className={`transition-transform ${expanded ? "" : "-rotate-90"}`} />
                </button>
              )}
              {expanded && (
                <div id={groupId} className="space-y-1">
                  {group.items.map(({ id, label, icon: Icon }) => {
                    const selected = active === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-label={label}
                        aria-current={selected ? "page" : undefined}
                        title={isCollapsed ? label : undefined}
                        onClick={() => navigate(id)}
                        className={`group/nav relative flex w-full items-center rounded-xl text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green ${
                          isCollapsed ? "justify-center px-2 py-2" : "gap-3 px-3 py-2"
                        } ${
                          selected
                            ? "bg-gold-pale text-ink shadow-sm shadow-ink/5"
                            : "text-muted hover:bg-white hover:text-ink"
                        }`}
                      >
                        {selected && <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-ink" />}
                        <span className={`grid size-9 shrink-0 place-items-center rounded-lg transition ${selected ? "bg-ink text-gold-bright" : "text-muted group-hover/nav:bg-gold-pale group-hover/nav:text-ink"}`}>
                          <Icon size={18} strokeWidth={1.8} />
                        </span>
                        {!isCollapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
                        {selected && !isCollapsed && <span aria-hidden="true" className="size-1.5 rounded-full bg-green" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </nav>
    );
  }

  function storefrontLink(isCollapsed: boolean) {
    return (
      <a
        href={storefrontUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="View storefront"
        title={isCollapsed ? "View storefront" : undefined}
        className={`flex items-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-gold-bright transition hover:bg-white/10 ${
          isCollapsed ? "justify-center p-2.5" : "justify-between gap-2 px-3 py-3"
        }`}
      >
        {isCollapsed ? <ArrowUpRight size={17} /> : <>View storefront <ArrowUpRight size={14} /></>}
      </a>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-cream py-5 transition-[width,padding] duration-200 lg:flex ${collapsed ? "w-[76px] px-2.5" : "w-64 px-5"}`}>
        <div className={`mb-5 flex items-center ${collapsed ? "justify-center" : "gap-3 px-2"}`}>
          <BrandMark key={logoUrl} logoUrl={logoUrl} compact={collapsed} onImageError={onLogoImageError} />
          {!collapsed && <span>
            <strong className="block font-serif text-lg leading-tight text-ink">The Edit</strong>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Boutique admin</span>
          </span>}
        </div>
        <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={`mb-5 flex items-center rounded-lg py-2 text-xs font-semibold text-muted transition hover:bg-white hover:text-ink ${collapsed ? "justify-center" : "gap-2 px-3"}`}>
          {collapsed ? <ChevronRight size={17} /> : <><ChevronLeft size={16} /> Collapse sidebar</>}
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {renderNavigation(collapsed, "desktop")}
        </div>
        <div className={`mt-4 rounded-2xl bg-ink text-white ${collapsed ? "p-2" : "p-4"}`}>
          {!collapsed && <p className="mb-3 text-xs font-semibold text-white/80">Your shop, in good hands.</p>}
          {storefrontLink(collapsed)}
        </div>
      </aside>

      <div className={`transition-[padding] duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-64"}`}>
        <header className="sticky top-3 z-20 mx-3 mt-3 rounded-2xl border border-line bg-cream/95 px-4 py-3 shadow-sm backdrop-blur lg:mx-5 lg:px-8 lg:py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button ref={menuButtonRef} type="button" onClick={() => setMobileOpen(true)} aria-label="Open admin navigation" aria-expanded={mobileOpen} aria-controls="admin-mobile-sidebar" className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink hover:bg-paper lg:hidden">
                <Menu size={19} />
              </button>
              <BrandMark key={logoUrl} logoUrl={logoUrl} compact onImageError={onLogoImageError} />
              <div className="min-w-0">
                <div className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-soft lg:block">{currentGroup?.label ?? "Workspace"}</div>
                <div className="truncate text-sm font-semibold text-ink">{currentItem?.label ?? "Overview"}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden max-w-56 truncate text-xs font-medium text-muted sm:inline">Signed in as <span className="font-semibold text-ink">{admin.email}</span></span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold text-ink hover:bg-paper"
              >
                <LogOut size={15} /> Sign out
              </button>
            </div>
          </div>
        </header>
        {logoError && (
          <p role="status" className="border-b border-line bg-red-50 px-4 py-2 text-xs text-danger lg:px-8">
            The shop logo could not be loaded: {logoError}
          </p>
        )}
        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">{children}</main>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation">
          <button type="button" tabIndex={-1} aria-label="Close admin navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" />
          <aside id="admin-mobile-sidebar" ref={mobileSidebarRef} className="relative flex h-full w-[min(20rem,88vw)] flex-col border-r border-line bg-cream px-5 py-5 shadow-2xl">
            <div className="mb-7 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BrandMark key={logoUrl} logoUrl={logoUrl} compact onImageError={onLogoImageError} />
                <span><strong className="block font-serif text-lg leading-tight text-ink">The Edit</strong><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Boutique admin</span></span>
              </div>
              <button ref={mobileCloseButtonRef} type="button" onClick={() => setMobileOpen(false)} aria-label="Close admin navigation" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink"><X size={18} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{renderNavigation(false, "mobile")}</div>
            <div className="mt-5 rounded-2xl bg-ink p-4 text-white">
              <p className="mb-3 text-xs font-semibold text-white/80">Your shop, in good hands.</p>
              {storefrontLink(false)}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
