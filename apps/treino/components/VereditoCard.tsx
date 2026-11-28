import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { ICON } from "@/lib/icones";

export type TomVeredito = "ok" | "neutro" | "alerta";

const COR_TOM: Record<TomVeredito, string> = {
  ok: "text-accent",
  alerta: "text-danger",
  neutro: "text-ink",
};

interface Props {
  titulo: string;
  tom: TomVeredito;
  confianca: string;
  explicacao: string;
  avisos: string[];
  rodape: string;
}

export function VereditoCard({ titulo, tom, confianca, explicacao, avisos, rodape }: Props) {
  return (
    <Card as="section" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className={cn("text-base font-semibold", COR_TOM[tom])}>{titulo}</h2>
        <span className="shrink-0 text-xs text-ink-faint">confiança {confianca}</span>
      </div>
      <p className="text-sm text-ink-muted">{explicacao}</p>
      {avisos.map((a) => (
        <p key={a} className="flex items-start gap-2 text-xs text-ink-muted">
          <AlertTriangle aria-hidden="true" size={ICON.sm} className="mt-0.5 shrink-0 text-danger" />
          <span>{a}</span>
        </p>
      ))}
      <p className="text-xs text-ink-faint">{rodape}</p>
    </Card>
  );
}
