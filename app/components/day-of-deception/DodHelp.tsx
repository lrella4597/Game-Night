"use client";

import { useEffect, useState } from "react";
import { Button, Icon, display } from "./ui";

interface Section {
  title: string;
  steps: string[];
}

interface IntroCard {
  emoji: string;
  title: string;
  body: string;
}

/**
 * "How to play" for Imposters: a small round button under the top bar.
 *
 * The first time, it opens by itself as a short walkthrough: one idea per
 * card, so a new player can start without anyone explaining the game to
 * them. After that the button opens the full rules, with the walkthrough one
 * tap away.
 */
export default function DodHelp({
  gameKey,
  title,
  sections,
  intro,
}: {
  gameKey: string;
  title: string;
  sections: Section[];
  intro?: IntroCard[];
}) {
  const [view, setView] = useState<"closed" | "intro" | "rules">("closed");
  const [step, setStep] = useState(0);
  const hasIntro = !!intro && intro.length > 0;

  useEffect(() => {
    try {
      if (!localStorage.getItem(gameKey)) setView(hasIntro ? "intro" : "rules");
    } catch {
      // Private mode: just don't auto-open
    }
  }, [gameKey, hasIntro]);

  function close() {
    try {
      localStorage.setItem(gameKey, "true");
    } catch {}
    setView("closed");
    setStep(0);
  }

  const card = hasIntro ? intro![Math.min(step, intro!.length - 1)] : null;
  const last = hasIntro && step >= intro!.length - 1;

  return (
    <>
      <button
        onClick={() => setView("rules")}
        aria-label="How to play"
        className="fixed right-4 top-[calc(4.25rem+env(safe-area-inset-top))] z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#F7F8FA]/70 text-sm font-semibold text-white/60 backdrop-blur transition-colors hover:text-white"
      >
        ?
      </button>

      {view === "intro" && card && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA]">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${intro!.length}`}>
                {intro!.map((c, i) => (
                  <span
                    key={c.title}
                    className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-[#7C3AED]" : i < step ? "w-1.5 bg-[#7C3AED]/50" : "w-1.5 bg-white/15"}`}
                  />
                ))}
              </div>
              <button onClick={close} className="p-2 text-sm text-white/40 hover:text-white">
                Skip
              </button>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <span className="flex h-24 w-24 items-center justify-center rounded-full border border-[#7C3AED]/20 bg-[#7C3AED]/[0.07] text-5xl">
                {card.emoji}
              </span>
              <h2 className={`${display} mt-8 text-4xl leading-tight text-white`}>{card.title}</h2>
              <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-white/65">{card.body}</p>
            </div>

            <div className="flex gap-2">
              {step > 0 && (
                <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
                  Back
                </Button>
              )}
              <Button full onClick={() => (last ? close() : setStep((s) => s + 1))}>
                {last ? "I'm ready" : "Next"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {view === "rules" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-[#FFFFFF] sm:rounded-3xl"
          >
            <div className="flex items-start justify-between px-6 pt-6 pb-3">
              <h2 className={`${display} text-3xl text-white`}>{title}</h2>
              <button onClick={close} aria-label="Close" className="-mr-2 p-2 text-white/40 hover:text-white">
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto px-6 pb-2">
              {hasIntro && (
                <button
                  onClick={() => {
                    setStep(0);
                    setView("intro");
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-[#7C3AED]/25 bg-[#7C3AED]/[0.07] px-4 py-3 text-left text-[15px] text-[#7C3AED]"
                >
                  New here? The one-minute walkthrough
                  <Icon name="arrow" className="h-4 w-4" />
                </button>
              )}
              {sections.map((s) => (
                <section key={s.title}>
                  <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#7C3AED]">{s.title}</p>
                  <ul className="space-y-2.5">
                    {s.steps.map((item) => (
                      <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-white/75">
                        <span className="mt-[0.6rem] h-1 w-1 shrink-0 rounded-full bg-white/35" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <Button full onClick={close}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
