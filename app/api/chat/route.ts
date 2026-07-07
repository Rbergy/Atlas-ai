import { NextRequest, NextResponse } from "next/server";
import { runAtlasTurn } from "@/lib/claude";
import {
  SESSION_COOKIE,
  createSessionId,
  isValidSessionId,
  loadSession,
  mergePreferences,
  saveSession,
} from "@/lib/memory";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function getSessionId(request: NextRequest): { sessionId: string; isNew: boolean } {
  const cookieValue = request.cookies.get(SESSION_COOKIE)?.value;
  if (isValidSessionId(cookieValue)) {
    return { sessionId: cookieValue, isNew: false };
  }
  return { sessionId: createSessionId(), isNew: true };
}

function withSessionCookie(response: NextResponse, sessionId: string, isNew: boolean) {
  if (isNew) {
    response.cookies.set(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });
  }
  return response;
}

// Hydrate the chat UI with any existing session on page load.
export async function GET(request: NextRequest) {
  const { sessionId, isNew } = getSessionId(request);
  const session = loadSession(sessionId);

  return withSessionCookie(
    NextResponse.json({
      messages: session.messages,
      preferences: session.preferences,
      itinerary: session.itinerary,
    }),
    sessionId,
    isNew
  );
}

export async function POST(request: NextRequest) {
  const { sessionId, isNew } = getSessionId(request);

  let body: { message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const userMessage = body.message?.trim();
  if (!userMessage) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const session = loadSession(sessionId);
  session.sessionId = sessionId;
  session.messages.push({ role: "user", content: userMessage });

  let result;
  try {
    result = await runAtlasTurn(session.messages, session.preferences);
  } catch (err) {
    console.error("Claude API call failed:", err);
    return withSessionCookie(
      NextResponse.json(
        { error: "Atlas is having trouble responding right now. Please try again." },
        { status: 502 }
      ),
      sessionId,
      isNew
    );
  }

  session.preferences = mergePreferences(session.preferences, result.preferenceUpdates);
  if (result.itinerary) {
    session.itinerary = result.itinerary;
  }
  session.messages.push({ role: "assistant", content: result.reply });
  saveSession(session);

  return withSessionCookie(
    NextResponse.json({
      reply: result.reply,
      preferences: session.preferences,
      itinerary: session.itinerary,
    }),
    sessionId,
    isNew
  );
}
