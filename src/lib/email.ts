/**
 * Transactional email via Resend's REST API (no SDK needed).
 * If RESEND_API_KEY is not set, emails are logged and skipped so local
 * development and previews keep working.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM || "ipalo <orders@ipalo.co.za>";
export const SHOP_EMAIL = process.env.SHOP_EMAIL || "hello@ipalo.co.za";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  if (!RESEND_API_KEY) {
    console.warn(`[email] RESEND_API_KEY not set — skipped "${input.subject}" to ${input.to}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        reply_to: input.replyTo,
      }),
    });
    if (!res.ok) {
      console.error(`[email] Resend error ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] send failed:", error);
    return false;
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const money = (n: unknown) => `R${Number(n).toFixed(2)}`;

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f8f5f0;font-family:Helvetica,Arial,sans-serif;color:#0a0a0a">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;padding:32px">
      <tr><td style="font-size:22px;font-weight:600;letter-spacing:-0.02em;padding-bottom:4px">ipalo™</td></tr>
      <tr><td style="font-size:12px;color:#c9a96e;letter-spacing:0.15em;text-transform:uppercase;padding-bottom:24px">${escapeHtml(title)}</td></tr>
      <tr><td style="font-size:14px;line-height:1.6">${body}</td></tr>
      <tr><td style="font-size:12px;color:#999;padding-top:32px">Questions? Reply to this email or write to ${escapeHtml(SHOP_EMAIL)}.</td></tr>
    </table>
  </td></tr></table></body></html>`;
}

export interface OrderEmailData {
  orderNumber: string;
  shippingFirstName: string;
  shippingLastName: string;
  shippingStreet: string;
  shippingSuburb: string;
  shippingCity: string;
  shippingProvince: string;
  shippingPostalCode: string;
  courierService: string | null;
  courierRef?: string | null;
  subtotal: unknown;
  discount: unknown;
  discountCode: string | null;
  deliveryFee: unknown;
  total: unknown;
  items: { name: string; size: string | null; color: string | null; quantity: number; price: unknown }[];
}

function orderSummary(order: OrderEmailData) {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0">${escapeHtml(i.name)}${
          i.size || i.color ? ` <span style="color:#999">(${escapeHtml([i.size, i.color].filter(Boolean).join(" / "))})</span>` : ""
        } × ${i.quantity}</td>
        <td align="right" style="padding:6px 0">${money(Number(i.price) * i.quantity)}</td></tr>`
    )
    .join("");
  const discount = Number(order.discount) > 0
    ? `<tr><td style="padding:4px 0;color:#15803d">Discount (${escapeHtml(order.discountCode)})</td><td align="right" style="color:#15803d">−${money(order.discount)}</td></tr>`
    : "";
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eee;margin-top:16px;padding-top:8px">
    ${rows}
    <tr><td style="padding:4px 0;color:#666;border-top:1px solid #eee">Subtotal</td><td align="right" style="border-top:1px solid #eee">${money(order.subtotal)}</td></tr>
    ${discount}
    <tr><td style="padding:4px 0;color:#666">Delivery${order.courierService ? ` (${escapeHtml(order.courierService)})` : ""}</td><td align="right">${Number(order.deliveryFee) === 0 ? "FREE" : money(order.deliveryFee)}</td></tr>
    <tr><td style="padding:8px 0;font-weight:600">Total</td><td align="right" style="font-weight:600">${money(order.total)}</td></tr>
  </table>
  <p style="margin-top:20px;color:#666">Delivering to:<br>${escapeHtml(order.shippingFirstName)} ${escapeHtml(order.shippingLastName)}<br>
  ${escapeHtml(order.shippingStreet)}, ${escapeHtml(order.shippingSuburb)}<br>
  ${escapeHtml(order.shippingCity)}, ${escapeHtml(order.shippingProvince)} ${escapeHtml(order.shippingPostalCode)}</p>`;
}

export function sendOrderConfirmation(to: string, order: OrderEmailData) {
  const body = `<p>Hi ${escapeHtml(order.shippingFirstName)},</p>
    <p>Thank you for your order! We've received your payment and are getting order <strong>${escapeHtml(order.orderNumber)}</strong> ready.</p>
    ${orderSummary(order)}
    <p style="margin-top:20px"><a href="${APP_URL}/track-order" style="color:#0a0a0a">Track your order</a></p>`;
  return sendEmail({
    to,
    subject: `Order confirmed — ${order.orderNumber}`,
    html: layout("Order confirmed", body),
    replyTo: SHOP_EMAIL,
  });
}

export function sendNewOrderAlert(order: OrderEmailData & { customerEmail: string }) {
  const body = `<p>New paid order <strong>${escapeHtml(order.orderNumber)}</strong> from ${escapeHtml(order.customerEmail)}.</p>
    ${orderSummary(order)}
    <p style="margin-top:20px"><a href="${APP_URL}/admin/orders" style="color:#0a0a0a">Open in admin</a></p>`;
  return sendEmail({
    to: SHOP_EMAIL,
    subject: `New order ${order.orderNumber} — ${money(order.total)}`,
    html: layout("New order", body),
  });
}

export function sendShippedEmail(to: string, order: OrderEmailData) {
  const tracking = order.courierRef
    ? `<p>Your tracking number is <strong>${escapeHtml(order.courierRef)}</strong>. You can track it at <a href="https://www.thecourierguy.co.za/track" style="color:#0a0a0a">The Courier Guy</a>.</p>`
    : "";
  const body = `<p>Hi ${escapeHtml(order.shippingFirstName)},</p>
    <p>Good news — order <strong>${escapeHtml(order.orderNumber)}</strong> is on its way.</p>${tracking}
    ${orderSummary(order)}`;
  return sendEmail({
    to,
    subject: `Your order ${order.orderNumber} has shipped`,
    html: layout("On its way", body),
    replyTo: SHOP_EMAIL,
  });
}
