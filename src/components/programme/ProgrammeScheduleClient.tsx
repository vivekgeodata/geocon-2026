"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  Coffee,
  Download,
  MapPin,
  Mic,
  Music,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  PROGRAMME_DAYS,
  PROGRAMME_VENUES,
  type PosterEntry,
  type ScheduleEntry,
  type ScheduleItemType,
  type TechnicalSessionGroup,
} from "@/data/programme";

type FilterKind = "ALL" | "KEY" | "ORAL" | "POSTER" | "OTHER";

const TYPE_BADGE: Record<
  ScheduleItemType,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  PLENARY: {
    label: "Plenary Talk",
    className: "bg-navy text-gold border border-navy",
    icon: Sparkles,
  },
  INVITED: {
    label: "Invited Talk",
    className: "bg-teal/15 text-teal-dark border border-teal/30",
    icon: Mic,
  },
  ORAL: {
    label: "Oral Presentation",
    className: "bg-ice text-navy border border-ice-border",
    icon: BookOpen,
  },
  PANEL: {
    label: "Panel Discussion",
    className: "bg-amber-50 text-amber-900 border border-amber-300",
    icon: Users,
  },
  SPECIAL: {
    label: "Special Talk",
    className: "bg-purple-50 text-purple-900 border border-purple-200",
    icon: Sparkles,
  },
  CEREMONY: {
    label: "Ceremony",
    className: "bg-gold/20 text-navy border border-gold/50",
    icon: Award,
  },
  CULTURAL: {
    label: "Cultural",
    className: "bg-rose-50 text-rose-800 border border-rose-200",
    icon: Music,
  },
  BREAK: {
    label: "Refreshment / Meal",
    className: "bg-slate-100 text-slate-600 border border-slate-200",
    icon: Coffee,
  },
};

function matchesFilter(type: ScheduleItemType, filter: FilterKind): boolean {
  if (filter === "ALL") return true;
  if (filter === "KEY") return type === "PLENARY" || type === "INVITED" || type === "PANEL" || type === "SPECIAL";
  if (filter === "ORAL") return type === "ORAL";
  if (filter === "OTHER") return type === "CEREMONY" || type === "CULTURAL" || type === "BREAK";
  return false;
}

