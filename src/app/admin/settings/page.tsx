import { CheckCircle2, AlertTriangle } from "lucide-react";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/pricing";

export const dynamic = "force-dynamic";

const has = (key: string) => Boolean(process.env[key]);

export default function AdminSettingsPage() {
  const sandbox = process.env.NEXT_PUBLIC_PAYFAST_SANDBOX === "true";
  const dbUrl = process.env.DATABASE_URL ?? "";
  const usesPooler = dbUrl.includes("pooler.supabase.com");

  const checks = [
    {
      group: "Database",
      items: [
        { label: "DATABASE_URL set", ok: has("DATABASE_URL") },
        {
          label: "DATABASE_URL uses the Supabase pooler (required on Vercel)",
          ok: usesPooler || !dbUrl.includes("supabase.co"),
        },
        { label: "Supabase URL + service role key", ok: has("NEXT_PUBLIC_SUPABASE_URL") && has("SUPABASE_SERVICE_ROLE_KEY") },
      ],
    },
    {
      group: "Payments (PayFast)",
      items: [
        { label: "Merchant ID + key", ok: has("PAYFAST_MERCHANT_ID") && has("PAYFAST_MERCHANT_KEY") },
        { label: "Passphrase", ok: has("PAYFAST_PASSPHRASE") },
        { label: sandbox ? "Sandbox mode — no real payments" : "Live mode", ok: !sandbox },
        { label: "NEXT_PUBLIC_APP_URL (used for PayFast return/notify URLs)", ok: has("NEXT_PUBLIC_APP_URL") },
      ],
    },
    {
      group: "Auth",
      items: [
        { label: "AUTH_SECRET", ok: has("AUTH_SECRET") || has("NEXTAUTH_SECRET") },
        { label: "Google sign-in", ok: has("GOOGLE_CLIENT_ID") && has("GOOGLE_CLIENT_SECRET") },
      ],
    },
    {
      group: "Email & delivery",
      items: [
        { label: "Resend API key (order emails, contact form)", ok: has("RESEND_API_KEY") },
        { label: "EMAIL_FROM on a verified domain", ok: has("EMAIL_FROM") },
        { label: "The Courier Guy API key (otherwise flat-rate fallback pricing)", ok: has("COURIER_GUY_API_KEY") },
      ],
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Configuration is managed in Vercel environment variables. This page shows what&apos;s set up.
        </p>
      </div>

      {checks.map((section) => (
        <div key={section.group} className="bg-white rounded-xl p-6">
          <h2 className="font-semibold mb-4">{section.group}</h2>
          <ul className="space-y-2.5">
            {section.items.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-sm">
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                )}
                <span className={item.ok ? "" : "text-neutral-600"}>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="bg-white rounded-xl p-6 text-sm space-y-1">
        <h2 className="font-semibold mb-3">Store rules</h2>
        <p>Free standard delivery from R{FREE_DELIVERY_THRESHOLD}.</p>
        <p>
          Promo codes: <span className="font-mono">{process.env.PROMO_CODES ?? "IPALO10:10 (default)"}</span>
          <span className="text-neutral-400"> — change with the PROMO_CODES variable.</span>
        </p>
      </div>
    </div>
  );
}
