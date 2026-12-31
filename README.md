# Printora — Website

A static, production-ready e-commerce website for **Printora** ([@printora.studios](https://www.instagram.com/printora.studios/)), a small Indian 3D-printing studio.

Built with plain **HTML, CSS, and vanilla JS** — no build step, no framework, no libraries. Deployed on Vercel with clean root-level URLs.

## What's included

- **Home page** (`index.html`) — announcement bar, sticky nav, animated "layer by layer" hero (CSS/SVG), radial aura and floating product chips, infinite marquee, scroll print-progress bar, shop-by-category tiles, best sellers, custom-order banner, bento-style "The Printora Way" values, founder note, FAQ accordion, Instagram section, newsletter signup, giant hover-reactive brand sign, footer.
- **Shop** (`pages/shop.html`) — category filter, sort, search, product cards with sale badges, colour swatches, wishlist, quick view.
- **Product page** (`pages/product.html`) — gallery, colour/size options, add to cart, delivery info, accordions, related products.
- **Custom Studio** (`pages/custom.html`) — custom order form that opens a pre-filled WhatsApp message (and provides an Instagram DM link). No backend required.
- **About / Contact** (`pages/about.html`, `pages/contact.html`)
- **Policy pages** — Shipping, Refund & Exchange, Privacy, Terms (templates to review/customise).
- **Cart drawer** — client-side cart saved in `localStorage`. Checkout opens a pre-filled WhatsApp order message with cart contents.
- **Dark / light theme** — sun/moon toggle in the header of every page. Choice is saved in `localStorage` (`printora-theme`), falls back to `prefers-color-scheme`, syncs across open tabs, and applies before first paint (no flash of the wrong theme). The browser `theme-color` updates to match.
- **Hover-tilted 3D brand sign** — a full-width `printora studios` sign above the footer in Inter Tight 900 italic. Tilts in 3D in response to your pointer (`rotateY` ±12°, `rotateZ` ±2°, `skewX` ±5°, `perspective: 900px`) with an offset depth backplate and pointer-following glow; rests flat when untouched, on touch devices, and under `prefers-reduced-motion`.
- **Clean URLs** — pages live in `pages/` but are served at `/about`, `/shop`, `/product`, `/custom`, `/contact`, `/shipping`, `/refund`, `/privacy`, `/terms` via `vercel.json`.
- **Editable product data** — `products.json` (with `js/products-data.js` as a fallback copy).

## How to run it

Because the site uses root-absolute paths (`/css/styles.css`, `/js/main.js`, `/shop`, etc.), use a local server — opening `index.html` directly via `file://` will not resolve those paths.

```bash
# Python (if installed)
python -m http.server 8000

# Node (if installed)
npx serve .
```

Then open `http://localhost:8000`. VS Code Live Server also works.

## How to edit

### 1. Contact details & settings (one place)
Edit **`js/config.js`**:

```js
window.PRINTORA_CONFIG = {
  brandName: "Printora",
  whatsappNumber: "919183512235", // digits only, international format (e.g. 919876543210)
  phoneDisplay: "+91 91835 12235",
  email: "printorastudios.3d@gmail.com",
  city: "India",
  freeShippingAbove: 999,
  trackingUrl: "https://www.shiprocket.in/shipment-tracking/",
  instagramUrl: "https://www.instagram.com/printora.studios/",
  // ...
};
```

This updates the footer, WhatsApp links, floating chat button, and checkout messages.

### 2. Products
Edit **`products.json`**. Each product looks like:

```json
{
  "id": "unique-id",
  "name": "Product Name",
  "category": "Desk & Organisers",
  "price": 899,
  "salePrice": 699,
  "colours": ["#F2E9DD", "#2E2E2E"],
  "colourNames": ["Ivory", "Charcoal"],
  "images": ["assets/images/your-photo.jpg"],
  "description": "Short description.",
  "tags": ["bestseller", "gift"],
  "badge": "Best Seller",
  "personalizable": false
}
```

Image paths in `products.json` are relative to `assets/` — `js/main.js` prepends `/` automatically. If you also want to keep the `file://` fallback copy in sync, regenerate it with Node:

```bash
node -e "const fs=require('fs'); const p=fs.readFileSync('products.json','utf8'); fs.writeFileSync('js/products-data.js', 'window.PRINTORA_PRODUCTS = ' + p + ';');"
```

### 3. Images
- Product/category placeholder SVGs are in `assets/images/`. Replace them with real product photos (JPG/PNG/WebP) and update `products.json` if filenames change.
- Lithophane lamp photos are in `assets/lithophane/` (`.webp`), wired to the `lithophane-lamp` product.
- Luggage tag photos are in `assets/luggage-tag/` (`.webp`), wired to the `luggage-tag` product.
- Dr Doom Mask photos are in `assets/dr-doom-mask/` (`.webp`), wired to the `dr-doom-mask` product.
- Personalised Name Keychain photos are in `assets/keychain/` (`.webp`), wired to the `name-keychain` product.
- Custom Pet ID Tag photos are in `assets/pet-tag/` (`.webp`), wired to the `pet-tag` product.
- Moon Glow Lamp photos are in `assets/moon-lamp/` (`.webp`), wired to the `moon-lamp` product.
- Minecraft Lantern photos are in `assets/minecraft-lantern/` (`.webp`), wired to the `minecraft-lantern` product (120mm H × 60mm × 60mm).
- Custom Cookie Cutter photos are in `assets/cookie-cutter/` (`.webp`), wired to the `custom-cookie-cutter` product.
- The logo is `gift.png` (used in navbar, footer, favicon). Replace it only if you have a final logo file.
- Founder photo: `assets/images/founder.jpg` is used in the "A note from the studio" section of `index.html`. Replace this file with a new web-ready image (JPG/WebP) whenever you like; camera RAW sources are ignored via `.gitignore`.

### 4. Copy & policies
- Home page copy is in `index.html`.
- Policy pages are templates in `pages/` (`shipping.html`, `refund.html`, `privacy.html`, `terms.html`) — review and customise before publishing.

### 5. Theme & styling
- All colours are CSS custom properties in `css/styles.css` (`:root` for light, `[data-theme="dark"]` for dark). Change the tokens there to restyle the whole site in both themes.
- The theme toggle logic is in `initThemeToggle()` in `js/main.js`; each HTML page has a small inline `<head>` script that sets `data-theme` before the stylesheet loads.

### 6. Payments / checkout (future)
- The checkout button currently opens a WhatsApp message with the cart contents.
- Cart logic is in `js/main.js` (`addToCart`, `getCart`, `checkoutWhatsApp`). This is structured so you can plug in Razorpay or a Shopify checkout later.

## Deploy for free

### Vercel (recommended — clean URLs included)
1. Push the folder to a GitHub repo (`main` branch).
2. Import the repo in [vercel.com](https://vercel.com/).
3. Framework preset: **Other**. No build command. Output directory: `.`
4. `vercel.json` enables `cleanUrls` and maps `/about`, `/shop`, etc. to `/pages/*.html`.

### Netlify
1. Sign up at [netlify.com](https://www.netlify.com/) and drag in the folder.
2. Because links use root-level clean URLs, add redirects for `/shop` → `/pages/shop.html`, etc. (or use Netlify's `_redirects` file) to match Vercel's behaviour.

### GitHub Pages
Works only if you adjust the absolute paths in all HTML files and `getBasePath()` in `js/main.js` for the repository subpath (e.g. `/printora_website/`), or serve from a custom domain at the root.

## Project structure

```
printora_website/
├── index.html
├── products.json              # Editable product data
├── gift.png                   # Logo (used as favicon/nav/footer)
├── vercel.json                # Clean URLs / rewrites
├── README.md
├── css/
│   └── styles.css             # Design tokens, light/dark themes, layout
├── js/
│   ├── config.js              # <-- EDIT CONTACT DETAILS HERE
│   ├── products-data.js       # Fallback product data
│   └── main.js                # Cart, products, theme toggle, brand sign
├── assets/
│   ├── images/                # Product & category SVGs/images
│   ├── lithophane/            # Lithophane lamp .webp photos
│   ├── luggage-tag/           # Luggage tag .webp photos
│   ├── dr-doom-mask/          # Dr Doom mask .webp photos
│   ├── keychain/              # Name keychain .webp photos
│   ├── pet-tag/               # Custom Pet ID Tag .webp photos
│   ├── moon-lamp/             # Moon Glow Lamp .webp photos
│   └── minecraft-lantern/     # Minecraft Lantern .webp photos
└── pages/
    ├── shop.html
    ├── product.html
    ├── custom.html
    ├── about.html
    ├── contact.html
    ├── shipping.html
    ├── refund.html
    ├── privacy.html
    └── terms.html
```

## Notes

- Prices shown are **placeholders** (INR). Update them in `products.json`.
- No real reviews, ratings, order counts, GST/registration numbers, or fake "X just purchased" popups are included.
- The "Track Order" link points to Shiprocket's tracking page placeholder. Replace with your branded tracking URL when ready.
- The newsletter form is a front-end demo (no backend). Connect it to Mailchimp/Google Forms/Netlify Forms when ready.
- The site respects `prefers-reduced-motion` for the hero animation, marquee, scroll reveals, and 3D brand sign.
