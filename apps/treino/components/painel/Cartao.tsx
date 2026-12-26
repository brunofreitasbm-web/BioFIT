"use client";

import { useId, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Confianca } from "@/lib/painel/tipos";

export function Cartao({
  titulo,
  sub,
  acao,
  children,
  className,
}: {
  titulo: string;
  sub?: string;
  acao?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border vidro p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-ink">{titulo}</h2>
          {sub && <p className="mt-0.5 text-xs leading-snug text-ink-muted">{sub}</p>}
        </div>
        {acao}
      </div>
      <div className={sub || acao ? "mt-3" : "mt-2"}>{children}</div>
    </section>
  );
}

const DICA_VAZIO_PADRAO = "Dado não registrado na última sincronização.";

export function Metrica({
  rotulo,
  valor,
  sub,
  dicaVazio = DICA_VAZIO_PADRAO,
}: {
  rotulo: string;
  valor: string;
  sub?: string;
  dicaVazio?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const tipId = useId();
  const vazio = valor === "—";

  return (
    <div className="relative rounded-lg border border-line/60 bg-base-900/60 p-3 text-center">
      <div className="text-xs leading-snug text-ink-muted">{rotulo}</div>
      {vazio ? (
        <div className="relative inline-flex items-center justify-center">
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            onBlur={() => setAberto(false)}
            aria-expanded={aberto}
            aria-describedby={tipId}
            aria-label={`${rotulo}: sem dado. ${dicaVazio}`}
            className="group inline-flex items-center gap-1 rounded px-1.5 font-display text-xl font-bold text-ink-muted transition-colors hover:text-ink focus-visible:text-ink"
          >
            <span>—</span>
            <Info className="h-3.5 w-3.5 text-ink-faint group-hover:text-ink" aria-hidden="true" />
            <span
              id={tipId}
              role="tooltip"
              className={cn(
                "pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-52 -translate-x-1/2 rounded-lg border border-line bg-base-800 px-2.5 py-2 text-left font-sans text-xs font-normal leading-snug text-ink shadow-lg transition-opacity",
                aberto ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {dicaVazio}
            </span>
          </button>
        </div>
      ) : (
        <div className="font-display text-xl font-bold text-ink">{valor}</div>
      )}
      {sub && <div className="mt-0.5 text-xs leading-snug text-ink-faint">{sub}</div>}
    </div>
  );
}

const CONF: Record<Confianca, string> = {
  baixa: "border-danger/50 text-danger",
  media: "border-brand/50 text-brand",
  alta: "border-accent/50 text-accent",
};

// A confiança sempre aparece escrita (não só em cor).
export function SeloConfianca({ nivel, n }: { nivel: Confianca; n: number }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", CONF[nivel])}>
      confiança {nivel} · n = {n}
    </span>
  );
}
