# ShopNest: Full-Stack E-Commerce Platform

ShopNest is an online store. Customers browse a product catalogue, manage a cart and wishlist, check out with a saved address, pay through a **simulated** payment gateway and track their orders. Admins manage products, categories, inventory, orders and customers from a dashboard.

Built as a capstone project (**Project 3: E-Commerce Platform**) with the MERN stack.

> **Live demo:** _add your Vercel link here_  ·  **API:** _add your Render link here_

---

## Features

### Customer
- Register, log in and log out. Passwords are hashed with bcrypt and sessions use JWT. Includes forgot/reset password and change password.
- Product catalogue with search, category pages, price, rating, stock and featured filters, sorting and pagination.
- Product details: image gallery, variants (size/colour), stock status, related products and reviews.
- **Cart** is saved in MongoDB, so it persists across devices. Quantity controls, live stock checks, and totals are calculated on the server.
- **Wishlist**.
- **Saved addresses** (add, edit, delete, set a default).
- **Checkout**: pick an address and a payment method (test-mode online payment or Cash on Delivery). Stock is reserved atomically when you place the order.
- **Mock payment gateway** labelled TEST MODE. You choose success or failure and can retry a failed payment. No card data is ever collected.
- **Order tracking**: a Placed → Confirmed → Shipped → Delivered timeline with an activity log. You can cancel an order before it ships, and its stock is restored.
- **Reviews** are verified: only customers whose order was delivered can review a product. The product's average rating updates automatically.
- Account dashboard with a sidebar: overview, orders, wishlist, addresses and profile settings.

### Admin
- Dashboard: revenue, order counts by status, a sales chart for the last 7 days, recent orders and low-stock alerts.
- Product CRUD: images, variants, stock, draft/active status and a featured flag.
- Category CRUD. A category that still has products cannot be deleted.
- Order management: filter and search orders, and move them through the allowed status transitions. An online order cannot be confirmed until it is paid; COD orders are marked paid on delivery.
- User management: search users and deactivate/reactivate accounts. A deactivated user is blocked immediately, even with a valid token.

### Cross-cutting
- **Role-based access is enforced on the backend** (`protect` + `authorize` middleware), not only by hiding buttons.
- Validation on **both** sides: client-side checks give instant feedback, and `express-validator` plus Mongoose schema rules run on the server.
- Centralised error handling with consistent JSON (`{ success, message, details? }`) and correct HTTP status codes.
- Responsive UI (Tailwind CSS) with loading skeletons, empty states, toast notifications and confirmation dialogs before destructive actions.
- Security: helmet, a CORS allow-list, rate limiting on auth routes, secrets in environment variables, and regex-escaped search input.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS v4, Axios, react-hot-toast, lucide-react |
| Backend | Node.js, Express 5, express-validator, helmet, cors, morgan, express-rate-limit |
| Database | MongoDB with Mongoose |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Tools | Git/GitHub, Postman (collection in `docs/`), VS Code |
| Deployment | Vercel/Netlify (client), Render/Railway (server), MongoDB Atlas |

---

## Folder structure

```
.
├── client/                  React frontend
│   └── src/
│       ├── components/      Reusable UI (ProductCard, Modal, Pagination, layouts, guards...)
│       ├── context/         AuthContext, ShopContext (cart + wishlist), ConfirmContext
│       ├── hooks/           useFetch, useDebounce, useDocumentTitle
│       ├── pages/           Public, auth/, shop/, account/ (customer), admin/
│       ├── services/api.js  Axios instance + all API calls
│       └── utils/           Formatting and validation helpers
├── server/                  Express REST API
│   └── src/
│       ├── config/          DB connection, env loading
│       ├── controllers/     Business logic per resource
│       ├── middleware/      auth (protect/authorize), validate, error handler
│       ├── models/          Mongoose schemas
│       ├── routes/          Route definitions + validation rules
│       ├── seed/            Demo data + seed script
│       └── utils/           ApiError, pricing, helpers
└── docs/                    Postman collection
```

---

## Getting started (local)

