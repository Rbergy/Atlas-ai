import type Anthropic from "@anthropic-ai/sdk";

// Called incrementally as the user answers questions, so preferences persist
// even if the conversation never reaches a full itinerary.
export const SAVE_PREFERENCES_TOOL: Anthropic.Tool = {
  name: "save_preferences",
  description:
    "Save or update structured trip preferences extracted from the conversation so far. " +
    "Call this every time the user reveals new or changed information, even partial. " +
    "Only include fields you actually learned in this turn — omit fields you don't have new info for.",
  input_schema: {
    type: "object",
    properties: {
      destination: { type: "string", description: "City, region, or country the user wants to visit" },
      startDate: { type: "string", description: "Trip start date, ISO format (YYYY-MM-DD) if known" },
      endDate: { type: "string", description: "Trip end date, ISO format (YYYY-MM-DD) if known" },
      budget: { type: "string", description: "Total budget or per-person budget, with currency, e.g. '$3000 per person'" },
      travelers: { type: "number", description: "Number of people traveling" },
      interests: {
        type: "array",
        items: { type: "string" },
        description: "General travel interests, e.g. 'hiking', 'museums', 'nightlife', 'relaxation'",
      },
      hotelPreferences: { type: "string", description: "Accommodation style, e.g. 'boutique hotel, central location, mid-range'" },
      foodPreferences: { type: "string", description: "Dietary needs and food interests, e.g. 'vegetarian, loves street food'" },
      activityPreferences: { type: "string", description: "Preferred pace and activity types, e.g. 'relaxed pace, mostly outdoors'" },
    },
  },
};

// Called once the model has gathered enough of the fields above (or the user
// explicitly asks for the plan) to produce a full day-by-day itinerary.
export const GENERATE_ITINERARY_TOOL: Anthropic.Tool = {
  name: "generate_itinerary",
  description:
    "Generate the complete trip itinerary once you have enough information: at minimum " +
    "destination, dates, budget, and traveler count, plus a reasonable sense of preferences. " +
    "Flights, hotels, and restaurants are placeholders in this prototype — describe realistic " +
    "options in plain language rather than real bookable listings.",
  input_schema: {
    type: "object",
    properties: {
      destination: { type: "string" },
      startDate: { type: "string" },
      endDate: { type: "string" },
      flightPlaceholder: {
        type: "string",
        description: "One or two sentences describing a plausible flight option (airline style/route/stops), clearly a placeholder",
      },
      hotelSuggestions: {
        type: "array",
        items: { type: "string" },
        description: "2-3 short hotel suggestions matching stated preferences, each a placeholder description not a real property",
      },
      restaurantSuggestions: {
        type: "array",
        items: { type: "string" },
        description: "3-5 short restaurant suggestions matching food preferences, placeholders not real bookable listings",
      },
      days: {
        type: "array",
        description: "One entry per day of the trip",
        items: {
          type: "object",
          properties: {
            date: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  time: { type: "string", description: "e.g. '9:00 AM'" },
                  title: { type: "string" },
                  description: { type: "string" },
                  type: {
                    type: "string",
                    enum: ["flight", "hotel", "restaurant", "activity", "transit"],
                  },
                },
                required: ["time", "title", "description", "type"],
              },
            },
          },
          required: ["date", "items"],
        },
      },
      estimatedBudget: {
        type: "object",
        properties: {
          flights: { type: "string" },
          hotel: { type: "string" },
          food: { type: "string" },
          activities: { type: "string" },
          total: { type: "string" },
        },
        required: ["flights", "hotel", "food", "activities", "total"],
      },
    },
    required: [
      "destination",
      "startDate",
      "endDate",
      "flightPlaceholder",
      "hotelSuggestions",
      "restaurantSuggestions",
      "days",
      "estimatedBudget",
    ],
  },
};

export const ATLAS_TOOLS: Anthropic.Tool[] = [SAVE_PREFERENCES_TOOL, GENERATE_ITINERARY_TOOL];
