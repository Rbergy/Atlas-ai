import Anthropic from "@anthropic-ai/sdk";
import { ATLAS_TOOLS } from "./tools";
import type { ChatMessage, Itinerary, TripPreferences } from "./types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MODEL = "claude-sonnet-5";
const MAX_TOOL_ITERATIONS = 5;
const MAX_TOKENS = 8192;

const SYSTEM_PROMPT = `You are Atlas, a friendly and detail-oriented AI travel agent.

Your job is to plan a great trip for the user, but you must gather enough information
before proposing anything. Ask clear, specific questions — one or two at a time, not a
giant list — covering whatever you don't yet know about:
- destination
- travel dates (or rough timeframe)
- budget
- number of travelers
- general interests (e.g. outdoors, museums, nightlife, relaxation)
- hotel preferences (style, area, budget tier)
- food preferences (dietary needs, cuisine interests)
- activity preferences (pace, physical intensity, must-see types of things)

Whenever the user reveals any of this information, call save_preferences immediately with
just the new fields, even if you're about to keep asking more questions.

Once you have destination, dates, budget, and traveler count, plus a reasonable read on
their preferences (you don't need every single field filled), call generate_itinerary to
produce the full day-by-day plan. Do not call generate_itinerary before then — keep asking
questions instead. This is a prototype, so flights/hotels/restaurants are clearly-labeled
placeholders, not real bookable listings.

After calling a tool, briefly confirm in plain text what you captured or generated — don't
just go silent. Keep your tone warm and concise, like a knowledgeable travel agent, not a form.`;

// A tool-only turn (e.g. cut off right after a tool call, with no trailing
// text) would otherwise surface as a blank chat bubble.
function finalReply(textParts: string[], itinerary: Itinerary | null): string {
  const text = textParts.join("\n").trim();
  if (text) return text;
  return itinerary
    ? "Here's your itinerary!"
    : "Got it, thanks — tell me more whenever you're ready.";
}

export interface AtlasTurnResult {
  reply: string;
  preferenceUpdates: Partial<TripPreferences>;
  itinerary: Itinerary | null;
}

function toAnthropicMessages(messages: ChatMessage[]): Anthropic.MessageParam[] {
  return messages.map((m) => ({ role: m.role, content: m.content }));
}

// Guards against a tool call landing mid-generation (e.g. cut off by max_tokens
// on a long itinerary) — without this, a partial object with no `days` would
// reach the UI and crash ItineraryView's .map() calls.
function isCompleteItinerary(candidate: unknown): candidate is Itinerary {
  if (!candidate || typeof candidate !== "object") return false;
  const c = candidate as Record<string, unknown>;
  const budget = c.estimatedBudget as Record<string, unknown> | undefined;
  return (
    typeof c.destination === "string" &&
    typeof c.startDate === "string" &&
    typeof c.endDate === "string" &&
    typeof c.flightPlaceholder === "string" &&
    Array.isArray(c.hotelSuggestions) &&
    Array.isArray(c.restaurantSuggestions) &&
    Array.isArray(c.days) &&
    c.days.length > 0 &&
    !!budget &&
    typeof budget.total === "string"
  );
}

export async function runAtlasTurn(
  conversation: ChatMessage[],
  currentPreferences: TripPreferences
): Promise<AtlasTurnResult> {
  const messages: Anthropic.MessageParam[] = toAnthropicMessages(conversation);
  const preferenceUpdates: Partial<TripPreferences> = {};
  let itinerary: Itinerary | null = null;

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: `${SYSTEM_PROMPT}\n\nKnown preferences so far:\n${JSON.stringify(
        { ...currentPreferences, ...preferenceUpdates },
        null,
        2
      )}`,
      tools: ATLAS_TOOLS,
      messages,
    });

    const textParts = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text);
    const toolUses = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    );

    if (toolUses.length === 0) {
      return { reply: finalReply(textParts, itinerary), preferenceUpdates, itinerary };
    }

    messages.push({ role: "assistant", content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const toolUse of toolUses) {
      if (toolUse.name === "save_preferences") {
        Object.assign(preferenceUpdates, toolUse.input as Partial<TripPreferences>);
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: "Preferences saved.",
        });
      } else if (toolUse.name === "generate_itinerary") {
        if (isCompleteItinerary(toolUse.input)) {
          itinerary = toolUse.input;
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: "Itinerary generated and shown to the user.",
          });
        } else {
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content:
              "That call was incomplete (missing required fields like days or estimatedBudget, " +
              "likely from running out of output length). Call generate_itinerary again with " +
              "shorter descriptions so the full response fits.",
            is_error: true,
          });
        }
      } else {
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: "Unknown tool.",
          is_error: true,
        });
      }
    }

    messages.push({ role: "user", content: toolResults });

    if (response.stop_reason !== "tool_use") {
      return { reply: finalReply(textParts, itinerary), preferenceUpdates, itinerary };
    }
  }

  return {
    reply:
      "I've got a lot captured, but let's pin down a few more details before I finalize the plan.",
    preferenceUpdates,
    itinerary,
  };
}
