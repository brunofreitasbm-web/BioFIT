import { ChipGroup } from "@/components/ui/Chip";

export type Periodo = number | "tudo";

export const PERIODOS: { rotulo: string; valor: Periodo }[] = [
  { rotulo: "7 dias", valor: 7 },
  { rotulo: "30 dias", valor: 30 },
  { rotulo: "Tudo", valor: "tudo" },
];

export function SeletorPeriodo({ valor, onChange }: { valor: Periodo; onChange: (valor: Periodo) => void }) {
  return <ChipGroup opcoes={PERIODOS} valor={valor} onChange={onChange} />;
}
