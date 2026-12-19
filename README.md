# ShopSphere — Full Stack E-Commerce Store

**ShopSphere** is a responsive, full-stack online shopping platform featuring dynamic database-backed product browsing, search and filtering, user registration and authentication, persistent shopping carts, atomic Cash on Delivery checkout, order confirmation receipts, order history tracking, and profile management.

---

## What Is Included in This Repository

1. **Live Interactive Full-Stack Storefront (Root Application)**
   - **Frontend**: React 19, Vite, Tailwind CSS v4, TypeScript, Fetch API (`src/`)
   - **Backend**: Express + Node 22 built-in SQLite (`server.ts`, `server/db.ts`, `server/auth.ts`)
   - **Database**: SQLite (`data/shopsphere.db`) pre-seeded with **16 curated products** across 4 categories (*Electronics, Fashion, Home & Living, Accessories*), including 1 intentionally out-of-stock item (`stock: 0`) for testing availability guards.
   - Runs directly on port `3000` with `npm run dev`.

2. **Django + Django REST Framework Backend Project (`shopsphere/`)**
   - Structured to match the internship project layout (`manage.py`, `requirements.txt`, `config/`, `accounts/`, `store/`, `orders/`).
   - Implements the exact REST API specification using Django ORM, DRF serializers, session authentication, `transaction.atomic()` order processing with `select_for_update()` and `F()` stock updates, and `APITestCase` test coverage.

---

## Design Palette

| Token | Hex |
| --- | --- |
| Primary | `#263B55` |
| Secondary | `#52796F` |
| Accent | `#D4A373` |
| Background | `#F8F9FB` |
| Card | `#FFFFFF` |
| Text | `#202938` |
| Success | `#2EAD77` |
| Error | `#E05252` |

---

## Key Features

- **Home Page**: Editorial hero banner, Shop by Category grid, Featured Collection loaded from the backend API, trust highlights, and seasonal offer section.
- **Product Listing Page**: Live search, category filtering, min/max price range filtering, sorting (Featured, Price Low–High, Price High–Low, Name A–Z/Z–A, Top Rated).
- **Product Details Page**: High-resolution gallery / studio visual, description, sale/original price, discount percentage, rating, real-time stock indicator, validated quantity selector, and related products.
- **Authentication**: Registration (full name, email, phone, password strength indicator, confirm password, duplicate email protection) and Sign In (remember session option, secure password hashing, HttpOnly session cookie, sign out).
- **Shopping Cart**: Server-backed cart persisted across refreshes (guest cart merges seamlessly on sign-in/register), live stock-validated quantity steppers, dynamic server-calculated subtotal, delivery charge (free over `$100.00`, `$7.99` below), remove item, and clear cart.
- **Checkout & Order Processing**: Protected checkout with Cash on Delivery, form validation, atomic SQLite transaction re-checking stock, decrementing inventory safely (never below zero), creating immutable `order_items` snapshots, clearing the cart, and displaying the Order Confirmation receipt.
- **My Orders & Profile**: Protected order history with expandable order details and editable contact/delivery address profile.

---

## REST API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories/` | Public | List all categories with product counts |
| `GET` | `/api/products/` | Public | List products (`?search=&category=&min_price=&max_price=&sort=`) |
| `GET` | `/api/products/<id>/` | Public | Product details and related products |
| `POST` | `/api/register/` | Public | Register a new user account |
| `POST` | `/api/login/` | Public | Authenticate user and create session |
| `POST` | `/api/logout/` | Auth | Clear user session |
| `GET` / `PATCH` | `/api/profile/` | Auth | Read or update profile and saved address |
| `GET` | `/api/cart/` | Session/Auth | Retrieve cart items and server-calculated totals |
| `POST` | `/api/cart/add/` | Session/Auth | Add product to cart (stock validated) |
| `PATCH` | `/api/cart/update/<id>/` | Session/Auth | Update cart item quantity (stock validated) |
| `DELETE` | `/api/cart/remove/<id>/` | Session/Auth | Remove cart item |
| `DELETE` | `/api/cart/clear/` | Session/Auth | Clear all items from cart |
| `GET` | `/api/orders/` | Auth | List authenticated user's orders |
| `POST` | `/api/orders/` | Auth | Place atomic Cash on Delivery order |
| `GET` | `/api/orders/<id>/` | Auth | Retrieve specific order owned by authenticated user |

---

## Database Schema

- **Category**: `id`, `name`, `slug`, `description`, `image_url`
- **Product**: `id`, `name`, `slug`, `description`, `price`, `original_price`, `image_url`, `category_id`, `stock` (`>= 0`), `rating`, `created_at`
- **User / UserProfile**: `id`, `full_name`, `email` (unique), `phone`, `password_hash`, `address`, `city`, `state`, `postal_code`
- **Cart / CartItem**: `cart_id`, `product_id`, `quantity` (`> 0`), unique `(cart_id, product_id)`
- **Order / OrderItem**: `order_number`, `user_id`, delivery snapshot, `subtotal`, `delivery_charge`, `total_amount`, `payment_method`, `order_status`, plus immutable line-item snapshots (`product_name`, `unit_price`, `quantity`, `subtotal`)

---

## Running Locally

### Option A: Live Preview App (Node + Express + SQLite)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The SQLite database (`data/shopsphere.db`) is initialized and seeded automatically on first launch.

### Option B: Python Django Backend (`shopsphere/`)

```bash
cd shopsphere
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Run the Django test suite:

```bash
python manage.py test
```

---

## Uploading to a Public GitHub Repository

```bash
git init
git add .
git commit -m "Initial commit: ShopSphere full-stack e-commerce store"
git branch -M main
git remote add origin https://github.com/<your-username>/shopsphere.git
git push -u origin main
```

---

## Future Enhancements

- Product reviews and customer photo ratings
- Wishlist / saved items per user
- Admin inventory management dashboard
- Email order status notifications
- Discount coupon codes