function matchesSearchEntry(entry: ScheduleEntry, q: string): boolean {
  if (!q) return true;
  const hay = [entry.title, entry.speaker, entry.affiliation, entry.venue, entry.time]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function matchesSearchPoster(poster: PosterEntry, q: string): boolean {
  if (!q) return true;
  const hay = [poster.no, poster.presenter, poster.affiliation, poster.title, poster.theme]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function ScheduleRow({ item }: { item: ScheduleEntry }) {
  const badge = TYPE_BADGE[item.type];
  const Icon = badge.icon;
  const isBreak = item.type === "BREAK";

  return (
    <div
      className={`rounded-2xl border p-4 sm:px-5 sm:py-4 transition ${
        isBreak
          ? "bg-slate-50/80 border-slate-200/80"
          : "bg-white border-ice-border hover:border-teal/40 shadow-sm"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5">
        <div className="sm:w-44 shrink-0 flex sm:flex-col items-center sm:items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-heading font-extrabold text-navy whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>{item.time}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-heading font-bold uppercase tracking-wide whitespace-nowrap ${badge.className}`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            {badge.label}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          {item.speaker && item.speaker !== item.title && (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-heading font-extrabold text-sm sm:text-base text-navy">
                {item.speaker}
              </span>
              {item.affiliation && (
                <span className="text-xs font-medium text-teal-dark">
                  {item.affiliation}
                </span>
              )}
            </div>
          )}
          <p
            className={`text-sm leading-relaxed ${
              isBreak ? "font-semibold text-slate-700" : "font-medium text-slate-800"
            }`}
          >
            {item.title}
          </p>
          {item.venue && (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 pt-0.5">
              <MapPin className="w-3.5 h-3.5 text-gold-dark shrink-0" />
              <span>{item.venue}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SessionCard({
  session,
  filteredItems,
}: {
  session: TechnicalSessionGroup;
  filteredItems: ScheduleEntry[];
}) {
  return (
    <div className="rounded-3xl border border-ice-border bg-ice-soft/50 overflow-hidden shadow-soft">
      <div className="bg-navy text-white px-5 py-4 sm:px-6 sm:py-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-gold/20 border border-gold/40 px-3 py-0.5 text-[11px] font-heading font-extrabold uppercase tracking-wider text-gold">
            {session.sessionTitle}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-200">
            <MapPin className="w-3.5 h-3.5 text-gold shrink-0" />
            {session.venue}
          </span>
        </div>

        {session.themeLabel && (
          <h3 className="font-heading font-extrabold text-sm sm:text-base text-white leading-snug">
            {session.themeLabel}
          </h3>
        )}

        {(session.chair || session.coChair) && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-200 pt-1 border-t border-white/10">
            {session.chair && (
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-teal-light shrink-0" />
                <span>
                  <strong className="text-gold-light">Chair:</strong> {session.chair}
                </span>
              </span>
            )}
            {session.coChair && (
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-teal-light shrink-0" />
                <span>
                  <strong className="text-gold-light">Co-Chair:</strong> {session.coChair}
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-5 space-y-2.5">
        {filteredItems.map((item) => (
          <ScheduleRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

export function ProgrammeScheduleClient() {
  const [activeDayId, setActiveDayId] = useState<"day1" | "day2" | "day3">("day1");
  const [activeTrackId, setActiveTrackId] = useState<string>("ALL");
  const [filterKind, setFilterKind] = useState<FilterKind>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const activeDay = useMemo(
    () => PROGRAMME_DAYS.find((d) => d.id === activeDayId) || PROGRAMME_DAYS[0],
    [activeDayId]
  );

  const q = searchQuery.trim().toLowerCase();

  const visibleTracks = useMemo(() => {
    const tracks =
      activeDay.tracks.length > 1 && activeTrackId !== "ALL"
        ? activeDay.tracks.filter((t) => t.id === activeTrackId)
        : activeDay.tracks;

    return tracks
      .map((track) => {
        const blocks = track.blocks
          .map((block) => {
            if (block.kind === "item") {
              if (
                filterKind !== "POSTER" &&
                matchesFilter(block.item.type, filterKind) &&
                matchesSearchEntry(block.item, q)
              ) {
                return block;
              }
              return null;
            }

            const sessionMatch =
              q &&
              [block.session.sessionTitle, block.session.themeLabel, block.session.chair, block.session.coChair]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q);

            const items = block.session.items.filter(
              (item) =>
                filterKind !== "POSTER" &&
                matchesFilter(item.type, filterKind) &&
                (sessionMatch || matchesSearchEntry(item, q))
            );
            if (items.length === 0) return null;
            return { kind: "session" as const, session: block.session, filteredItems: items };
          })
          .filter((b): b is NonNullable<typeof b> => b !== null);

        return { ...track, renderedBlocks: blocks };
      })
      .filter((t) => t.renderedBlocks.length > 0);
  }, [activeDay, activeTrackId, filterKind, q]);

  const visiblePosters = useMemo(() => {
    if (!activeDay.posterSession) return [];
    if (filterKind !== "ALL" && filterKind !== "POSTER") return [];
    return activeDay.posterSession.posters.filter((p) => matchesSearchPoster(p, q));
  }, [activeDay, filterKind, q]);

  const handleSelectDay = (dayId: "day1" | "day2" | "day3") => {
    setActiveDayId(dayId);
    setActiveTrackId("ALL");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Top Overview & Download Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-ice-border shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-teal">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>17 – 19 December 2026 · CUSAT, Kochi</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-navy">
            Official Conference Programme
          </h2>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {PROGRAMME_VENUES.map((venue) => (
              <span
                key={venue}
                className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-1 text-[11px] font-semibold text-navy border border-ice-border"
              >
                <MapPin className="w-3 h-3 text-teal shrink-0" />
                {venue}
              </span>
            ))}
          </div>
        </div>

        <a
          href="/downloads/GEOCON-2026-Schedule.pdf"
          download="GEOCON-2026-Schedule.pdf"
          className="btn-touch shrink-0 h-11 rounded-full bg-gold-gradient text-navy px-6 text-xs sm:text-sm font-heading font-extrabold shadow-md hover:brightness-105 transition whitespace-nowrap inline-flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4 shrink-0" />
          Download Schedule (PDF)
        </a>
      </div>

      {/* Day Tabs + Search & Filters */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-ice-border shadow-soft space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PROGRAMME_DAYS.map((day) => {
            const active = day.id === activeDayId;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => handleSelectDay(day.id)}
                className={`rounded-2xl px-4 py-3 text-left border transition ${
                  active
                    ? "bg-navy text-white border-navy shadow-md"
                    : "bg-ice-soft/70 text-navy border-ice-border hover:bg-ice"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-heading font-extrabold uppercase tracking-wider ${
                      active ? "text-gold" : "text-teal"
                    }`}
                  >
                    {day.dayLabel}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      active ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {day.weekday}
                  </span>
                </div>
                <div className="text-sm sm:text-base font-heading font-extrabold mt-0.5">
                  {day.dateLabel}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search speaker, title, institution, theme, or poster (e.g. P1)..."
              className="w-full rounded-xl border border-ice-border bg-white pl-10 pr-9 py-2 text-sm text-navy placeholder:text-slate-400 focus:border-teal focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-2.5 text-slate-400 hover:text-navy"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "KEY", label: "Plenary & Invited" },
                { id: "ORAL", label: "Oral" },
                { id: "POSTER", label: "Posters" },
                { id: "OTHER", label: "Ceremonies & Meals" },
              ] as Array<{ id: FilterKind; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterKind(f.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-heading font-bold transition whitespace-nowrap ${
                  filterKind === f.id
                    ? "bg-teal text-white shadow-sm"
                    : "bg-ice text-navy hover:bg-ice-border/60"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Parallel Venue Switcher on Day 2 */}
        {activeDay.tracks.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-ice-border">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-500 mr-1">
              Parallel Venues:
            </span>
            <button
              type="button"
              onClick={() => setActiveTrackId("ALL")}
              className={`rounded-full px-3 py-1 text-xs font-heading font-bold transition ${
                activeTrackId === "ALL"
                  ? "bg-navy text-white"
                  : "bg-ice-soft text-navy border border-ice-border hover:bg-ice"
              }`}
            >
              Both Venues
            </button>
            {activeDay.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setActiveTrackId(track.id)}
                className={`rounded-full px-3 py-1 text-xs font-heading font-bold transition ${
                  activeTrackId === track.id
                    ? "bg-navy text-white"
                    : "bg-ice-soft text-navy border border-ice-border hover:bg-ice"
                }`}
              >
                {track.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Content */}
      {visibleTracks.length === 0 && visiblePosters.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-ice-border text-center space-y-2 shadow-soft">
          <p className="font-heading font-bold text-navy text-base">
            No sessions match your current filter
          </p>
          <p className="text-xs sm:text-sm text-slate-500">
            Try clearing the search box or switching the filter to &ldquo;All&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleTracks.map((track) => (
            <div key={track.id} className="space-y-4">
              {activeDay.tracks.length > 1 && (
                <div className="flex items-center gap-2.5 px-1">
                  <MapPin className="w-4 h-4 text-teal shrink-0" />
                  <h3 className="text-base sm:text-lg font-heading font-extrabold text-navy">
                    {track.venue}
                  </h3>
                </div>
              )}

              <div className="space-y-4">
                {track.renderedBlocks.map((block) =>
                  block.kind === "item" ? (
                    <ScheduleRow key={block.item.id} item={block.item} />
                  ) : (
                    <SessionCard
                      key={block.session.id}
                      session={block.session}
                      filteredItems={block.filteredItems}
                    />
                  )
                )}
              </div>
            </div>
          ))}

          {/* Poster Session */}
          {activeDay.posterSession && visiblePosters.length > 0 && (
            <div className="rounded-3xl border border-ice-border bg-white overflow-hidden shadow-card">
              <div className="bg-gradient-to-r from-navy to-teal-dark text-white px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-gold text-navy px-3 py-0.5 text-[11px] font-heading font-extrabold uppercase tracking-wider">
                      {activeDay.posterSession.title}
                    </span>
                    {activeDay.posterSession.note && (
                      <span className="text-xs font-semibold text-gold-light">
                        ({activeDay.posterSession.note})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-gold shrink-0" />
                      {activeDay.posterSession.time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-gold shrink-0" />
                      {activeDay.posterSession.venue}
                    </span>
                  </div>
                </div>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-heading font-bold">
                  {visiblePosters.length} {visiblePosters.length === 1 ? "Poster" : "Posters"}
                </span>
              </div>

              <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visiblePosters.map((poster) => (
                  <div
                    key={poster.no}
                    className="rounded-2xl border border-ice-border bg-ice-soft/40 p-4 space-y-2 hover:border-teal/40 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-lg bg-navy text-gold px-2.5 py-0.5 text-xs font-heading font-extrabold">
                        {poster.no}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-teal/10 text-teal-dark px-2.5 py-0.5 text-[10px] font-heading font-bold uppercase">
                        {poster.theme}
                      </span>
                    </div>
                    <div>
                      <div className="font-heading font-extrabold text-sm text-navy">
                        {poster.presenter}
                      </div>
                      {poster.affiliation && (
                        <div className="text-xs text-teal-dark font-medium">
                          {poster.affiliation}
                        </div>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {poster.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
