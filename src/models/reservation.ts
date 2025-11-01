export interface Reservation {
  id: string;
  order_id: string;
  product_id: string;
  reserved_qty: number;
  expires_at: string;
  created_at?: string;
}
