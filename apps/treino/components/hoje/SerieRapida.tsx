"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { ICON, STROKE } from "@/lib/icones";
import { ajustar, entradaValida } from "@/lib/serieEmFoco";

const RIRS = [3, 2, 1, 0];

interface SerieRapidaProps {
  serieNumero: number;
  totalSeries: number;
  kgInicial: string;
  repsInicial: string;
  repsEmSegundos: boolean;
  cargaOpcional: boolean;
  dica: string | null;
  pedeRir: boolean;
  onConfirmar: (serieNumero: number, kg: string, reps: string, rir: number | null) => void;
  onAbrirFoco: () => void;
}

const passo = "t-press t-press--icon flex h-12 w-12 shrink-0 items-center justify-center rounded border border-line bg-base-700 text-ink disabled:opacity-40";

// Registro de uma série em um toque: abre já com a carga e as reps sugeridas, `−`/`+` ajustam,
// e "Concluir série" grava e dispara o descanso. O pai remonta (key) a cada série gravada.
export function SerieRapida({ serieNumero, totalSeries, kgInicial, repsInicial, repsEmSegundos, cargaOpcional, dica, pedeRir, onConfirmar, onAbrirFoco }: SerieRapidaProps) {
  const [kg, setKg] = useState(kgInicial);
  const [reps, setReps] = useState(repsInicial);
  const [rir, setRir] = useState<number | null>(null);
  const valido = entradaValida(kg, reps, cargaOpcional);

  return (
    <div className="mb-3 rounded bg-base-800 p-4">
      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
        <span>
          Série {serieNumero} de {totalSeries}
        </span>
        <button type="button" onClick={onAbrirFoco} className="toque min-h-11 px-2 text-ink-muted hover:text-ink">
          Em foco
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Diminuir 2,5 quilos" onClick={() => setKg(ajustar(kg, -2.5))} className={passo}>
              <Minus aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
            </button>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.5"
              aria-label="Carga em quilos"
              value={kg}
              onChange={(e) => setKg(e.target.value)}
              className="w-full min-w-0 bg-transparent text-center text-[40px] font-extrabold leading-none tabular-nums text-ink"
            />
            <button type="button" aria-label="Aumentar 2,5 quilos" onClick={() => setKg(ajustar(kg, 2.5))} className={passo}>
              <Plus aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
            </button>
          </div>
          <p className="mt-1 text-center text-xs text-ink-muted">kg</p>
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Diminuir 1" onClick={() => setReps(ajustar(reps, -1))} className={passo}>
              <Minus aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              aria-label={repsEmSegundos ? "Segundos" : "Repetições"}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className="w-full min-w-0 bg-transparent text-center text-[40px] font-extrabold leading-none tabular-nums text-ink"
            />
            <button type="button" aria-label="Aumentar 1" onClick={() => setReps(ajustar(reps, 1))} className={passo}>
              <Plus aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
            </button>
          </div>
          <p className="mt-1 text-center text-xs text-ink-muted">{repsEmSegundos ? "segundos" : "reps"}</p>
        </div>
      </div>

      {dica && <p className="mt-2 text-xs text-ink-muted">{dica}</p>}

      {pedeRir && (
        <div className="mt-3 flex items-center gap-2" role="group" aria-label="RIR da última série">
          <span className="text-xs text-ink-muted">RIR</span>
          {RIRS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={rir === v}
              onClick={() => setRir(rir === v ? null : v)}
              className={cn(
                "toque h-11 flex-1 rounded border text-base font-bold tabular-nums",
                rir === v ? "border-brand bg-brand text-on-solid" : "border-line bg-base-700 text-ink",
              )}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={!valido}
        onClick={() => onConfirmar(serieNumero, kg, reps, rir)}
        className="t-press mt-4 flex h-14 w-full items-center justify-center rounded bg-brand text-base font-extrabold uppercase tracking-[0.06em] text-on-solid disabled:opacity-40"
      >
        Concluir série
      </button>
    </div>
  );
}
