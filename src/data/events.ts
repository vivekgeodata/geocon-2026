export type EventIconName =
  | "mic"
  | "messages"
  | "presentation"
  | "music"
  | "users"
  | "utensils";

export interface EventHighlightItem {
  id: string;
  label: string;
  icon: EventIconName;
}

export const EVENT_HIGHLIGHTS: readonly EventHighlightItem[] = [
  {
    id: "plenary-invited-talks",
    label: "Plenary & Invited Talks",
    icon: "mic",
  },
  {
    id: "panel-discussions",
    label: "Panel Discussions",
    icon: "messages",
  },
  {
    id: "oral-poster-presentations",
    label: "Presentations",
    icon: "presentation",
  },
  {
    id: "cultural-events",
    label: "Cultural Events",
    icon: "music",
  },
  {
    id: "alumni-meet",
    label: "Alumni Meet",
    icon: "users",
  },
  {
    id: "lunch-gala-dinner",
    label: "Lunch & Gala Dinner",
    icon: "utensils",
  },
] as const;
