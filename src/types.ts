export type BarcodeResult = {
  barcode: string;
  format: string;
};

export type BarcodeResolver = (barcodeResult: BarcodeResult | null) => void;

export type OnFlashFunc = (ean?: string) => Promise<boolean>;

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  username: string;
  locale_code: string;
  email: string;
  roles: string[];
  enabled: boolean;
  last_login: string;
  login_version: number;
  status: string;
  cash_amount: number;
  available_weight: number;
  available_capacity: number;
  average_review_rating: number;
  number_of_orders: number;
  active_orders: number;
  transfer_enabled: boolean;
  chat_enabled: boolean;
  customer_details_enabled: boolean;
  print_order: boolean;
  store: Store;
  organization: Organization;
  medias: unknown[];
  review_statistics: unknown[];
  accept_orders: boolean;
  pos_enabled: boolean;
  ranking: number;
  successful_login_attempt: number;
  total_online_minutes: number;
  status_online_at: string;
  total_accepted_orders: number;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: number;
  version: number;
  company: string;
  administrator_name: string;
  email: string;
  phone_number: string;
  address: string;
  invoice_prefix: string;
  invoice_number: number;
  receipt_prefix: string;
  receipt_number: number;
  enabled: boolean;
  has_to_pay_vat: boolean;
  created_at: string;
  updated_at: string;
}

export interface Store {
  id: number;
  name: string;
  internal_name: string;
  external_id: string;
  address: string;
  latitude: number;
  longitude: number;
  enabled: boolean;
  self_scan_enabled: boolean;
  self_scan_uri: string;
  print_order: boolean;
  product_prices: unknown[];
  etl_version: string;
  vendor: Vendor;
  created_at: string;
  updated_at: string;
}

export interface Vendor {
  id: number;
  code: string;
  name: string;
}

export interface OrdersResponse {
  page: number;
  limit: number;
  pages: number;
  total: number;
  _embedded: {
    items: Order[];
  };
}

export interface Order {
  id: number;
  version: number;
  state: string;
  picker_state: string;
  dispatcher_state: string;
  external_id: string;
  customer_name: string;
  customer_phone_number: string;
  checkout_completed_at: string;
  items_total: number;
  total: number;
  currency_code: string;
  locale_code: string;
  weight: number;
  final_weight: number;
  final_amount?: number;
  store: Store;
  channel: OrderChannel;
  final_items: unknown[];
  initial_order_item_count: number;
  pickup_notify: number;
  marked_as_printed: boolean;
  channel_order_id: string;
  channel_courier_code: string;
  order_code: string;
  created_at: string;
  updated_at: string;
  picker_allocated_at?: string;
  picker_user?: User;
  completed_at?: string;
  picking_finish_at?: string;
  self_scan_barcode?: string;
  self_scan_barcode_type?: string;
}

export interface OrderChannel {
  id: number;
  name: string;
  image_path: string;
  external_code: string;
  with_final_payment: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemState {
  quantity: number;
  initialQuantity: number;
  barcodeScannedByUser: string;
  created_at: number;
  product_id: number;
  vrac: boolean;
  familyCode: string;
  familyName: string;
  initialPrice: number;
  initialTotalPrice: number;
  price: number;
  notes: string;
  total_price: number;
  meti_code: string;
  barcode: string;
  product_name_translations: ProductNameTranslations[];
  category: Category[];
  product_image: string;
  defaultUom: string;
  original_quantity: number;
  order_item_id: string;
  adjustFactor: string;
  substitutionsSettings: string;
  itemStateReason?: string;
  picker_state: string;
  updated_at?: string;
  user_id?: null;
  item_parent_id?: number;
  replaced_by?: ItemState;
}

export interface Category {
  id: string;
  name: string;
  locale: string;
}

export interface ProductNameTranslations {
  locale: string;
  id: number;
  name: string;
  description?: null;
}

export interface OrderItemsResponse {
  orderId: string;
  data: ItemState[];
  discount_fixed_value: number;
  promotions: unknown[];
}