**Prerequisites:** Node.js 20 or newer, and a MongoDB Atlas cluster (free tier is fine) or a local MongoDB.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env          # then fill in MONGO_URI and JWT_SECRET
npm run seed                  # loads demo users, categories, products and orders
npm run dev                   # API on http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                   # app on http://localhost:5173
```

In development the Vite dev server proxies `/api` to `http://localhost:5000`, so the client needs no `.env` locally.

**No MongoDB yet?** Run `npm run dev:mem` in `server/` instead of `seed` + `dev`. It starts the API on a temporary in-memory MongoDB that is already seeded. The data is lost when it stops, so use Atlas for the real demo.

### Environment variables

**server/.env**

| Name | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend URL(s), comma-separated. Used for CORS and reset links. `*` matches one sub-domain part, e.g. `https://shopnest.vercel.app,https://shopnest-*.vercel.app` also allows Vercel preview URLs. The first URL is used in reset links |

**client/.env** (production only)

| Name | Description |
|---|---|
| `VITE_API_URL` | Full API base URL, e.g. `https://shopnest-api.onrender.com/api` |

> `.env` files are git-ignored. Never commit real secrets.

---

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@shopnest.dev` | `Admin@123` |
| Customer | `customer@shopnest.dev` | `Customer@123` |
| Customer | `priya@shopnest.dev` | `Customer@123` |

The login page has **Fill Customer / Fill Admin** buttons for the demo. All seeded people and addresses are fictional.

---

## End-to-end workflow (demo script)

1. **Admin** logs in, adds a category and a product (or uses the seeded ones).
2. **Customer** registers or logs in, searches for a product, opens it, picks a variant and adds it to the cart and wishlist.
3. In the cart, the customer changes the quantity and proceeds to checkout, then selects or adds an address and chooses *Pay online (test mode)*.
4. On the mock gateway the customer tries **Simulate failed payment** first, then **Simulate successful payment**. The order is created and stock is reduced.
5. **Admin** opens Orders and moves the order Confirmed → Shipped → Delivered, adding notes.
6. **Customer** tracks the order timeline under *My orders*, then writes a review, which is now allowed because the order was delivered.
7. Refresh any page to show that the data persists in MongoDB. Try opening `/admin` as a customer to show *Access denied*. The API also returns 403.

---

## Database models

| Model | Key fields | Relationships |
|---|---|---|
| **User** | name, email (unique), password (bcrypt hash, `select:false`), role (`customer`/`admin`), phone, avatar, isActive, passwordChangedAt, reset token (hashed) | — |
| **Address** | fullName, phone, line1, line2, city, state, postalCode, country, isDefault | `user → User` |
| **Category** | name (unique), slug (unique, auto), description, image, isActive | — |
| **Product** | name, description, brand, price, mrp, images[], stock, variants[{name, options[]}], status (`active`/`draft`), featured, rating, numReviews | `category → Category`, `createdBy → User` |
| **Cart** | items[{product, quantity, options, variantKey}] | `user → User` (one cart per user), `items.product → Product` |
| **Wishlist** | products[] | `user → User`, `products → Product` |
| **Order** | orderNumber, items[] (snapshot: name, image, price, qty, options), shippingAddress (snapshot), paymentMethod, paymentStatus, paymentResult, itemsTotal, shippingFee, tax, totalAmount, orderStatus, statusHistory[] | `user → User` |
| **Review** | rating (1–5), comment; unique per (user, product) | `user → User`, `product → Product` |

Orders store **snapshots** of the items and the address, so editing or deleting a product later never changes past orders.

**Pricing** (`server/src/utils/pricing.js`): free shipping at ₹999 or more, otherwise ₹49; 5% tax. It is always calculated on the server.

---

## API endpoints

Base URL: `/api`. 🔓 public · 🔐 logged in · 👤 customer · 🛡️ admin

### Auth: `/api/auth`
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/register` | 🔓 | Create a customer account → token |
| POST | `/login` | 🔓 | Log in → token |
| POST | `/logout` | 🔐 | Log out (client discards the token) |
| GET | `/me` | 🔐 | Current user |
| PUT | `/me` | 🔐 | Update name / phone / avatar |
| PUT | `/change-password` | 🔐 | Change password → new token |
| POST | `/forgot-password` | 🔓 | Create a reset link (returned in the response in dev, since there is no email service) |
| POST | `/reset-password/:token` | 🔓 | Set a new password with the reset token |

