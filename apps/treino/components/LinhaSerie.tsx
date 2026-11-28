"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { ICON, STROKE } from "@/lib/icones";
import { entradaValida } from "@/lib/serieEmFoco";

interface ValorSerie {
  cargaKg: number | null;
  reps: number | null;
}

// Uma linha de carga/reps com o botão de confirmar. `n` é o número da série; `null` é a linha
// única que confirma as `totalSeries` de uma vez, todas com a mesma carga/reps (as séries em si
// continuam existindo e ficam acessíveis via "Ajustar série por série").
//
// Sugestão de progressão ("usar"): `preenchimento` sobrescreve os dois campos; `repsSugeridas` +
// `versaoPreenchimento` entram só na repopulação (quem não confirma por cima do que já foi salvo).
export function LinhaSerie({
  n,
  totalSeries,
  salva,
  ultimaValor,
  feita,
  cargaInicial,
  cargaOpcional,
  preenchimento,
  repsSugeridas = null,
  versaoPreenchimento = 0,
  onConfirmar,
}: {
  n: number | null;
  totalSeries?: number;
  salva: ValorSerie | undefined;
  ultimaValor: ValorSerie | undefined;
  feita: boolean;
  cargaInicial: number | null;
  cargaOpcional: boolean;
  preenchimento?: { kg: string; reps: string; n: number } | null;
  repsSugeridas?: string | null;
  versaoPreenchimento?: number;
  onConfirmar: (kg: string, reps: string) => void;
}) {
  const cargaSalva = salva?.cargaKg;
  const repsSalvas = salva?.reps;
  const repsUltima = ultimaValor?.reps;
  const [kg, setKg] = useState(() => (cargaSalva ?? cargaInicial ?? "").toString());
  const [reps, setReps] = useState(() => (repsSalvas ?? repsUltima ?? "").toString());

  // Repopula os campos se o registro salvo mudar por fora (ex.: dado carregado do storage).
  useEffect(() => {
    setKg((cargaSalva ?? cargaInicial ?? "").toString());
    setReps((repsSalvas ?? repsSugeridas ?? repsUltima ?? "").toString());
  }, [cargaSalva, repsSalvas, cargaInicial, repsUltima, repsSugeridas, versaoPreenchimento]);

  // Toque em "usar" na sugestão de progressão: sobrescreve os campos (sem confirmar).
  useEffect(() => {
    if (!preenchimento) return;
    setKg(preenchimento.kg);
    setReps(preenchimento.reps);
  }, [preenchimento]);

  const isDisabled = !entradaValida(kg, reps, cargaOpcional);
  const alvo = n === null ? "todas as séries" : `série ${n}`;

  return (
    <>
      {n !== null && <span className="text-center text-sm font-semibold tabular-nums text-ink-muted">{n}</span>}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        max="999"
        step="0.5"
        placeholder={cargaOpcional ? "opcional" : "kg"}
        aria-label={`Carga em quilos, ${alvo}`}
        value={kg}
        onChange={(e) => setKg(e.target.value)}
        className="campo-serie"
      />
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max="999"
        step="1"
        placeholder={repsUltima != null ? `${repsUltima}` : "reps"}
        aria-label={`Repetições, ${alvo}`}
        value={reps}
        onChange={(e) => setReps(e.target.value)}
        className="campo-serie"
      />
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => !isDisabled && onConfirmar(kg, reps)}
        className={cn(
          "toque flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-base font-semibold",
          isDisabled
            ? "cursor-not-allowed border-line bg-base-800 text-ink-faint opacity-40"
            : feita
            ? "anim-confirmar border-accent bg-accent text-on-solid"
            : "border-brand bg-brand text-on-solid shadow-sm hover:bg-brand-hover",
        )}
        aria-label={n === null ? `Confirmar as ${totalSeries} séries` : `Confirmar série ${n}`}
      >
        <Check aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
      </button>
    </>
  );
}
