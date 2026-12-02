# Boutique admin

The admin app is a separate React and Tailwind workspace for managing the boutique backend.

## Development

From this directory, install dependencies and run:

```sh
npm install
npm run dev
```

The Vite server runs at `http://127.0.0.1:5174` and proxies `/api` requests to the backend at `http://localhost:5000`.

The admin includes sales trends and best sellers, searchable customer/order history, low-stock filters and atomic stock adjustments, product management, and a CSV/JSON catalog importer. Catalog files are previewed before import; valid products are created as drafts and duplicate SKUs/slugs are skipped. Prices in catalog files must already be in KES.

The sidebar groups work areas, can collapse to an icon rail on desktop (with the preference remembered), and opens as a keyboard-dismissable navigation drawer on mobile.

The **Brand & content** section manages the boutique name, logo, brand colors, tagline, homepage and footer copy, and content/images for the informational pages. It also links to the live storefront for preview. Images can be pasted as HTTPS URLs or uploaded as PNG, JPEG, or WebP files up to 5 MB. Uploads are stored in MongoDB GridFS by the backend.

The generic catalog importer supports CSV and JSON files exported from a catalog provider. It does not scrape social sites or fetch arbitrary URLs. A direct Meta, Instagram Shop, TikTok Shop, or supplier API integration should be added as a provider-specific adapter once the owner identifies the source.

## First admin account

The first account is created through the backend's one-time registration flow. Start the backend admin CLI, choose **Generate initial registration code**, then enter the code on the admin sign-in screen. The registration code expires after 30 minutes and can only be used once. After initial setup, registration is closed; create or manage further admin accounts through the backend admin CLI.

## Production API

The production build is configured to use `https://bulls-backend-af0m.onrender.com` for the API and `https://bulls-empire.pxxl.click` for the storefront. Vite reads these from `.env.production` at build time. If either deployment URL changes, update that file or set `VITE_API_BASE_URL` and `VITE_STOREFRONT_URL` in the admin host's build environment, then rebuild and redeploy.

The backend must allow the exact admin origin (`https://bulls-admin.pxxl.click`) in `FRONTEND_ORIGINS`. The backend's built-in default includes it; if the backend deployment sets `FRONTEND_ORIGINS` explicitly, add the admin origin to that comma-separated value and redeploy the backend.