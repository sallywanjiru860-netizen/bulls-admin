export interface AdminIdentity {
  id: string;
  email: string;
  role: string;
}

export interface AdminSession {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  admin: AdminIdentity;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  sku?: string;
  priceKes: number;
  compareAtPriceKes?: number;
  stockQuantity: number;
  images: string[];
  tags: string[];
  status: "draft" | "active" | "archived";
  featured: boolean;
  createdAt: string;
}

export interface ProductInput {
  name: string;
  slug?: string;
  description: string;
  category: string;
  sku?: string;
  priceKes: number;
  compareAtPriceKes?: number;
  stockQuantity: number;
  images: string[];
  tags: string[];
  status: Product["status"];
  featured: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer: { name: string; email: string; phone: string };
  fulfillment: { method: "delivery" | "pickup"; address: string; notes: string };
  items: Array<{ name: string; quantity: number; unitPriceKes: number }>;
  subtotalKes: number;
  deliveryFeeKes: number;
  totalKes: number;
  paymentMethod: "mpesa" | "pay_on_delivery";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  status:
    | "pending_payment"
    | "confirmed"
    | "processing"
    | "ready_for_pickup"
    | "shipped"
    | "completed"
    | "cancelled"
    | "expired";
  createdAt: string;
}

export interface Storefront {
  name: string;
  description: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  announcement: string;
  deliveryFeeKes: number;
  freeDeliveryFromKes?: number;
  pickupEnabled: boolean;
  siteContent: SiteContent;
}

export interface ContentSection {
  heading: string;
  body: string;
}

export interface ContentPage {
  eyebrow: string;
  title: string;
  intro: string;
  imageUrl: string;
  sections: ContentSection[];
}

export interface SiteContent {
  branding: {
    tagline: string;
    logoUrl: string;
    primaryColor: string;
    accentColor: string;
  };
  images: {
    hero: string;
    heroImages?: string[];
    shopHero?: string;
    story: string;
    footer: string;
    footerImages?: string[];
  };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroAccent: string;
    heroEnding: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    spotlightLabel: string;
    spotlightEmptyTitle: string;
    spotlightEmptyText: string;
    categoriesEyebrow: string;
    categoriesTitle: string;
    featuredEyebrow: string;
    featuredTitle: string;
    featuredEmptyTitle: string;
    featuredEmptyText: string;
    storyEyebrow: string;
    storyTitle: string;
    storyText: string;
    storyCardTitle: string;
    storyCardText: string;
    differenceEyebrow: string;
    differenceTitle: string;
    differenceAccent: string;
    differenceItems: ContentSection[];
    closingEyebrow: string;
    closingTitle: string;
    closingAccent: string;
    closingCta: string;
    shopEyebrow: string;
    shopTitle: string;
    shopText: string;
    shopSearchText: string;
    shopCategoryText: string;
    shopLoadMore: string;
    shopSearchEmptyTitle: string;
    shopSearchEmptyText: string;
    shopCategoryEmptyTitle: string;
    shopCategoryEmptyText: string;
    shopEmptyTitle: string;
    shopEmptyText: string;
    categoriesEmptyTitle: string;
    categoriesEmptyText: string;
  };
  footer: {
    aboutText: string;
    exploreTitle: string;
    contactTitle: string;
    helpTitle: string;
    connectedTitle: string;
    connectedText: string;
    closingText: string;
  };
  pages: Record<
    "about" | "faq" | "deliveryReturns" | "privacy" | "terms" | "contact" | "categories",
    ContentPage
  >;
}

export interface DashboardSummary {
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  pendingOrders: number;
  paidSalesKes: number;
  paidOrderCount: number;
}

export interface DashboardAnalytics {
  rangeDays: number;
  customerCount: number;
  salesTrend: Array<{ date: string; salesKes: number; orderCount: number }>;
  orderStatuses: Array<{ _id: Order["status"]; count: number }>;
  topProducts: Array<{ _id: string; name: string; units: number; salesKes: number }>;
}

export interface DashboardResponse {
  summary: DashboardSummary;
  analytics: DashboardAnalytics;
}

export interface AdminCustomer {
  phone: string;
  name: string;
  email: string;
  orderCount: number;
  paidSalesKes: number;
  lastOrderAt: string;
  latestOrder: {
    orderNumber: string;
    status: Order["status"];
    paymentStatus: Order["paymentStatus"];
    totalKes: number;
  };
}

export interface CatalogPreview {
  items: ProductInput[];
  issues: Array<{ row: number; message: string }>;
  totalRows: number;
}

export interface CatalogImportResult {
  imported: number;
  skipped: number;
  skippedNames: string[];
}
