export const ORDER_STATUS_CONFIG = {
  PENDING: { label: "Pending", variant: "warning" as const },
  CONFIRMED: { label: "Confirmed", variant: "default" as const },
  PROCESSING: { label: "Processing", variant: "default" as const },
  SHIPPED: { label: "Shipped", variant: "success" as const },
  DELIVERED: { label: "Delivered", variant: "success" as const },
  CANCELLED: { label: "Cancelled", variant: "destructive" as const },
  REFUNDED: { label: "Refunded", variant: "destructive" as const },
};

export type OrderStatusKey = keyof typeof ORDER_STATUS_CONFIG;

export const PAYMENT_STATUS_CONFIG = {
  UNPAID: { label: "Unpaid", variant: "warning" as const },
  PAID: { label: "Paid", variant: "success" as const },
  FAILED: { label: "Failed", variant: "destructive" as const },
  REFUNDED: { label: "Refunded", variant: "destructive" as const },
};

/** Store settings editable from /admin/settings, grouped for the form. */
export const SETTINGS_GROUPS = [
  {
    title: "Store details",
    description: "Shown to customers in emails and on the site.",
    fields: [
      { key: "store_name", label: "Store name" },
      { key: "store_tagline", label: "Tagline" },
      { key: "store_email", label: "Contact email", type: "email" },
      { key: "store_phone", label: "Contact phone", type: "tel" },
      { key: "store_address", label: "Address" },
    ],
  },
  {
    title: "Delivery",
    description: "Where parcels are dispatched from and when delivery is free.",
    fields: [
      { key: "free_delivery_threshold", label: "Free delivery over (R)", type: "number" },
      { key: "dispatch_suburb", label: "Dispatch suburb" },
      { key: "dispatch_postal_code", label: "Dispatch postal code" },
      { key: "dispatch_province", label: "Dispatch province" },
    ],
  },
] as const;

export const EDITABLE_SETTINGS = SETTINGS_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
