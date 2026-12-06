"use client";

import React, { useEffect, useState } from "react";
import { Avatar, Button, Card, Eyebrow, Icon } from "../ui";
import { TraitorMissions } from "./DayPlayerFreeplay";
import type { DayMission } from "@/lib/day-of-deception/types";

export interface SecretMurder {
  status: string | null;
  method?: string | null;
  chosenName?: string | null;
  byName?: string | null;
}

export interface SecretExtras {
  // Anyone: double votes and truth checks won in events (Traitors also earn
  // a double vote every 3 missions)
  daggers?: number;
  daggerArmed?: boolean;
  truthChecks?: number;
  // Traitors after a Traitor is banished: offer someone a place
  recruit?: { status: string | null; targetName: string | null } | null;
  // Anyone: the Traitors want you
  recruitOffer?: boolean;
  // A Traitor in a game where Traitors aren't told who each other are
  blind?: boolean;
}

interface PlayerLite {
  id: string;
  displayName: string;
  avatarColor: string;
  eliminated?: string | null;
  shield?: boolean;
}

interface Props {
  sessionId: string;
  playerId: string;
  playerToken: string;
  role: "traitor" | "faithful" | null;
  fellowTraitors: { id: string; displayName: string; eliminated?: string | null }[];
  missions: DayMission[];
  murder: SecretMurder;
  extras: SecretExtras;
  players: PlayerLite[];
  eliminated: string | null;
  onCompleteMission: (missionId: string) => Promise<void>;
  onAction: (action: string, extra?: Record<string, unknown>) => Promise<unknown>;
}

// Closes by itself so a phone left on the table doesn't give anyone away
const AUTO_HIDE_MS = 30_000;

// "Look Faithful": for this long a Traitor's My secret is identical to a
// Faithful's, with no way to switch it back. So "show me your phone" proves
// nothing about anyone, and there's no point asking.
const COVER_MS = 3 * 60 * 1000;
const coverKey = (sessionId: string) => `day-of-deception-cover-until-${sessionId}`;

function readCover(sessionId: string): number {
  try {
    const until = Number(localStorage.getItem(coverKey(sessionId)) || 0);
    return until > Date.now() ? until : 0;
  } catch {
    return 0;
  }
}

/**
 * Everything secret, behind one button that looks the same for every player.
 * Nothing role-specific is ever on the main screen, and once the game has
 * started the role itself is never shown again: you see it once, at the
 * reveal.
 */
export default function DayPlayerSecrets(props: Props) {
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(0);
  const [coverUntil, setCoverUntil] = useState(0);

  useEffect(() => {
    if (!coverUntil) return;
    const t = setTimeout(() => setCoverUntil(0), Math.max(0, coverUntil - Date.now()));
    return () => clearTimeout(t);
  }, [coverUntil]);

  function startCover() {
    const until = Date.now() + COVER_MS;
    try {
      localStorage.setItem(coverKey(props.sessionId), String(until));
    } catch {}
    setCoverUntil(until);
  }

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), AUTO_HIDE_MS);
    const hide = () => {
      if (document.visibilityState !== "visible") setOpen(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [open, touched]);

  return (
    <>
      <button
        onClick={() => {
          // Re-read each time it opens, so the cover ends on time
          setCoverUntil(readCover(props.sessionId));
          setOpen(true);
        }}
        className="mb-6 flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3.5 text-left transition-colors hover:bg-white/[0.06]"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70">
          <Icon name="lock" className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-white">My secret</span>
          <span className="block text-xs text-white/45">Anything only you should see. Check nobody&apos;s looking.</span>
        </span>
        <Icon name="arrow" className="h-4 w-4 text-white/40" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0A0A0D]"
          onPointerDown={() => setTouched((n) => n + 1)}
        >
          <div className="mx-auto max-w-md px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
            <div className="flex items-center justify-between">
              <Eyebrow>My secret</Eyebrow>
              <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
                Hide
              </Button>
            </div>
            <SecretBody {...props} covered={coverUntil > 0} onCover={startCover} />
            <p className="mt-8 text-center text-[11px] text-white/30">Hides by itself after 30 seconds.</p>
          </div>
        </div>
      )}
    </>
  );
}

