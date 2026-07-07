import type { TripPreferences } from "@/lib/types";

const LABELS: Record<keyof TripPreferences, string> = {
  destination: "Destination",
  startDate: "Start",
  endDate: "End",
  budget: "Budget",
  travelers: "Travelers",
  interests: "Interests",
  hotelPreferences: "Hotel",
  foodPreferences: "Food",
  activityPreferences: "Activities",
};

function formatValue(value: TripPreferences[keyof TripPreferences]): string {
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

export default function PreferencesPanel({ preferences }: { preferences: TripPreferences }) {
  const entries = (Object.keys(LABELS) as (keyof TripPreferences)[]).filter(
    (key) => preferences[key] !== undefined && preferences[key] !== ""
  );

  if (entries.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900">
      <span className="mr-1 font-medium text-zinc-500 dark:text-zinc-400">
        What Atlas remembers:
      </span>
      {entries.map((key) => (
        <span
          key={key}
          className="rounded-full bg-white px-2.5 py-1 text-zinc-700 shadow-sm dark:bg-zinc-800 dark:text-zinc-300"
        >
          <span className="font-medium">{LABELS[key]}:</span> {formatValue(preferences[key])}
        </span>
      ))}
    </div>
  );
}
