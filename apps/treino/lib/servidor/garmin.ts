import fs from "fs";
import path from "path";
import { arred, num } from "@/lib/numeros";
import { supabaseConfigurado } from "@/lib/supabase/config";
import type { Convertido, LinhaDiarioLida, LinhaTreinoLida } from "@/lib/supabase/garminTipos";
import { rpc } from "@/lib/supabase/rpc";

// Dados do Garmin no formato de `garmin-data.json` (o mesmo que o biofit_garmin_sync.py grava).
interface DadosGarmin {
  diario: LinhaDiarioLida[];
  treinos: LinhaTreinoLida[];
}

function lerArquivoLocal(): DadosGarmin | null {
  const filePath = path.join(process.cwd(), ".local", "garmin-data.json");
  if (!fs.existsSync(filePath)) return null;
  const data = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  return {
    diario: Array.isArray(data?.diario) ? data.diario : [],
    treinos: Array.isArray(data?.treinos) ? data.treinos : [],
  };
}

// Na Vercel não existe o arquivo do PC: o sync envia à edge function `biofit-garmin-ingest` e o
// app lê via RPC `biofit_garmin_get` (mesmo segredo do backup). Sem as variáveis do Supabase
// (dev local), cai no `.local/garmin-data.json` (fora de `public/`, que a Vercel serve; ignorado pelo git).
async function lerGarmin(): Promise<DadosGarmin | null> {
  if (!supabaseConfigurado()) return lerArquivoLocal();
  const r = (await rpc("biofit_garmin_get", { p_dias: 60 })) as Partial<DadosGarmin> | null;
  return {
    diario: Array.isArray(r?.diario) ? r.diario : [],
    treinos: Array.isArray(r?.treinos) ? r.treinos : [],
  };
}

export interface DiaGarminLido {
  data: string;
  sonoMinutos: number | null;
  sonoHoras: number | null;
  sonoScore: number | null;
  hrvMs: number | null;
  vfcStatus: string | null;
  fcRepouso: number | null;
  bodyBatteryAcordar: number | null;
  bodyBatteryMax: number | null;
  estresse: number | null;
  passos: number | null;
}

interface AtividadeGarminLida {
  data: string;
  tipo: string;
  duracaoMin: number | null;
  fcMedia: number | null;
  calorias: number | null;
}

interface GarminLido {
  dias: DiaGarminLido[]; // do mais recente ao mais antigo
  atividades: AtividadeGarminLida[]; // na ordem do banco
}

function diaLido(l: LinhaDiarioLida & { data: string }): DiaGarminLido {
  const sono = num(l.sono_minutos);
  return {
    data: l.data,
    sonoMinutos: sono,
    sonoHoras: sono === null ? null : arred(sono / 60),
    sonoScore: num(l.sono_score),
    hrvMs: num(l.vfc_noturna_ms),
    vfcStatus: typeof l.vfc_status === "string" ? l.vfc_status : null,
    fcRepouso: num(l.fc_repouso_bpm),
    bodyBatteryAcordar: num(l.body_battery_acordar),
    bodyBatteryMax: num(l.body_battery_max),
    estresse: num(l.estresse_medio),
    passos: num(l.passos),
  };
}

function atividadeLida(t: LinhaTreinoLida): AtividadeGarminLida {
  const duracao = num(t.duracao_s);
  return {
    data: typeof t.biofit_sessao_data === "string" ? t.biofit_sessao_data : String(t.inicio_utc ?? "").slice(0, 10),
    tipo: String(t.tipo ?? ""),
    duracaoMin: duracao === null ? null : Math.round(duracao / 60),
    fcMedia: num(t.fc_media),
    calorias: num(t.calorias),
  };
}

// Única leitura tipada do Garmin para o app e o MCP. Linhas sem `data` são descartadas.
// null = sem Supabase e sem arquivo local.
export async function lerGarminLido(): Promise<GarminLido | null> {
  const dados = await lerGarmin();
  if (!dados) return null;
  const dias = dados.diario
    .filter((l): l is LinhaDiarioLida & { data: string } => typeof l.data === "string")
    .map(diaLido)
    .sort((a, b) => b.data.localeCompare(a.data));
  return { dias, atividades: dados.treinos.map(atividadeLida) };
}

// Grava o que o webhook da Garmin Health API entregou (merge no banco: campo nulo não apaga).
export async function gravarGarmin(c: Pick<Convertido, "diario" | "treinos">): Promise<{ diario: number; treinos: number }> {
  const r = (await rpc("biofit_garmin_put", { p_diario: c.diario, p_treinos: c.treinos })) as { diario?: number; treinos?: number } | null;
  return { diario: r?.diario ?? 0, treinos: r?.treinos ?? 0 };
}
