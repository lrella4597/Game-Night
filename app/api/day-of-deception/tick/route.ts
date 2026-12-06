import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendMission } from "@/lib/day-of-deception/missionSender";
import { adminClient } from "@/lib/supabase/admin";
import { MISSION_WINDOW_MS, releasePublicClue } from "@/lib/day-of-deception/clues";
import {
  BREAKFAST_LOG,
  MURDER_LOG_MARK,
  callBreakfast,
  forceFinishBreakfast,
  lastLogAt,
} from "@/lib/day-of-deception/rounds";
import { FREESTYLE_CADENCE_MIN, gameMode } from "@/lib/day-of-deception/settings";

// Automatic missions and mission deadlines. Called every few minutes by the scheduled function in
// netlify/functions/dod-tick.mts. For each game that's underway with a mission
// cadence set (every 30 / 45 / 60 minutes), sends the next mission once it's
// due, so missions keep arriving all day without the host doing anything.
// Also expires missions an Imposter didn't finish in time, which releases a
// public clue to everyone.
//
// It also keeps the game moving without the host:
//   - one-day games: a few minutes after the Imposters' murder, everyone is
//     called together to check in (weekend games wait for the host, since
//     breakfast there really is the next morning)
//   - anyone who hasn't checked in after 10 minutes stops holding up the reveal
//
// Safe to call any time: it only ever sends a mission that is already due, so
// extra calls can't send extra missions. Running regularly also keeps the
// Supabase project from pausing for inactivity.

const ACTIVE_PHASES = ["freeplay", "event_active"];
// Long enough for a weekend game (Friday to Sunday)
const MAX_GAME_AGE_MS = 4 * 24 * 60 * 60 * 1000;
// A tick runs every 5 minutes; send when within a minute of due so a mission
// set for every 30 minutes doesn't slip to 35.
const GRACE_MS = 60 * 1000;
// The murder is announced about this long after it happens, so nobody can
// tie the alert to the moment someone got tossed an apple.
const BREAKFAST_AFTER_MS = 5 * 60 * 1000;
const BREAKFAST_WAIT_MS = 10 * 60 * 1000;

async function tick() {
  const supabase =
    adminClient() ??
    createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
  const now = Date.now();

  const { data: sessions, error } = await supabase
    .from("traitors_day_sessions")
    // "*" so a database missing the optional mission_pack column still works
    .select("*")
    .eq("status", "active")
    .gte("started_at", new Date(now - MAX_GAME_AGE_MS).toISOString());
  if (error) throw error;

  const results: { sessionId: string; sent?: string; skipped?: string; expired?: number }[] = [];
  for (const session of sessions || []) {
    try {
      const { data: gs } = await supabase
        .from("traitors_day_game_state")
        .select("*")
        .eq("session_id", session.id)
        .single();
      if (!gs || !ACTIVE_PHASES.includes(gs.phase)) {
        results.push({ sessionId: session.id, skipped: `phase ${gs?.phase ?? "unknown"}` });
        continue;
      }
      // Good night: no missions and no mission timers until Good morning
      if (session.missions_paused) {
        results.push({ sessionId: session.id, skipped: "paused overnight" });
        continue;
      }

      // The murder: call everyone together, and don't wait forever on check-ins
      if (gs.murder_status === "chosen" && session.game_length !== "weekend") {
        const doneAt =
          (await lastLogAt(supabase, session.id, MURDER_LOG_MARK)) ?? new Date(gs.updated_at ?? now).getTime();
        if (now - doneAt >= BREAKFAST_AFTER_MS - GRACE_MS) {
          const { data: players } = await supabase.from("traitors_day_players").select("*").eq("session_id", session.id);
          await callBreakfast(supabase, session, gs, players || []);
        }
      } else if (gs.murder_status === "breakfast") {
        const calledAt =
          (await lastLogAt(supabase, session.id, BREAKFAST_LOG)) ?? new Date(gs.updated_at ?? now).getTime();
        if (now - calledAt >= BREAKFAST_WAIT_MS - GRACE_MS) {
          const { data: players } = await supabase.from("traitors_day_players").select("*").eq("session_id", session.id);
          await forceFinishBreakfast(supabase, session.id, gs, players || []);
        }
      }

      // Missed missions: public clue for everyone
      const { data: open } = await supabase
        .from("traitors_day_missions")
        .select("id, created_at")
        .eq("session_id", session.id)
        .eq("is_completed", false)
        .eq("expired", false)
        .lt("created_at", new Date(now - MISSION_WINDOW_MS).toISOString());
      let expired = 0;
      for (const m of open || []) {
        if (await releasePublicClue(supabase, session.id, m.id)) expired++;
      }

      // Freestyle has no events, so missions come faster and never switch off
      const cadenceMin =
        gameMode(session) === "freestyle"
          ? FREESTYLE_CADENCE_MIN
          : ["30", "45", "60"].includes(session.mission_cadence)
            ? Number(session.mission_cadence)
            : null;
      if (cadenceMin === null) {
        results.push({ sessionId: session.id, skipped: "manual missions", expired });
        continue;
      }

      const { data: last } = await supabase
        .from("traitors_day_missions")
        .select("created_at")
        .eq("session_id", session.id)
        // Event objectives don't count toward the mission schedule
        .not("mission_category", "like", "event:%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const lastAt = new Date(last?.created_at ?? session.started_at ?? now).getTime();
      const dueAt = lastAt + cadenceMin * 60 * 1000;
      if (now < dueAt - GRACE_MS) {
        results.push({ sessionId: session.id, skipped: `next in ${Math.round((dueAt - now) / 60000)} min`, expired });
        continue;
      }

      const sent = await sendMission(supabase, session);
      results.push({ sessionId: session.id, sent: sent.missionId, expired });
    } catch (err) {
      console.error(`dod tick: session ${session.id} failed:`, err);
      results.push({ sessionId: session.id, skipped: "error" });
    }
  }
  return results;
}

async function handler() {
  try {
    const results = await tick();
    console.log("dod tick:", JSON.stringify(results));
    return NextResponse.json({ ok: true, games: results.length, results });
  } catch (err) {
    console.error("dod tick failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
