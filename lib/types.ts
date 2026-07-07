// Shared types for Atlas AI MVP.
// These describe the shape of data that flows between the chat UI,
// the Claude API route, and the local file-based memory store.

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

// Structured trip info extracted from conversation via Claude tool use.
// Fields start undefined and fill in as the user answers questions.
export interface TripPreferences {
  destination?: string;
  startDate?: string;
  endDate?: string;
  budget?: string;
  travelers?: number;
  interests?: string[];
  hotelPreferences?: string;
  foodPreferences?: string;
  activityPreferences?: string;
}

export interface ItineraryDayItem {
  time: string;
  title: string;
  description: string;
  type: "flight" | "hotel" | "restaurant" | "activity" | "transit";
}

export interface ItineraryDay {
  date: string;
  items: ItineraryDayItem[];
}

export interface Itinerary {
  destination: string;
  startDate: string;
  endDate: string;
  flightPlaceholder: string;
  hotelSuggestions: string[];
  restaurantSuggestions: string[];
  days: ItineraryDay[];
  estimatedBudget: {
    flights: string;
    hotel: string;
    food: string;
    activities: string;
    total: string;
  };
}

// Everything persisted to disk per session (data/users/<sessionId>.json).
export interface UserSession {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  preferences: TripPreferences;
  itinerary: Itinerary | null;
}
