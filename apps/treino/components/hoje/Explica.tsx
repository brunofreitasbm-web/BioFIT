import { explicar, type MetricaExplicada } from "@/lib/explicacoes";
import type { NivelMetrica } from "@/lib/prontidao";

// "O que é isso?" recolhido dentro de cada cartão da tela Hoje: o que o número significa e o que fazer hoje.
export function Explica({ metrica, nivel }: { metrica: MetricaExplicada; nivel: NivelMetrica }) {
  const e = explicar(metrica, nivel);
  return (
    <details className="group mt-2 border-t border-line/60 pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center text-xs font-semibold text-brand [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">O que é isso?</span>
        <span className="hidden group-open:inline">Fechar explicação</span>
      </summary>
      <div className="space-y-1.5 pb-2 text-xs leading-5 text-ink-muted">
        <p><b className="text-ink">{e.titulo}.</b> {e.oque}</p>
        <p><b className="text-ink">Hoje:</b> {e.leitura}</p>
      </div>
    </details>
  );
}
