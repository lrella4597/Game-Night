import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { dataClient } from "@/lib/supabase/admin";
import { getRandomEvent } from "@/lib/day-of-deception/events";
import { sendPushToPlayer, sendPushToSession } from "@/lib/push";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const db = dataClient(supabase);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sessionId, eventTemplate } = await req.json();

    // Verify host owns session + fetch custom event pack
    const { data: session } = await db
      .from("traitors_day_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (!session || session.host_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Get current game state to exclude current event from random selection
    const { data: gameState } = await db
      .from("traitors_day_game_state")
      .select("current_event_index, current_event_template")
      .eq("session_id", sessionId)
      .single();

    // Pick event template - check custom pack first
    const customEventPack = session.event_pack as { name: string; instructions: string; durationMinutes: number; deceiverSecretMission?: string }[] | null;
    let event: { name: string; instructions: string; durationMinutes: number; deceiverSecretMission?: string | null };

    if (eventTemplate && customEventPack && customEventPack.length > 0) {
      // Look in custom pack first for the named template
      const customEvent = customEventPack.find((e) => e.name === eventTemplate);
      if (customEvent) {
        event = { ...customEvent, deceiverSecretMission: customEvent.deceiverSecretMission ?? null };
      } else {
        // Fall back to built-in templates
        const { EVENT_TEMPLATES } = await import("@/lib/day-of-deception/events");
        const builtIn = EVENT_TEMPLATES.find((e) => e.name === eventTemplate);
        if (!builtIn) {
          return NextResponse.json({ error: "Event template not found" }, { status: 404 });
        }
        event = builtIn;
      }
    } else if (eventTemplate) {
      // No custom pack, use built-in templates
      const { EVENT_TEMPLATES } = await import("@/lib/day-of-deception/events");
      const builtIn = EVENT_TEMPLATES.find((e) => e.name === eventTemplate);
      if (!builtIn) {
        return NextResponse.json({ error: "Event template not found" }, { status: 404 });
      }
      event = builtIn;
    } else if (customEventPack && customEventPack.length > 0) {
      // Random from custom pack, excluding current event
      const exclude = gameState?.current_event_template || "";
      const available = customEventPack.filter((e) => e.name !== exclude);
      const pick = available.length > 0
        ? available[Math.floor(Math.random() * available.length)]
        : customEventPack[Math.floor(Math.random() * customEventPack.length)];
      event = { ...pick, deceiverSecretMission: pick.deceiverSecretMission ?? null };
    } else {
      // Fall back to default random event
      const exclude = gameState?.current_event_template ? [gameState.current_event_template] : [];
      event = getRandomEvent(exclude);
    }

    const newEventIndex = (gameState?.current_event_index ?? 0) + 1;

    // Update game state
    await db
      .from("traitors_day_game_state")
      .update({
        phase: "event_active",
        current_event_template: event.name,
        event_started_at: new Date().toISOString(),
        event_duration_seconds: event.durationMinutes * 60,
        current_event_index: newEventIndex,
        last_action: "event_started",
      })
      .eq("session_id", sessionId);

    // The event's secret objective becomes a real mission for each Imposter, so
    // they can mark it done (it counts toward a double vote) or miss it like any other.
    if (event.deceiverSecretMission) {
      const { data: traitorRows } = await db
        .from("traitors_day_players")
        .select("*")
        .eq("session_id", sessionId)
        .eq("role", "traitor");
      const traitors = (traitorRows || []).filter((t) => !t.eliminated);
      if (traitors && traitors.length > 0) {
        const { error: objErr } = await db.from("traitors_day_missions").insert(
          traitors.map((t) => ({
            session_id: sessionId,
            player_id: t.id,
            mission_text: event.deceiverSecretMission,
            mission_category: `event:${event.name}`,
            is_completed: false,
          }))
        );
        if (objErr) console.error("Event objective insert error:", objErr);
        // Generic on purpose: lock screens are easy to glance at
        await Promise.allSettled(
          traitors.map((t) =>
            sendPushToPlayer(db, sessionId, t.id, {
              title: "🔒 Check My secret",
              body: "Make sure nobody's looking first.",
              tag: "secret",
            })
          )
        );
      }
    }

    await sendPushToSession(db, sessionId, {
      title: `📣 New Event: ${event.name}`,
      body: "Check your phone — a group event has started!",
      tag: "event",
    });

    return NextResponse.json({
      eventName: event.name,
      instructions: event.instructions,
      durationMinutes: event.durationMinutes,
      deceiverSecretMission: event.deceiverSecretMission || null,
    });
  } catch (err) {
    console.error("Start event error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
