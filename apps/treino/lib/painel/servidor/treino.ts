import { MEDICOES_HISTORICO } from "@/lib/bioimpedancia";
import { dadosDoBackup } from "@/lib/dados";
import { num } from "@/lib/numeros";
import { toISODate } from "@/lib/datas";
import { forcaPorDia } from "@/lib/painel/dados";
import { montarMesos, type DadosMesos } from "@/lib/painel/mesos";
import type { MedicaoCorpo } from "@/lib/painel/intervalos";
import type { DiaForca } from "@/lib/painel/tipos";
import { rpc } from "@/lib/supabase/rpc";

// Leitura (somente) do que o app de treino já guardou: séries de força e bioimpedância.
// Vem do backup que o app envia ao Supabase; o painel nunca grava de volta.

export interface DadosPainelTreino {
  forca: DiaForca[];
  corpo: MedicaoCorpo[];
  mesos: DadosMesos | null;
}

export async function lerTreino(): Promise<DadosPainelTreino> {
  const r = (await rpc("biofit_backup_get", {})) as { dados?: Record<string, string> } | null;
  const dados = dadosDoBackup(r?.dados ?? {});
  const { log, corpo } = dados;

  const porData = new Map<string, MedicaoCorpo>(
    MEDICOES_HISTORICO.map((m) => [m.data, { data: m.data, pesoKg: m.pesoKg, gorduraPct: m.gorduraPct, massaMagraKg: m.massaMagraKg }]),
  );
  for (const c of Object.values(corpo)) {
    if (typeof c.data !== "string") continue;
    porData.set(c.data, { data: c.data, pesoKg: num(c.pesoKg), gorduraPct: num(c.gorduraPct), massaMagraKg: num(c.massaLivreKg) });
  }
  const logValido = Array.isArray(log) ? log : [];
  return {
    forca: forcaPorDia(logValido),
    mesos: montarMesos({ ...dados, log: logValido }, toISODate(new Date())),
    corpo: [...porData.values()].sort((a, b) => a.data.localeCompare(b.data)),
  };
}
