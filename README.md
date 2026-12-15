# Printora — Website

A static, production-ready e-commerce website for **Printora** ([@printora.studios](https://www.instagram.com/printora.studios/)), a small Indian 3D-printing studio.

Built with plain **HTML, CSS, and vanilla JS** (no build step). It runs by opening `index.html` and can be deployed for free on Netlify, Vercel, or GitHub Pages.

## What's included

- **Home page** (`index.html`) — announcement bar, sticky nav, animated "layer by layer" hero (CSS/SVG), scroll print-progress bar, shop-by-category tiles, best sellers, custom-order banner, "The Printora Way" values, founder note, FAQ accordion, Instagram section, newsletter signup, footer.
- **Shop** (`pages/shop.html`) — category filter, sort, search, product cards with sale badges, colour swatches, wishlist, quick view.
- **Product page** (`pages/product.html`) — gallery, colour/size options, add to cart, delivery info, accordions, related products.
- **Custom Studio** (`pages/custom.html`) — custom order form that opens a pre-filled WhatsApp message (and provides an Instagram DM link). No backend required.
- **About / Contact** (`pages/about.html`, `pages/contact.html`)
- **Policy pages** — Shipping, Refund & Exchange, Privacy, Terms (templates to review/customise).
- **Cart drawer** — client-side cart saved in `localStorage`. Checkout opens a pre-filled WhatsApp order message with cart contents.
- **Editable product data** — `products.json` (and a `js/products-data.js` fallback for `file://` opening).

## How to run it

### Option A: Just open it (simplest)
1. Double-click `index.html`.
2. The site works in `file://` mode. Product data falls back to `js/products-data.js` automatically.

### Option B: Run a local server (recommended for development)
Using VS Code Live Server, or any static server:

```bash
# Python (if installed)
python -m http.server 8000

# Node (if installed)
npx serve .
```

Then open `http://localhost:8000`.

## How to edit

### 1. Contact details & settings (one place)
Edit **`js/config.js`**:

```js
window.PRINTORA_CONFIG = {
  whatsappNumber: "91XXXXXXXXXX", // digits only, international format (e.g. 919876543210)
  phoneDisplay: "+91 XXXXX XXXXX",
  email: "hello@printora.studio",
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

**Important (file:// mode):** if you open `index.html` directly without a local server, also keep `js/products-data.js` in sync. You can regenerate it with Node:

```bash
node -e "const fs=require('fs'); const p=fs.readFileSync('products.json','utf8'); fs.writeFileSync('js/products-data.js', 'window.PRINTORA_PRODUCTS = ' + p + ';');"
```

(When deployed on a real server, `products.json` is fetched directly.)

### 3. Images
- Product/category images are in `assets/images/` as **SVG placeholders**. Replace them with real product photos (JPG/PNG/WebP).
- Keep filenames the same, or update the paths in `products.json`.
- The logo is `gift.png` (used in navbar, footer, favicon). Replace it only if you have a final logo file.
- Founder photo: replace the placeholder block in the "A note from the studio" section of `index.html` with your photo.

### 4. Copy & policies
- Home page copy is in `index.html`.
- Policy pages are templates in `pages/` (`shipping.html`, `refund.html`, `privacy.html`, `terms.html`) — review and customise before publishing.

### 5. Payments / checkout (future)
- The checkout button currently opens a WhatsApp message with the cart contents.
- Cart logic is in `js/main.js` (`addToCart`, `getCart`, `checkoutWhatsApp`). This is structured so you can plug in Razorpay or a Shopify checkout later.

## Deploy for free

### Netlify (easiest)
1. Go to [netlify.com](https://www.netlify.com/) and sign up.
2. Drag and drop the whole `printora_website` folder onto Netlify Drop.
3. Done — you'll get a live URL. You can add a custom domain later.

### Vercel
1. Push the folder to a GitHub repo.
2. Import the repo in [vercel.com](https://vercel.com/).
3. Framework preset: **Other**. No build command. Output directory: `.`

### GitHub Pages
1. Push to a GitHub repository.
2. In repo Settings → Pages, select the `main` branch and `/ (root)`.
3. Your site will be live at `https://<username>.github.io/<repo>/`.

## Project structure

```
printora_website/
├── index.html
├── products.json              # Editable product data
├── gift.png                   # Logo (used as favicon/nav/footer)
├── README.md
├── css/
│   └── styles.css
├── js/
│   ├── config.js              # <-- EDIT CONTACT DETAILS HERE
│   ├── products-data.js       # Fallback product data for file:// mode
│   └── main.js
├── assets/
│   └── images/                # Product & category placeholder SVGs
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
- The site respects `prefers-reduced-motion` for the hero animation and scroll effects.
