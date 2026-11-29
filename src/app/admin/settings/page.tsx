import { Truck } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { saveSettings } from "@/lib/admin-actions";
import { SETTINGS_GROUPS } from "@/lib/admin-config";
import { Badge } from "@/components/ui/badge";

async function getData() {
  try {
    const [settings, zones] = await Promise.all([
      db.setting.findMany(),
      db.deliveryZone.findMany({ orderBy: { basePrice: "asc" } }),
    ]);
    return { values: Object.fromEntries(settings.map((s) => [s.key, s.value])), zones };
  } catch {
    return { values: {} as Record<string, string>, zones: [] };
  }
}

export default async function AdminSettingsPage() {
  const { values, zones } = await getData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-neutral-500 mt-1">Store details and delivery configuration.</p>
      </div>

      <form action={saveSettings} className="space-y-6">
        {SETTINGS_GROUPS.map((group) => (
          <section key={group.title} className="bg-white rounded-xl p-6">
            <h2 className="font-semibold">{group.title}</h2>
            <p className="text-xs text-neutral-500 mt-1 mb-5">{group.description}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              {group.fields.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label htmlFor={field.key} className="text-xs font-medium text-neutral-600">
                    {field.label}
                  </label>
                  <input
                    id={field.key}
                    name={field.key}
                    type={"type" in field ? field.type : "text"}
                    defaultValue={values[field.key] ?? ""}
                    className="w-full h-10 rounded-lg border border-[#e5e5e5] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

        <div className="flex justify-end">
          <button
            type="submit"
            className="h-10 px-6 rounded-lg bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors"
          >
            Save settings
          </button>
        </div>
      </form>

      {/* Delivery zones (read-only) */}
      <section className="bg-white rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f0f0f0] flex items-center gap-2">
          <Truck className="h-4 w-4 text-neutral-400" />
          <h2 className="font-semibold">Delivery zones</h2>
        </div>
        {zones.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-neutral-400">No delivery zones configured.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#f0f0f0]">
                  {["Zone", "Provinces", "Base price", "Per kg", "Delivery time", "Status"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f8f8f8]">
                {zones.map((z) => (
                  <tr key={z.id}>
                    <td className="px-5 py-4 text-sm font-medium">{z.name}</td>
                    <td className="px-5 py-4 text-xs text-neutral-500 max-w-xs">{z.provinces.join(", ")}</td>
                    <td className="px-5 py-4 text-sm">{formatPrice(Number(z.basePrice))}</td>
                    <td className="px-5 py-4 text-sm">{formatPrice(Number(z.pricePerKg))}</td>
                    <td className="px-5 py-4 text-sm text-neutral-600">{z.minDays}–{z.maxDays} days</td>
                    <td className="px-5 py-4">
                      <Badge variant={z.active ? "success" : "outline"}>{z.active ? "Active" : "Inactive"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
