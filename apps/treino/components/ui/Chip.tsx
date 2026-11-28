import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const BASE: Record<"metrica" | "sessao", { base: string; ativo: string; inativo: string }> = {
  // seletor de período/métrica nos relatórios
  metrica: {
    base: "min-h-11 rounded-full border px-3.5 text-xs font-medium transition-colors",
    ativo: "border-brand bg-brand text-on-solid shadow-sm",
    inativo: "border-line bg-base-800 text-ink-muted hover:text-ink",
  },
  // escolha da sessão do dia
  sessao: {
    base: "toque flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold",
    ativo: "border-brand bg-brand text-on-solid shadow-sm",
    inativo: "border-line bg-base-800 text-ink-muted hover:border-brand/40 hover:text-ink",
  },
};

interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  ativo: boolean;
  variante?: keyof typeof BASE;
}

export function Chip({ ativo, variante = "metrica", className, ...resto }: ChipProps) {
  const v = BASE[variante];
  return <button type="button" aria-pressed={ativo} className={cn(v.base, ativo ? v.ativo : v.inativo, className)} {...resto} />;
}

export interface OpcaoChip<V> {
  rotulo: string;
  valor: V;
}

interface ChipGroupProps<V> {
  opcoes: OpcaoChip<V>[];
  valor: V;
  onChange: (valor: V) => void;
  className?: string;
}

export function ChipGroup<V>({ opcoes, valor, onChange, className }: ChipGroupProps<V>) {
  return (
    <div className={cn("flex gap-2", className)}>
      {opcoes.map((o) => (
        <Chip key={o.rotulo} ativo={valor === o.valor} onClick={() => onChange(o.valor)}>
          {o.rotulo}
        </Chip>
      ))}
    </div>
  );
}
