"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  Search,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface AuditRow {
  id: string;
  adminId: string;
  adminEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export function AuditLogClient() {
  const [items, setItems] = useState<AuditRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [actions, setActions] = useState<string[]>([]);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);

  const [action, setAction] = useState("ALL");
  const [entityType, setEntityType] = useState("ALL");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [selected, setSelected] = useState<AuditRow | null>(null);

  const buildQuery = useCallback(
    (extra: Record<string, string> = {}) => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "25",
        action,
        entityType,
        search,
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        ...extra,
      });
      return qs.toString();
    },
    [page, action, entityType, search, from, to]
  );

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/audit?${buildQuery()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        if (data.filterOptions) {
          setActions(data.filterOptions.actions || []);
          setEntityTypes(data.filterOptions.entityTypes || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchLogs();
    }, 180);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-ice-border space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search summary, admin email, entity ID..."
                className="w-full rounded-xl border border-ice-border pl-9 pr-3 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>

            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
            >
              <option value="ALL">All Actions</option>
              {actions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
            >
              <option value="ALL">All Entities</option>
              {entityTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>

            <a
              href={`/api/admin/audit?${buildQuery({ format: "csv" })}`}
              className="btn-touch h-10 rounded-full bg-navy text-white px-4 text-xs hover:bg-navy-light"
            >
              <Download className="w-3.5 h-3.5 text-gold shrink-0" /> Export CSV
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <label className="flex items-center gap-2">
              <span>From (IST):</span>
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-ice-border px-2.5 py-1 text-xs"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>To (IST):</span>
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-ice-border px-2.5 py-1 text-xs"
              />
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ice-soft border-b border-ice-border text-[11px] font-heading font-bold uppercase tracking-wider text-navy">
              <tr>
                <th className="px-5 py-3.5">Timestamp (IST)</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Action / Entity</th>
                <th className="px-5 py-3.5">Summary</th>
                <th className="px-5 py-3.5 text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    No audit entries match current filters.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="hover:bg-ice-soft/60">
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                      {new Date(row.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-navy">
                        {row.adminEmail || row.adminId}
                      </div>
                      {row.ip && <div className="text-[11px] text-slate-400">{row.ip}</div>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 font-mono font-bold text-[11px] text-navy">
                        {row.action}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.entityType} · <span className="font-mono">{row.entityId}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 max-w-md">{row.summary}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(row)}
                        className="inline-flex items-center gap-1 rounded-full bg-ice hover:bg-navy hover:text-white text-navy px-3 py-1 font-heading font-bold transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-4 border-t border-ice-border flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} entries)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-ice-border px-3 py-1.5 font-semibold disabled:opacity-40 hover:bg-ice"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-ice-border px-3 py-1.5 font-semibold disabled:opacity-40 hover:bg-ice"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Audit Entry — ${selected.action}` : "Audit Detail"}
        maxWidthClass="max-w-3xl"
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-4 grid sm:grid-cols-2 gap-3">
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">Actor</div>
                <div className="font-bold text-navy mt-0.5">
                  {selected.adminEmail || selected.adminId}
                </div>
                <div className="text-slate-500">{selected.ip || "Unknown IP"}</div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">Target</div>
                <div className="font-bold text-navy mt-0.5">
                  {selected.entityType} ({selected.entityId})
                </div>
                <div className="text-slate-500">
                  {new Date(selected.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </div>
              </div>
            </div>

            <div className="font-semibold text-sm text-navy">{selected.summary}</div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="font-heading font-bold uppercase text-[11px] text-slate-500 mb-1">
                  Before (Redacted)
                </div>
                <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto max-h-72">
                  {selected.before ? JSON.stringify(selected.before, null, 2) : "null"}
                </pre>
              </div>
              <div>
                <div className="font-heading font-bold uppercase text-[11px] text-slate-500 mb-1">
                  After (Redacted)
                </div>
                <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto max-h-72">
                  {selected.after ? JSON.stringify(selected.after, null, 2) : "null"}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
