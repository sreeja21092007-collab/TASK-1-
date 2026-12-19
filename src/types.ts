export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  product_count: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  original_price: number;
  discount_percent: number;
  image_url: string | null;
  visual_key: string;
  category_id: number;
  category: string;
  category_slug: string;
  stock: number;
  in_stock: boolean;
  rating: number;
  review_count: number;
  featured: boolean;
  trending: boolean;
  created_at: string;
}

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  created_at: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  slug: string;
  category: string;
  image_url: string | null;
  visual_key: string;
  unit_price: number;
  original_price: number;
  quantity: number;
  stock: number;
  subtotal: number;
  in_stock: boolean;
}

export interface CartData {
  items: CartItem[];
  item_count: number;
  subtotal: number;
  delivery_charge: number;
  free_delivery_threshold: number;
  amount_for_free_delivery: number;
  grand_total: number;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  product_image: string | null;
  product_visual_key: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  city: string;
  state: string;
  postal_code: string;
  subtotal: number;
  delivery_charge: number;
  total_amount: number;
  payment_method: string;
  order_status: string;
  item_count: number;
  created_at: string;
  items: OrderItem[];
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}
