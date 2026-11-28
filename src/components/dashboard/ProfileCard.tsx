"use client";

import React, { useState } from "react";
import { Edit3, Loader2, Save, User, X } from "lucide-react";
import { CATEGORY_LABELS } from "@/data/conference";
import { useToast } from "@/components/ui/ToastProvider";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  institution: string;
  category: string;
  cityCountry: string;
  registrationCode: string | null;
}

export function ProfileCard({
  user,
  paymentLockedCategory,
  registrationLocked = false,
  onUpdated,
}: {
  user: UserProfile;
  paymentLockedCategory: boolean;
  registrationLocked?: boolean;
  onUpdated: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone,
    institution: user.institution,
    category: user.category,
    cityCountry: user.cityCountry,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to update profile", "error");
        return;
      }
      showToast("Profile updated", "success");
      setEditing(false);
      await onUpdated();
    } catch {
      showToast("Network error updating profile", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-ice-border shadow-soft space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center">
            <User className="w-5 h-5 text-teal" />
          </div>
          <div>
            <h2 className="text-lg font-heading font-extrabold text-navy">
              Participant Profile
            </h2>
            <p className="text-xs text-slate-500 wrap-anywhere">{user.email}</p>
          </div>
        </div>

        {!editing && !registrationLocked && (
          <button
            type="button"
            onClick={() => {
              setForm({
                name: user.name,
                phone: user.phone,
                institution: user.institution,
                category: user.category,
                cityCountry: user.cityCountry,
              });
              setEditing(true);
            }}
            className="btn-touch rounded-full border border-ice-border px-3.5 py-1.5 text-xs text-navy hover:bg-ice shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5 text-teal shrink-0" /> Edit<span className="hidden sm:inline"> Profile</span>
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
                Institution
              </label>
              <input
                type="text"
                required
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
                City / Country
              </label>
              <input
                type="text"
                required
                value={form.cityCountry}
                onChange={(e) => setForm({ ...form, cityCountry: e.target.value })}
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
              Category {paymentLockedCategory ? "(Locked while payment is active)" : ""}
            </label>
            <select
              disabled={paymentLockedCategory}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm bg-white disabled:bg-slate-100"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold text-navy px-5 py-2 text-xs font-heading font-bold hover:bg-gold-light disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          </div>
        </form>
      ) : (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-ice-soft rounded-xl px-4 py-3">
            <dt className="text-[11px] font-heading font-bold uppercase text-slate-500">
              Full Name
            </dt>
            <dd className="font-semibold text-navy mt-0.5">{user.name}</dd>
          </div>
          <div className="bg-ice-soft rounded-xl px-4 py-3">
            <dt className="text-[11px] font-heading font-bold uppercase text-slate-500">
              Category
            </dt>
            <dd className="font-semibold text-teal mt-0.5">
              {CATEGORY_LABELS[user.category] || user.category}
            </dd>
          </div>
          <div className="bg-ice-soft rounded-xl px-4 py-3">
            <dt className="text-[11px] font-heading font-bold uppercase text-slate-500">
              Institution
            </dt>
            <dd className="font-semibold text-navy mt-0.5">{user.institution}</dd>
          </div>
          <div className="bg-ice-soft rounded-xl px-4 py-3">
            <dt className="text-[11px] font-heading font-bold uppercase text-slate-500">
              Mobile &amp; Location
            </dt>
            <dd className="font-semibold text-navy mt-0.5">
              {user.phone} &middot; {user.cityCountry || "India"}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}
