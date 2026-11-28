import { CORPO_ESCRITA, evolucaoCorpo } from "./corpo";
import { ESCRITA } from "./escrita";
import { recuperacaoGarmin } from "./garmin";
import { LEITURA } from "./leitura";
import { evolucaoPostura } from "./postura";
import type { Ferramenta } from "./comum";

export { contextoDe, estadoDoDia, type Contexto, type Ferramenta } from "./comum";

export const FERRAMENTAS: Ferramenta[] = [...LEITURA, evolucaoCorpo, evolucaoPostura, recuperacaoGarmin, ...ESCRITA, ...CORPO_ESCRITA];

// Formato de `tools/list`, com as anotações que os clientes usam para pedir confirmação.
export function descreverFerramenta(f: Ferramenta) {
  return {
    name: f.name,
    description: f.description,
    inputSchema: f.inputSchema,
    annotations:
      f.tipo === "leitura"
        ? { readOnlyHint: true, openWorldHint: false }
        : { readOnlyHint: false, destructiveHint: f.destrutiva, idempotentHint: f.idempotente, openWorldHint: false },
  };
}