function SecretBody({
  playerId,
  role,
  fellowTraitors,
  missions,
  murder,
  extras,
  players,
  eliminated,
  onCompleteMission,
  onAction,
  covered,
  onCover,
}: Props & { covered: boolean; onCover: () => void }) {
  // While covered, a Traitor's screen is a Faithful's screen
  const isTraitor = role === "traitor" && !covered;
  const offered = !!extras.recruitOffer && role !== "traitor";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [truthPicks, setTruthPicks] = useState<string[]>([]);
  const [truthResult, setTruthResult] = useState<string | null>(null);

  async function act(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = (await onAction(action, extra)) as { text?: string } | undefined;
      if (action === "truth_check" && res?.text) {
        setTruthResult(res.text);
        setTruthPicks([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Try again");
    } finally {
      setBusy(false);
    }
  }

  const traitorIds = [playerId, ...fellowTraitors.map((t) => t.id)];
  const faithfulTargets = players.filter(
    (p) => !p.eliminated && !p.shield && !traitorIds.includes(p.id)
  );

  return (
    <div className="mt-6 space-y-5">
      {isTraitor && (fellowTraitors.length > 0 || extras.blind) && (
        <p className="text-sm text-white/55">
          {extras.blind
            ? "You don't know who the other Traitors are. Work it out."
            : `With ${fellowTraitors.map((t) => `${t.displayName}${t.eliminated ? ` (${t.eliminated})` : ""}`).join(", ")}`}
        </p>
      )}
      {eliminated && <p className="text-sm text-white/45">You&apos;re out of the game.</p>}

      {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

      {/* The Traitors want you */}
      {offered && !eliminated && (
        <Card tone="deceiver" className="p-5">
          <Eyebrow className="!text-rose-300/90">An offer</Eyebrow>
          <p className="mt-3 text-[17px] leading-snug text-white">The Traitors want you to join them.</p>
          <p className="mt-2 text-sm text-white/55">
            Say yes and you become a Traitor from now on. Say no and you stay Faithful, but they&apos;ll know you
            turned them down.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="danger" disabled={busy} onClick={() => act("recruit_answer", { targetId: "yes" })}>
              Join them
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => act("recruit_answer", { targetId: "no" })}>
              Stay Faithful
            </Button>
          </div>
        </Card>
      )}

      {!isTraitor && !offered && (
        <Card className="p-5">
          <p className="text-[15px] leading-relaxed text-white/70">
            Nothing here right now. Anything that&apos;s only for you will show up on this screen.
          </p>
        </Card>
      )}

      {isTraitor && !eliminated && (
        <>
          {/* Murder in plain sight */}
          {(murder.status === "open" || murder.status === "chosen") && (
            <Card tone="deceiver" className="p-5">
              <div className="flex items-center gap-2">
                <Icon name="dagger" className="h-4 w-4 text-rose-300" />
                <Eyebrow className="!text-rose-300/90">Murder in plain sight</Eyebrow>
              </div>
              {murder.status === "chosen" ? (
                <p className="mt-3 text-[15px] text-white">
                  Done: {murder.byName ?? "a Traitor"} got <span className="font-semibold">{murder.chosenName}</span>. It&apos;s
                  revealed at breakfast. Act surprised.
                </p>
              ) : (
                <>
                  <p className="mt-3 text-[17px] leading-snug text-white">&ldquo;{murder.method}&rdquo;</p>
                  <p className="mt-2 text-sm text-white/55">
                    {extras.blind
                      ? "Any Traitor can do it, to any player without a shield. Pick another Traitor by mistake and the murder fails. In front of everyone, casually. Then tap who you got."
                      : "Any Traitor can do it, to any Faithful player without a shield. In front of everyone, casually. Then tap who you got."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {faithfulTargets.map((p) => (
                      <button
                        key={p.id}
                        disabled={busy}
                        onClick={() => act("murder_pick", { targetId: p.id })}
                        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-sm text-white/80 hover:border-rose-300/50"
                      >
                        <Avatar name={p.displayName} color={p.avatarColor} size="sm" />
                        {p.displayName}
                      </button>
                    ))}
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => act("murder_reroll")}
                    className="mt-3 text-xs text-white/40 hover:text-white/70"
                  >
                    Won&apos;t work here? Get a different method
                  </button>
                </>
              )}
            </Card>
          )}

          {/* Recruit after a Traitor is banished */}
          {extras.recruit?.status === "open" && (
            <Card tone="deceiver" className="p-5">
              <Eyebrow className="!text-rose-300/90">Recruit</Eyebrow>
              <p className="mt-3 text-[15px] text-white/80">
                You lost a Traitor. Offer a Faithful player a place. They can say no.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {faithfulTargets.map((p) => (
                  <button
                    key={p.id}
                    disabled={busy}
                    onClick={() => act("recruit_offer", { targetId: p.id })}
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-sm text-white/80 hover:border-rose-300/50"
                  >
                    <Avatar name={p.displayName} color={p.avatarColor} size="sm" />
                    {p.displayName}
                  </button>
                ))}
              </div>
            </Card>
          )}
          {extras.recruit?.status === "offered" && (
            <Card tone="deceiver" className="p-4 text-sm text-white/70">
              Offer sent to {extras.recruit.targetName}. Waiting for their answer.
            </Card>
          )}

          <div>
            <Eyebrow className="mb-3 !text-rose-300/80">Your missions</Eyebrow>
            <TraitorMissions missions={missions} onCompleteMission={onCompleteMission} />
          </div>

          <Card className="p-5">
            <Eyebrow>Someone wants to see your phone?</Eyebrow>
            <p className="mt-2 text-sm text-white/60">
              Tap this first. For 3 minutes this screen looks exactly like a Faithful&apos;s, and there&apos;s no way to
              switch it back early. Your missions keep their timers.
            </p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={onCover}>
              Look Faithful for 3 minutes
            </Button>
          </Card>
        </>
      )}

      {!eliminated && (extras.daggers ?? 0) > 0 && (
        <Card tone="gold" className="p-5">
          <Eyebrow className="!text-[#E8C67A]">Double vote · {extras.daggers}</Eyebrow>
          <p className="mt-2 text-sm text-white/60">
            Arm it and your vote counts twice at the next Roundtable. Everyone sees it when the votes are shown.
          </p>
          <Button
            size="sm"
            className="mt-3"
            variant={extras.daggerArmed ? "secondary" : "primary"}
            disabled={busy}
            onClick={() => act("dagger", { targetId: extras.daggerArmed ? "off" : "on" })}
          >
            {extras.daggerArmed ? "Armed for the next vote. Tap to save it" : "Arm it for the next vote"}
          </Button>
        </Card>
      )}

      {!eliminated && ((extras.truthChecks ?? 0) > 0 || truthResult) && (
        <Card tone="gold" className="p-5">
          <Eyebrow className="!text-[#E8C67A]">Truth check{(extras.truthChecks ?? 0) > 1 ? ` · ${extras.truthChecks}` : ""}</Eyebrow>
          {truthResult ? (
            <p className="mt-3 text-[16px] leading-snug text-white">{truthResult}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-white/60">
                Pick two players. You&apos;ll learn if at least one of them is a Traitor. Only you see the answer.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {players
                  .filter((p) => !p.eliminated && p.id !== playerId)
                  .map((p) => {
                    const on = truthPicks.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() =>
                          setTruthPicks((t) => (on ? t.filter((x) => x !== p.id) : t.length < 2 ? [...t, p.id] : t))
                        }
                        className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm ${
                          on ? "border-[#E8C67A]/70 bg-[#E8C67A]/20 text-white" : "border-white/10 bg-white/[0.04] text-white/70"
                        }`}
                      >
                        <Avatar name={p.displayName} color={p.avatarColor} size="sm" />
                        {p.displayName}
                      </button>
                    );
                  })}
              </div>
              <Button
                full
                className="mt-4"
                disabled={busy || truthPicks.length !== 2}
                onClick={() => act("truth_check", { targetId: truthPicks.join(",") })}
              >
                Check these two
              </Button>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