### Catalogue
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/categories` | 🔓 | Active categories with product counts |
| GET | `/categories/:slug` | 🔓 | One category |
| GET | `/categories/admin/all` | 🛡️ | All categories, including inactive |
| POST · PUT · DELETE | `/categories` · `/categories/:id` | 🛡️ | Create / update / delete (409 if in use) |
| GET | `/products` | 🔓 | List. Query: `search, category, minPrice, maxPrice, minRating, inStock, featured, sort, page, limit` |
| GET | `/products/:id` | 🔓 | Details + related products (drafts visible to admin only) |
| GET | `/products/admin/all` | 🛡️ | List including drafts (`status`, `lowStock`) |
| POST · PUT · DELETE | `/products` · `/products/:id` | 🛡️ | Create / update / delete |
| GET | `/products/:id/reviews` | 🔓 | Reviews |
| GET | `/products/:id/reviews/eligibility` | 👤 | Can the current user review this product? |
| POST | `/products/:id/reviews` | 👤 | Create or update own review (requires a delivered order) |
| DELETE | `/reviews/:id` | 🔐 | Delete a review (its author or an admin) |

### Cart, wishlist & addresses (👤)
| Method | Path | Description |
|---|---|---|
| GET | `/cart` | Cart with live prices, stock flags and totals |
| POST | `/cart/items` | Add `{ productId, quantity, options }` |
| PATCH | `/cart/items/:itemId` | Change quantity |
| DELETE | `/cart/items/:itemId` · `/cart` | Remove one item · empty the cart |
| GET · POST · DELETE | `/wishlist` · `/wishlist/:productId` | View · add · remove |
| GET · POST | `/addresses` | List · create |
| PUT · DELETE | `/addresses/:id` | Update · delete |
| PATCH | `/addresses/:id/default` | Set default |

### Orders
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/orders` | 👤 | Place an order from the cart `{ addressId, paymentMethod }` |
| POST | `/orders/:id/pay` | 👤 | Mock payment `{ outcome: "success" \| "failure" }` |
| GET | `/orders/my` | 👤 | Own orders (`status`, `page`) |
| PATCH | `/orders/:id/cancel` | 👤 | Cancel if Placed/Confirmed (restores stock) |
| GET | `/orders/:id` | 🔐 | Order details (owner or admin only) |
| GET | `/orders` | 🛡️ | All orders (`status`, `paymentStatus`, `search`, `page`) |
| PATCH | `/orders/:id/status` | 🛡️ | Move to the next allowed status `{ status, note }` |

### Admin (🛡️)
| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Dashboard numbers |
| GET | `/admin/users` | Users (`search`, `role`, `page`) |
| PATCH | `/admin/users/:id/status` | Activate / deactivate `{ isActive }` |

A ready-made **Postman collection** is in [`docs/ShopNest.postman_collection.json`](docs/ShopNest.postman_collection.json). Run the two *Login* requests first; they save the tokens automatically.

---

## Deployment

1. **MongoDB Atlas**: create a free cluster, a database user, and allow network access from `0.0.0.0/0`. Copy the connection string.
2. **Backend on Render**: create a new Web Service from this repo with root directory `server`, build command `npm install` and start command `npm start`. Add the environment variables above (`NODE_ENV=production`, `CLIENT_URL=<your Vercel URL>`). Then run `npm run seed` once, either locally against the Atlas URI or from the Render shell.
3. **Frontend on Vercel**: import the repo with root directory `client` and the Vite framework preset. Set `VITE_API_URL=https://<your-render-app>.onrender.com/api`. `vercel.json` (and `public/_redirects` for Netlify) handle client-side routing.

---

## Credits

- Product images come from [Unsplash](https://unsplash.com) (Unsplash License) and are hot-linked for demo purposes.
- Icons come from [Lucide](https://lucide.dev).
- All brand names, people, books and addresses in the seed data are fictional.
