"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending (awaiting payment)" },
  { value: "CONFIRMED", label: "Confirmed (paid)" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
];

export function OrderActions({
  orderId,
  status: initialStatus,
  courierRef: initialRef,
  notes: initialNotes,
}: {
  orderId: string;
  status: string;
  courierRef: string | null;
  notes: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [courierRef, setCourierRef] = useState(initialRef ?? "");
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, courierRef, notes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update order");
      toast.success(data.emailed ? "Order updated — customer emailed" : "Order updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 space-y-4">
      <h2 className="font-semibold">Fulfilment</h2>
      <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={STATUS_OPTIONS} />
      <Input
        label="Tracking number"
        value={courierRef}
        onChange={(e) => setCourierRef(e.target.value)}
        placeholder="The Courier Guy waybill"
      />
      <div>
        <label className="block text-sm font-medium text-black mb-1.5">Internal notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 text-sm border border-[#e5e5e5] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-black resize-none"
        />
      </div>
      {status === "SHIPPED" && initialStatus !== "SHIPPED" && (
        <p className="text-xs text-neutral-500">The customer will get a &ldquo;shipped&rdquo; email with the tracking number.</p>
      )}
      <Button type="button" onClick={save} loading={saving} className="w-full">
        Save
      </Button>
    </div>
  );
}
