import { useCallback, useEffect, useState } from "react";
import { AdminShell, type AdminSection } from "./Components/AdminShell";
import { AuthScreen } from "./Components/AuthScreen";
import { AnalyticsPage } from "./Pages/AnalyticsPage";
import { BrandingPage } from "./Pages/BrandingPage";
import { CatalogPage } from "./Pages/CatalogPage";
import { CustomersPage } from "./Pages/CustomersPage";
import { DashboardPage } from "./Pages/DashboardPage";
import { InventoryPage } from "./Pages/InventoryPage";
import { OrdersPage } from "./Pages/OrdersPage";
import { ProductsPage } from "./Pages/ProductsPage";
import { StorefrontPage } from "./Pages/StorefrontPage";
import { adminApi } from "./Api/adminApi";
import type { AdminIdentity, AdminSession } from "./Types";
import { resolveAdminMediaUrl } from "./Utils/media";

const tokenStorageKey = "boutique-admin-token";

function roundedFaviconDataUrl(image: HTMLImageElement): string | null {
  const size = 64;
  const radius = 14;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.beginPath();
  context.moveTo(radius, 0);
  context.arcTo(size, 0, size, size, radius);
  context.arcTo(size, size, 0, size, radius);
  context.arcTo(0, size, 0, 0, radius);
  context.arcTo(0, 0, size, 0, radius);
  context.closePath();
  context.clip();

  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
  return canvas.toDataURL("image/png");
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenStorageKey));
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoError, setLogoError] = useState("");
  const [checkingSession, setCheckingSession] = useState(Boolean(token));
  const [sessionNotice, setSessionNotice] = useState("");
  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");

  useEffect(() => {
    if (!logoUrl) return;
    const favicon = document.querySelector<HTMLLinkElement>("#admin-favicon");
    if (!favicon) return;

    let active = true;
    const imageUrl = resolveAdminMediaUrl(logoUrl);
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!active) return;
      try {
        favicon.href = roundedFaviconDataUrl(image) ?? imageUrl;
      } catch {
        favicon.href = imageUrl;
      }
    };
    image.onerror = () => {
      if (active) favicon.href = imageUrl;
    };
    image.src = imageUrl;

    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [logoUrl]);

  useEffect(() => {
    if (!token) {
      setAdmin(null);
      setCheckingSession(false);
      return;
    }
    let active = true;
    setCheckingSession(true);
    adminApi.me(token)
      .then(({ admin: identity }) => {
        if (active) setAdmin(identity);
      })
      .catch((error: unknown) => {
        if (!active) return;
        sessionStorage.removeItem(tokenStorageKey);
        setToken(null);
        setAdmin(null);
        setSessionNotice(error instanceof Error ? error.message : "Your session has expired. Sign in again.");
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token) {
      setLogoUrl("");
      setLogoError("");
      return;
    }
    let active = true;
    adminApi.storefront(token)
      .then(({ storefront }) => {
        if (!active) return;
        setLogoUrl(storefront.siteContent.branding.logoUrl);
        setLogoError("");
      })
      .catch((error: unknown) => {
        if (active) {
          setLogoError(error instanceof Error ? error.message : "The shop logo could not be loaded.");
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleLogoChange = useCallback((value: string) => {
    setLogoUrl(value);
    setLogoError("");
  }, []);
  const handleLogoImageError = useCallback(() => {
    setLogoError("The configured logo image could not be loaded.");
  }, []);

  function handleAuthenticated(session: AdminSession) {
    sessionStorage.setItem(tokenStorageKey, session.accessToken);
    setSessionNotice("");
    setAdmin(session.admin);
    setToken(session.accessToken);
  }

  function signOut() {
    sessionStorage.removeItem(tokenStorageKey);
    setToken(null);
    setAdmin(null);
    setActiveSection("dashboard");
  }

  if (checkingSession) {
    return <main className="grid min-h-screen place-items-center bg-paper text-sm text-muted">Verifying your session...</main>;
  }
  if (!token || !admin) return <AuthScreen onAuthenticated={handleAuthenticated} notice={sessionNotice} />;

  let page;
  switch (activeSection) {
    case "analytics":
      page = <AnalyticsPage token={token} />;
      break;
    case "customers":
      page = <CustomersPage token={token} />;
      break;
    case "products":
      page = <ProductsPage token={token} />;
      break;
    case "inventory":
      page = <InventoryPage token={token} />;
      break;
    case "catalog":
      page = <CatalogPage token={token} />;
      break;
    case "orders":
      page = <OrdersPage token={token} />;
      break;
    case "storefront":
      page = <StorefrontPage token={token} />;
      break;
    case "content":
      page = <BrandingPage token={token} onLogoChange={handleLogoChange} />;
      break;
    default:
      page = <DashboardPage token={token} onNavigate={setActiveSection} />;
  }

  return (
    <AdminShell
      admin={admin}
      active={activeSection}
      logoUrl={logoUrl}
      logoError={logoError}
      onLogoImageError={handleLogoImageError}
      onNavigate={setActiveSection}
      onSignOut={signOut}
    >
      {page}
    </AdminShell>
  );
}