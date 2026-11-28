import { MEDICOES_HISTORICO } from "@/lib/bioimpedancia";
import { dadosDoBackup } from "@/lib/dados";
import { num } from "@/lib/numeros";
import { forcaPorDia } from "@/lib/painel/dados";
import type { MedicaoCorpo } from "@/lib/painel/intervalos";
import type { DiaForca } from "@/lib/painel/tipos";
import { rpc } from "@/lib/servidor/backup";

// Leitura (somente) do que o app de treino já guardou: séries de força e bioimpedância.
// Vem do backup que o app envia ao Supabase; o painel nunca grava de volta.

export interface DadosPainelTreino {
  forca: DiaForca[];
  corpo: MedicaoCorpo[];
}

export async function lerTreino(): Promise<DadosPainelTreino> {
  const r = (await rpc("biofit_backup_get", {})) as { dados?: Record<string, string> } | null;
  const { log, corpo } = dadosDoBackup(r?.dados ?? {});

  const porData = new Map<string, MedicaoCorpo>(
    MEDICOES_HISTORICO.map((m) => [m.data, { data: m.data, pesoKg: m.pesoKg, gorduraPct: m.gorduraPct, massaMagraKg: m.massaMagraKg }]),
  );
  for (const c of Object.values(corpo)) {
    if (typeof c.data !== "string") continue;
    porData.set(c.data, { data: c.data, pesoKg: num(c.pesoKg), gorduraPct: num(c.gorduraPct), massaMagraKg: num(c.massaLivreKg) });
  }
  return { forca: forcaPorDia(Array.isArray(log) ? log : []), corpo: [...porData.values()].sort((a, b) => a.data.localeCompare(b.data)) };
}
