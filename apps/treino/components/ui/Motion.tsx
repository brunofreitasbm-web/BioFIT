"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

/** Parse a CSS custom property duration ("250ms" or "0.25s") into milliseconds. */
function lerMs(el: Element | null, nome: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  const raw = getComputedStyle(el ?? document.documentElement).getPropertyValue(nome).trim();
  if (!raw) return fallback;
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith("ms") ? n : raw.endsWith("s") ? n * 1000 : n;
}

/** 36 — Number subtle change: cross-fades only changed digits up/down in place. */
export function NumeroSutil({ valor, className }: { valor: string; className?: string }) {
  const prevRef = useRef<string>(valor);
  const [par, setPar] = useState<{ anterior: string; atual: string; dir: 1 | -1; animando: boolean }>({
    anterior: valor,
    atual: valor,
    dir: 1,
    animando: false,
  });

  useEffect(() => {
    const anterior = prevRef.current;
    if (anterior === valor) return;
    const numAnt = parseFloat(anterior.replace(/\./g, "").replace(",", "."));
    const numAtu = parseFloat(valor.replace(/\./g, "").replace(",", "."));
    const dir: 1 | -1 = Number.isFinite(numAnt) && Number.isFinite(numAtu) && numAtu < numAnt ? -1 : 1;
    prevRef.current = valor;
    setPar({ anterior, atual: valor, dir, animando: true });
  }, [valor]);

  const chars = [...par.atual];
  const sameLen = par.anterior.length === par.atual.length;

  return (
    <span
      key={par.atual}
      className={cn("t-subtle-number", par.animando && "is-animating", className)}
      style={{ "--subtle-dir": par.dir } as CSSProperties}
      aria-label={par.atual}
    >
      {chars.map((ch, i) => {
        if (!par.animando || (sameLen && par.anterior[i] === ch)) {
          return <span key={i}>{ch}</span>;
        }
        return (
          <span key={i} className="t-subtle-slot">
            {sameLen && (
              <span className="t-subtle-old" aria-hidden="true">
                {par.anterior[i]}
              </span>
            )}
            <span className="t-subtle-new">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

/** 02 — Number pop-in: 3D drum bounce for milestone numbers (e.g. FimDeTreino). */
export function NumeroPop({ valor, className }: { valor: string; className?: string }) {
  const [animando, setAnimando] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimando(true));
    return () => cancelAnimationFrame(id);
  }, [valor]);

  const chars = [...valor];
  return (
    <span className={cn("t-digit-group", animando && "is-animating", className)} aria-label={valor}>
      {chars.map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={i} className="t-digit" data-same="">
              {ch}
            </span>
          );
        }
        const fromEnd = chars.length - 1 - i;
        const stagger = fromEnd === 1 ? "1" : fromEnd === 0 ? "2" : undefined;
        return (
          <span key={i} className="t-digit-slot" data-stagger={stagger}>
            <span className="t-digit">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

/** 10 — Success check: fade + rotate + Y-bob + calibrated SVG stroke draw. */
export function CheckSucesso({ ativo = true, size = 20, className }: { ativo?: boolean; size?: number; className?: string }) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [len, setLen] = useState(24);

  useLayoutEffect(() => {
    if (!pathRef.current) return;
    const total = Math.ceil(pathRef.current.getTotalLength()) + 1;
    if (Number.isFinite(total) && total > 0) setLen(total);
  }, []);

  return (
    <span
      className={cn("t-success-check", className)}
      data-state={ativo ? "in" : "out"}
      aria-hidden="true"
      style={{ "--check-len": len } as CSSProperties}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round">
        <path ref={pathRef} d="M5 13l4 4L19 7" />
      </svg>
    </span>
  );
}

/** 21 — Accordion expand: grid-template-rows 0fr <-> 1fr with no JS height measuring. */
export function Acordeao({ aberto, children, className }: { aberto: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("t-acc", className)} data-open={aberto ? "true" : "false"}>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

/** 28 — Thinking states: shimmering AI status line that cycles smoothly. */
export function PensandoIA({ estados, className }: { estados: string[]; className?: string }) {
  const boxRef = useRef<HTMLSpanElement | null>(null);
  const longest = estados.reduce((a, b) => (b.length > a.length ? b : a), estados[0] ?? "");

  useEffect(() => {
    const box = boxRef.current;
    if (!box || estados.length < 2) return;
    let alive = true;
    let idx = 0;
    let tHold: ReturnType<typeof setTimeout> | undefined;
    let tGap: ReturnType<typeof setTimeout> | undefined;
    let tClean: ReturnType<typeof setTimeout> | undefined;
    let live = box.querySelector<HTMLSpanElement>(".t-think-text");

    function cycle() {
      if (!alive || !box) return;
      const hold = lerMs(box, "--think-hold", 2000);
      tHold = setTimeout(() => {
        if (!alive || !box || !live) return;
        const swap = lerMs(box, "--think-swap", 150);
        const gap = lerMs(box, "--think-gap", 50);
        const leaving = live;
        idx = (idx + 1) % estados.length;
        leaving.classList.add("is-exit");

        const next = document.createElement("span");
        next.className = "t-think-text is-enter-start";
        next.textContent = estados[idx];
        next.setAttribute("data-text", estados[idx]);
        box.appendChild(next);
        live = next;

        const release = () => {
          if (!alive) return;
          void next.offsetWidth;
          next.classList.remove("is-enter-start");
        };
        if (gap > 0) tGap = setTimeout(release, gap);
        else release();

        tClean = setTimeout(() => {
          leaving.remove();
          cycle();
        }, swap + gap);
      }, hold);
    }

    cycle();
    return () => {
      alive = false;
      clearTimeout(tHold);
      clearTimeout(tGap);
      clearTimeout(tClean);
    };
  }, [estados]);

  return (
    <span ref={boxRef} className={cn("t-think", className)} role="status" aria-live="polite">
      <span className="t-think-sizer" aria-hidden="true">
        {longest}
      </span>
      <span className="t-think-text" data-text={estados[0]}>
        {estados[0]}
      </span>
    </span>
  );
}

/** 30 — Streaming text: resolves new words through soft cross-blur. */
export function TextoStream({ texto, ativo }: { texto: string; ativo: boolean }) {
  const [visiveis, setVisiveis] = useState(0);
  const palavras = texto.split(/(\s+)/);

  useEffect(() => {
    if (!ativo) {
      setVisiveis(palavras.length);
      return;
    }
    if (visiveis >= palavras.length) return;
    const gap = lerMs(null, "--stream-gap", 45);
    const id = setTimeout(() => setVisiveis((v) => Math.min(palavras.length, v + 2)), gap);
    return () => clearTimeout(id);
  }, [ativo, palavras.length, visiveis]);

  if (!ativo) return <>{texto}</>;

  return (
    <>
      {palavras.map((parte, i) =>
        /^\s+$/.test(parte) ? (
          <span key={i}>{parte}</span>
        ) : (
          <span key={i} className={cn("t-stream-w", i < visiveis && "is-in")}>
            {parte}
          </span>
        ),
      )}
    </>
  );
}

/** 40 — Button loading: holds spinner by --loading-btn-delay, min --loading-btn-min, then check. */
export function BotaoCarregando({
  onExecutar,
  children,
  className,
  disabled,
}: {
  onExecutar: () => Promise<void> | void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [estado, setEstado] = useState<"idle" | "loading" | "done">("idle");
  const ocupadoRef = useRef(false);

  const handleClick = useCallback(async () => {
    if (ocupadoRef.current || disabled) return;
    ocupadoRef.current = true;
    const el = btnRef.current;
    const delay = lerMs(el, "--loading-btn-delay", 300);
    const min = lerMs(el, "--loading-btn-min", 500);
    let shownAt: number | null = null;

    const timer = setTimeout(() => {
      shownAt = performance.now();
      setEstado("loading");
    }, delay);

    let ok = true;
    try {
      await onExecutar();
    } catch {
      ok = false;
    }

    if (shownAt === null) {
      clearTimeout(timer);
    } else {
      const restante = min - (performance.now() - shownAt);
      if (restante > 0) await new Promise((r) => setTimeout(r, restante));
    }

    if (!ok) {
      setEstado("idle");
      ocupadoRef.current = false;
      return;
    }

    setEstado("done");
    await new Promise((r) => setTimeout(r, 1100));
    setEstado("idle");
    ocupadoRef.current = false;
  }, [disabled, onExecutar]);

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      disabled={disabled || estado !== "idle"}
      aria-busy={estado === "loading"}
      data-state={estado}
      className={cn("t-loading-btn t-press", className)}
    >
      <span className="t-loading-btn-label inline-flex items-center gap-1.5">{children}</span>
      <span className="t-loading-btn-icon t-loading-btn-spin" aria-hidden="true">
        <Loader2 className="h-3.5 w-3.5" />
      </span>
      <span className="t-loading-btn-icon t-loading-btn-done" aria-hidden="true">
        <Check className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

/** 16 — Hook para Tabs sliding: posiciona a pílula sem animar no 1º render/resize e desliza ao trocar. */
export function useTabsDeslizantes(ativoKey: string | null) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const montadoRef = useRef(false);

  const posicionar = useCallback((animar: boolean) => {
    const bar = barRef.current;
    const pill = pillRef.current;
    if (!bar || !pill) return;
    const ativo = bar.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
    if (!ativo) {
      pill.style.opacity = "0";
      return;
    }
    pill.style.opacity = "1";
    if (!animar) {
      const prev = pill.style.transition;
      pill.style.transition = "none";
      pill.style.transform = `translateX(${ativo.offsetLeft}px)`;
      pill.style.width = `${ativo.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = prev;
    } else {
      pill.style.transform = `translateX(${ativo.offsetLeft}px)`;
      pill.style.width = `${ativo.offsetWidth}px`;
    }
  }, []);

  useLayoutEffect(() => {
    const animar = montadoRef.current;
    montadoRef.current = true;
    const raf = requestAnimationFrame(() => posicionar(animar));
    return () => cancelAnimationFrame(raf);
  }, [ativoKey, posicionar]);

  useEffect(() => {
    const onResize = () => posicionar(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [posicionar]);

  return { barRef, pillRef };
}
