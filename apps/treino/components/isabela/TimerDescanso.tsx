"use client";

import { TimerDescanso as TimerDescansoBase } from "@/components/TimerDescanso";
import { timerIsabela } from "@/lib/isabela/timerDescanso";

// Mesma barra do app principal, com o descanso próprio (`isabela:timerDescanso`) e o visual do
// tema laranja acima da navegação dela.
export function TimerDescanso() {
  return (
    <TimerDescansoBase
      timer={timerIsabela}
      className="fixed inset-x-0 z-20 mx-auto max-w-xl px-3"
      style={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
      classePainel="overflow-hidden rounded-xl border border-brand/40 bg-base-800 shadow-panel"
    />
  );
}
