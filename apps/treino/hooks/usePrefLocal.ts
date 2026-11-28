"use client";

import { useCallback, useEffect, useState } from "react";
import { tentarGravar } from "@/lib/armazenamentoLocal";

// Preferências de interface que valem só neste aparelho (não entram no backup nem no sync).
export const PREF_UI = {
  detalhesDia: "biofit-ui:detalhes-dia",
  prontidaoIgnorada: (hojeISO: string) => `biofit-ui:prontidao-ignorada:${hojeISO}`,
} as const;

/** Booleano guardado no localStorage ("1" ligado, ausente desligado); sem armazenamento, fica no padrão (desligado). */
export function usePrefLocal(chave: string): [boolean, (valor: boolean) => void] {
  const [valor, setValor] = useState(false);

  useEffect(() => {
    try {
      setValor(localStorage.getItem(chave) === "1");
    } catch {
      // armazenamento indisponível: fica desligado
    }
  }, [chave]);

  const definir = useCallback(
    (novo: boolean) => {
      setValor(novo);
      tentarGravar(chave, novo ? "1" : null);
    },
    [chave],
  );

  return [valor, definir];
}
