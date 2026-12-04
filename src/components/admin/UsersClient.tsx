"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Search,
  ShieldOff,
  Trash2,
  Users,
} from "lucide-react";
import type { UserRole } from "@/config/roles";
import { CATEGORY_LABELS, PARTICIPATION_TYPE_META } from "@/config/site";

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  institution: string;
  category: string;
  cityCountry: string;
  participationType: "ABSTRACT" | "DELEGATE" | null;
  isVerified: boolean;
  disabledAt: string | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  deletedAt: string | null;
  lockedAt: string | null;
  registrationCode: string | null;
  createdAt: string;
  abstract: { id: string; mode: string; title: string } | null;
  payment: { id: string; status: string; amount: number; transactionId: string } | null;
}

export function UsersClient({ adminRole }: { adminRole: UserRole }) {
  void adminRole;
  const [rows, setRows] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [verified, setVerified] = useState("ALL");
  const [stateFilter, setStateFilter] = useState("ACTIVE");
  const [participationType, setParticipationType] = useState("ALL");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "15",
        search,
        verified,
        state: stateFilter,
        participationType,
      });
      const res = await fetch(`/api/admin/users?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setRows(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, verified, stateFilter, participationType]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchUsers();
    }, 180);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-ice-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, reg ID..."
              className="w-full rounded-xl border border-ice-border pl-9 pr-3 py-2 text-sm focus:border-teal focus:outline-none"
            />
          </div>

          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ACTIVE">Active (Not Deleted)</option>
            <option value="DISABLED">Disabled Accounts</option>
            <option value="LOCKED">Temporarily Locked (Logins)</option>
            <option value="DELETED">Soft-Deleted Accounts</option>
            <option value="ALL">All (Including Deleted)</option>
          </select>

          <select
            value={verified}
            onChange={(e) => {
              setVerified(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ALL">All Verification States</option>
            <option value="VERIFIED">Email Verified Only</option>
            <option value="UNVERIFIED">Unverified Email Only</option>
          </select>

          <select
            value={participationType}
            onChange={(e) => {
              setParticipationType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ALL">All Participation Paths</option>
            <option value="ABSTRACT">Abstract Submitters</option>
            <option value="DELEGATE">Delegates (No Abstract)</option>
            <option value="UNDECIDED">Path Not Selected Yet</option>
          </select>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-ice-border">
          {loading ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
              Loading user accounts...
            </div>
          ) : rows.length === 0 ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              No accounts match current filters.
            </div>
          ) : (
            rows.map((u) => {
              const isTempLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());
              return (
                <Link
                  key={u.id}
                  href={`/admin/users/${u.id}`}
                  className="block p-4 space-y-2 hover:bg-ice-soft/70 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-navy text-sm truncate">
                        {u.name}
                      </div>
                      <div className="text-xs text-slate-500 wrap-anywhere">{u.email}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-ice px-2.5 py-0.5 text-[10px] font-bold text-navy shrink-0">
                      Manage <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {u.isVerified ? (
                      <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 font-semibold">
                        Verified
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 font-semibold">
                        Unverified
                      </span>
                    )}
                    {u.disabledAt && (
                      <span className="rounded-full bg-red-100 text-red-800 px-2 py-0.5 font-semibold">
                        Disabled
                      </span>
                    )}
                    {u.deletedAt && (
                      <span className="rounded-full bg-slate-200 text-slate-700 px-2 py-0.5 font-semibold">
                        Soft-Deleted
                      </span>
                    )}
                    {isTempLocked && (
                      <span className="rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 font-semibold">
                        Login Locked
                      </span>
                    )}
                    {u.mustChangePassword && (
                      <span className="rounded-full bg-sky-100 text-sky-900 px-2 py-0.5 font-semibold">
                        Temp PW Pending
                      </span>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ice-soft border-b border-ice-border text-[11px] font-heading font-bold uppercase tracking-wider text-navy">
              <tr>
                <th className="px-5 py-3.5">Account</th>
                <th className="px-5 py-3.5">Path &amp; Category</th>
                <th className="px-5 py-3.5">Security State</th>
                <th className="px-5 py-3.5">Last Login</th>
                <th className="px-5 py-3.5 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
                    Loading user accounts...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    No participant accounts match current filters.
                  </td>
                </tr>
              ) : (
                rows.map((u) => {
                  const isTempLocked = Boolean(
                    u.lockedUntil && new Date(u.lockedUntil) > new Date()
                  );
                  return (
                    <tr key={u.id} className="hover:bg-ice-soft/60 transition">
                      <td className="px-5 py-4">
                        <div className="font-heading font-bold text-navy">{u.name}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                        {u.registrationCode && (
                          <div className="text-[11px] font-mono font-bold text-teal mt-0.5">
                            {u.registrationCode}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs space-y-1">
                        <div className="font-semibold text-navy">
                          {u.participationType
                            ? PARTICIPATION_TYPE_META[u.participationType].shortLabel
                            : "Not chosen yet"}
                        </div>
                        <div className="text-slate-600">
                          {CATEGORY_LABELS[u.category] || u.category}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {u.isVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 font-semibold">
                              <ShieldOff className="w-3 h-3" /> Unverified
                            </span>
                          )}
                          {u.disabledAt && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-800 px-2.5 py-0.5 font-semibold">
                              <Ban className="w-3 h-3" /> Disabled
                            </span>
                          )}
                          {u.deletedAt && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 text-slate-700 px-2.5 py-0.5 font-semibold">
                              <Trash2 className="w-3 h-3" /> Deleted
                            </span>
                          )}
                          {isTempLocked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 font-semibold">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                          {u.mustChangePassword && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 text-sky-900 px-2.5 py-0.5 font-semibold">
                              <KeyRound className="w-3 h-3" /> Temp PW
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })
                          : "Never"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white hover:bg-teal px-3.5 py-1.5 text-xs font-heading font-bold transition"
                        >
                          <Users className="w-3.5 h-3.5" /> Open Account
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-4 border-t border-ice-border flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} accounts)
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
    </div>
  );
}
