"use client";

import React, { useState } from "react";
import { Send, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function ContactForm() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    affiliation: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send inquiry");
        showToast(data.error || "Unable to send inquiry", "error");
        return;
      }

      setSent(true);
      setForm({ name: "", email: "", affiliation: "", subject: "", message: "" });
      showToast("Your message has been sent to geocon.cusat@gmail.com", "success");
    } catch {
      setError("Network error while sending your message.");
      showToast("Network error while sending your message.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-6 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="font-heading font-bold text-navy text-lg">Inquiry Sent</h3>
        <p className="text-sm text-slate-600">
          Thank you for contacting the GEOCON-2026 Secretariat. We have forwarded your message to{" "}
          <strong>geocon.cusat@gmail.com</strong>.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="inline-flex items-center px-4 py-2 rounded-full bg-navy text-white text-xs font-heading font-bold hover:bg-navy-light transition"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Dr. Ananya Nair"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@institution.edu"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Institution / Affiliation
          </label>
          <input
            type="text"
            value={form.affiliation}
            onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
            placeholder="CUSAT / NCPOR / University"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>
        <div>
          <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
            Subject *
          </label>
          <input
            type="text"
            required
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Abstract / Registration Query"
            className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy mb-1.5">
          Message *
        </label>
        <textarea
          rows={5}
          required
          minLength={10}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Write your query for the GEOCON-2026 organising secretariat..."
          className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 rounded-full bg-gold text-navy px-7 py-3 font-heading font-bold text-sm hover:bg-gold-light disabled:opacity-60 transition"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Sending...
          </>
        ) : (
          <>
            <Send className="w-4 h-4" /> Send Message
          </>
        )}
      </button>
    </form>
  );
}
