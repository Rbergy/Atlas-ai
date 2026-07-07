import type { Itinerary } from "@/lib/types";

const TYPE_LABEL: Record<string, string> = {
  flight: "✈ Flight",
  hotel: "🏨 Hotel",
  restaurant: "🍽 Restaurant",
  activity: "📍 Activity",
  transit: "🚗 Transit",
};

export default function ItineraryView({ itinerary }: { itinerary: Itinerary }) {
  return (
    <div className="w-full rounded-2xl border border-zinc-200 bg-white p-5 text-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {itinerary.destination}
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400">
          {itinerary.startDate} → {itinerary.endDate}
        </p>
      </div>

      <div className="mb-4 space-y-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
        <p className="font-medium text-zinc-700 dark:text-zinc-300">✈ Flight (placeholder)</p>
        <p className="text-zinc-600 dark:text-zinc-400">{itinerary.flightPlaceholder}</p>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 font-medium text-zinc-700 dark:text-zinc-300">
            🏨 Hotel suggestions (placeholder)
          </p>
          <ul className="list-inside list-disc space-y-1 text-zinc-600 dark:text-zinc-400">
            {itinerary.hotelSuggestions.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1 font-medium text-zinc-700 dark:text-zinc-300">
            🍽 Restaurant suggestions (placeholder)
          </p>
          <ul className="list-inside list-disc space-y-1 text-zinc-600 dark:text-zinc-400">
            {itinerary.restaurantSuggestions.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mb-4 space-y-4">
        {itinerary.days.map((day, i) => (
          <div key={i}>
            <p className="mb-2 font-medium text-zinc-700 dark:text-zinc-300">{day.date}</p>
            <div className="space-y-2">
              {day.items.map((item, j) => (
                <div
                  key={j}
                  className="flex gap-3 rounded-lg border border-zinc-100 p-2.5 dark:border-zinc-800"
                >
                  <span className="w-16 shrink-0 text-zinc-400">{item.time}</span>
                  <div>
                    <p className="text-zinc-800 dark:text-zinc-200">
                      <span className="mr-1">{TYPE_LABEL[item.type] ?? item.type}</span>
                      {item.title}
                    </p>
                    <p className="text-zinc-500 dark:text-zinc-400">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
        <p className="mb-2 font-medium text-zinc-700 dark:text-zinc-300">
          Estimated budget (rough, placeholder)
        </p>
        <div className="grid grid-cols-2 gap-y-1 text-zinc-600 dark:text-zinc-400 sm:grid-cols-4">
          <span>Flights: {itinerary.estimatedBudget.flights}</span>
          <span>Hotel: {itinerary.estimatedBudget.hotel}</span>
          <span>Food: {itinerary.estimatedBudget.food}</span>
          <span>Activities: {itinerary.estimatedBudget.activities}</span>
        </div>
        <p className="mt-2 font-semibold text-zinc-800 dark:text-zinc-200">
          Total: {itinerary.estimatedBudget.total}
        </p>
      </div>
    </div>
  );
}
