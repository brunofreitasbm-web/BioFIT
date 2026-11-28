import { hojeBelem, somaDias } from "@/lib/datas";
import { num } from "@/lib/numeros";
import type { CurvaIntraday, DiaRecuperacao, PainelGarmin, TipoCurva, TreinoGarmin } from "@/lib/painel/tipos";
import { rpc } from "@/lib/servidor/backup";
import type { LinhaDiarioLida, LinhaIntraday, LinhaTreinoLida } from "@/lib/servidor/garminTipos";

// Leitura completa do Garmin para o painel, pela RPC `biofit_garmin_janela` (todas as colunas,
// mais as curvas intradia). Somente leitura.

export interface DadosGarminBrutos {
  diario: LinhaDiarioLida[];
  treinos: LinhaTreinoLida[];
  intraday: LinhaIntraday[];
}

export async function lerGarminPainel(dias: number): Promise<DadosGarminBrutos | null> {
  const hoje = hojeBelem();
  const r = (await rpc("biofit_garmin_janela", { p_inicio: somaDias(hoje, -dias), p_fim: hoje })) as {
    diario?: LinhaDiarioLida[];
    treinos?: LinhaTreinoLida[];
    intraday?: LinhaIntraday[];
  } | null;
  if (!r) return null;
  return { diario: r.diario ?? [], treinos: r.treinos ?? [], intraday: r.intraday ?? [] };
}

// ===== Painel completo (todas as colunas) =====

const txt = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

function dataLocal(t: LinhaTreinoLida): string {
  return typeof t.biofit_sessao_data === "string" ? t.biofit_sessao_data : String(t.inicio_utc ?? "").slice(0, 10);
}

function zonas(v: unknown): number[] | null {
  return Array.isArray(v) && v.length === 5 && v.every((x) => typeof x === "number") ? (v as number[]) : null;
}

export function montarPainelGarmin(brutos: DadosGarminBrutos): PainelGarmin {
  const dias: DiaRecuperacao[] = brutos.diario
    .filter((d) => typeof d.data === "string")
    .sort((a, b) => String(a.data).localeCompare(String(b.data)))
    .map((d) => ({
      data: String(d.data),
      hrvMs: num(d.vfc_noturna_ms),
      hrvStatus: txt(d.vfc_status),
      hrvMediaSemanal: num(d.vfc_media_semanal_ms),
      hrvBaseBaixo: num(d.vfc_base_baixo_ms),
      hrvBaseAlto: num(d.vfc_base_alto_ms),
      fcRepouso: num(d.fc_repouso_bpm),
      sonoMin: num(d.sono_minutos),
      sonoScore: num(d.sono_score),
      sonoProfundoMin: num(d.sono_profundo_min),
      sonoRemMin: num(d.sono_rem_min),
      sonoLeveMin: num(d.sono_leve_min),
      sonoAcordadoMin: num(d.sono_acordado_min),
      sonoInicioUtc: txt(d.sono_inicio_utc),
      sonoFimUtc: txt(d.sono_fim_utc),
      respiracao: num(d.respiracao_media),
      bodyBatteryAcordar: num(d.body_battery_acordar),
      bodyBatteryMax: num(d.body_battery_max),
      estresse: num(d.estresse_medio),
      passos: num(d.passos),
      prontidaoGarmin: num(d.prontidao_score),
      prontidaoNivel: txt(d.prontidao_nivel),
      statusTreino: txt(d.status_treino),
      cargaAguda: num(d.carga_aguda),
      cargaCronica: num(d.carga_cronica),
      acwrGarmin: num(d.acwr),
      intensidadeMod: num(d.minutos_intensidade_mod),
      intensidadeVig: num(d.minutos_intensidade_vig),
      caloriasAtivas: num(d.calorias_ativas),
    }));

  const treinos: TreinoGarmin[] = brutos.treinos
    .filter((t) => typeof t.inicio_utc === "string")
    .map((t) => ({
      data: dataLocal(t),
      inicioUtc: String(t.inicio_utc),
      tipo: String(t.tipo ?? ""),
      duracaoMin: num(t.duracao_s) !== null ? Math.round((t.duracao_s as number) / 60) : null,
      fcMedia: num(t.fc_media),
      fcMax: num(t.fc_max),
      calorias: num(t.calorias),
      teAerobico: num(t.te_aerobico),
      teAnaerobico: num(t.te_anaerobico),
      zonasFcS: zonas(t.zonas_fc_s),
    }))
    .sort((a, b) => b.inicioUtc.localeCompare(a.inicioUtc));

  const intraday: CurvaIntraday[] = brutos.intraday
    .filter((i) => typeof i.data === "string" && (i.tipo === "body_battery" || i.tipo === "estresse") && Array.isArray(i.pontos))
    .map((i) => ({
      data: String(i.data),
      tipo: i.tipo as TipoCurva,
      pontos: (i.pontos as unknown[]).filter(
        (p): p is [number, number] => Array.isArray(p) && typeof p[0] === "number" && typeof p[1] === "number",
      ),
    }));

  return { dias, treinos, intraday };
}
