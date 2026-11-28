"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BellRing, Minus, Plus, SkipForward, Timer } from "lucide-react";
import { ICON } from "@/lib/icones";
import { avisarFimDescanso, formatarMMSS, restanteSeg, timerTreino, type DescansoAtivo, type TimerDescansoApi } from "@/lib/timerDescanso";

// Quanto tempo o aviso "Descanso terminado" fica na tela antes de sumir sozinho.
const AVISO_MS = 8000;

// Barra fixa acima da navegação. Montada uma vez no layout: o descanso continua visível
// mesmo quando o fluxo guiado fecha o card do exercício (que é justamente o que acontece
// depois da última série).
// `timer` escolhe de qual área vem o descanso; `className`/`style`/`classePainel` posicionam e
// pintam a barra (o /isabela tem tema e navegação próprios).
export function TimerDescanso({
  timer = timerTreino,
  className = "timer-descanso fixed inset-x-0 z-timer mx-auto max-w-xl px-3",
  style,
  classePainel = "vidro-forte overflow-hidden rounded-xl border shadow-nav ring-1 ring-brand/40",
}: {
  timer?: TimerDescansoApi;
  className?: string;
  style?: CSSProperties;
  classePainel?: string;
} = {}) {
  const { evento, getDescansoAtivo, ajustarDescanso, pararDescanso } = timer;
  const [descanso, setDescanso] = useState<DescansoAtivo | null>(null);
  const [agora, setAgora] = useState(0);
  const avisadoRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      setDescanso(getDescansoAtivo());
      setAgora(Date.now());
    };
    sync();
    window.addEventListener(evento, sync);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener(evento, sync);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [evento, getDescansoAtivo]);

  useEffect(() => {
    if (!descanso) return;
    const id = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(id);
  }, [descanso]);

  const restante = descanso ? restanteSeg(descanso.fimEm, agora) : 0;
  const terminou = descanso !== null && agora > 0 && restante === 0;

  useEffect(() => {
    if (!descanso || !terminou) return;
    // Avisa uma vez por descanso — e só se ele terminou há pouco. Ao reabrir o app horas
    // depois, um descanso velho é apenas descartado em silêncio.
    if (avisadoRef.current !== descanso.fimEm) {
      avisadoRef.current = descanso.fimEm;
      if (agora - descanso.fimEm < AVISO_MS) avisarFimDescanso();
    }
    const id = setTimeout(pararDescanso, Math.max(0, descanso.fimEm + AVISO_MS - agora));
    return () => clearTimeout(id);
  }, [descanso, terminou, agora, pararDescanso]);

  // Enquanto há descanso na tela, o <main> ganha folga embaixo para a barra não cobrir o
  // último card (ver globals.css).
  useEffect(() => {
    if (descanso) document.body.dataset.descanso = "1";
    else delete document.body.dataset.descanso;
  }, [descanso]);

  if (!descanso || agora === 0) return null;
  if (terminou && agora - descanso.fimEm >= AVISO_MS) return null;

  const pct = descanso.totalSeg > 0 ? Math.min(100, (restante / descanso.totalSeg) * 100) : 0;

  return (
    <div
      role="timer"
      aria-live={terminou ? "assertive" : "off"}
      className={className}
      style={style}
    >
      <div
        className={
          terminou
            ? "anim-confirmar overflow-hidden rounded-xl border border-accent bg-accent text-on-solid shadow-panel"
            : classePainel
        }
      >
        <div className="flex items-center gap-2 px-3 py-2">
          {terminou ? (
            <BellRing aria-hidden="true" size={ICON.md} className="shrink-0" />
          ) : (
            <Timer aria-hidden="true" size={ICON.md} className="shrink-0 text-brand" />
          )}
          <div className="min-w-0 flex-1">
            <p className={terminou ? "text-sm font-bold" : "text-xl font-bold tabular-nums tracking-tight text-ink"}>
              {terminou ? "Descanso terminado — próxima série" : formatarMMSS(restante)}
            </p>
            <p className={terminou ? "truncate text-xs opacity-90" : "truncate text-xs text-ink-muted"}>
              {descanso.rotulo}
            </p>
          </div>
          {!terminou && (
            <>
              <button
                type="button"
                onClick={() => ajustarDescanso(-15)}
                className="toque flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-muted hover:text-ink"
                aria-label="Menos 15 segundos"
              >
                <Minus aria-hidden="true" size={ICON.sm} />
              </button>
              <button
                type="button"
                onClick={() => ajustarDescanso(15)}
                className="toque flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-muted hover:text-ink"
                aria-label="Mais 15 segundos"
              >
                <Plus aria-hidden="true" size={ICON.sm} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={pararDescanso}
            className={
              terminou
                ? "toque flex min-h-11 items-center gap-1 px-2 text-xs font-semibold"
                : "toque flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-brand"
            }
          >
            {terminou ? (
              "ok"
            ) : (
              <>
                <SkipForward aria-hidden="true" size={ICON.xs} /> pular
              </>
            )}
          </button>
        </div>
        {!terminou && (
          <div className="h-1 w-full bg-base-600">
            <div className="h-full bg-brand transition-[width] duration-300 ease-linear" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
