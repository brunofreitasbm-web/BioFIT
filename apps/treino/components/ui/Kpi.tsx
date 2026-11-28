import type { LucideIcon } from "lucide-react";
import { ICON } from "@/lib/icones";
import { Card } from "@/components/ui/Card";

export function Kpi({ Icone, valor, rotulo }: { Icone: LucideIcon; valor: string; rotulo: string }) {
  return (
    <Card compacto>
      <Icone aria-hidden="true" size={ICON.sm} className="mb-1 text-ink-faint" />
      <p className="font-display text-3xl font-extrabold leading-none tabular-nums text-ink">{valor}</p>
      <p className="mt-1 text-xs text-ink-muted">{rotulo}</p>
    </Card>
  );
}
