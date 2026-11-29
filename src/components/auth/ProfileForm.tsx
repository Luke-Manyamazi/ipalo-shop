"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ProfileForm({
  name: initialName,
  phone: initialPhone,
  email,
  hasPassword,
}: {
  name: string;
  phone: string;
  email: string;
  hasPassword: boolean;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save your changes");
      toast.success("Profile updated");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Input label="Email" value={email} disabled hint="Contact us to change your email address" />
      <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
      <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />

      <div className="pt-4 border-t border-neutral-100 space-y-4">
        <p className="text-sm font-medium">{hasPassword ? "Change password" : "Set a password"}</p>
        {hasPassword && (
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        )}
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="At least 8 characters. Leave blank to keep it unchanged."
        />
      </div>

      <Button type="submit" loading={saving}>
        Save changes
      </Button>
    </form>
  );
}
