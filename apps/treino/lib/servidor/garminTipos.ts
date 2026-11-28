// Linhas de biofit_garmin_diario / biofit_garmin_treino / biofit_garmin_intraday, no formato do
// banco. Neutras: quem escreve (webhook, Personal API), quem lê (app, painel) e as ferramentas
// do MCP usam os mesmos tipos.

// Colunas que os conversores de ingestão preenchem.
export interface LinhaDiario {
  data: string;
  vfc_noturna_ms: number | null;
  vfc_status: string | null;
  vfc_media_semanal_ms: number | null;
  fc_repouso_bpm: number | null;
  sono_minutos: number | null;
  sono_score: number | null;
  body_battery_acordar: number | null;
  body_battery_max: number | null;
  estresse_medio: number | null;
  passos: number | null;
}

export interface LinhaTreino {
  garmin_activity_id: number;
  inicio_utc: string;
  tipo: string | null;
  duracao_s: number | null;
  fc_media: number | null;
  fc_max: number | null;
  calorias: number | null;
  biofit_sessao_data: string;
}

// Colunas extras (migration 0006) que o sync em Python grava e só o painel lê.
export interface ColunasDiarioExtra {
  vfc_base_baixo_ms: number | null;
  vfc_base_alto_ms: number | null;
  sono_profundo_min: number | null;
  sono_rem_min: number | null;
  sono_leve_min: number | null;
  sono_acordado_min: number | null;
  sono_inicio_utc: string | null;
  sono_fim_utc: string | null;
  respiracao_media: number | null;
  prontidao_score: number | null;
  prontidao_nivel: string | null;
  status_treino: string | null;
  carga_aguda: number | null;
  carga_cronica: number | null;
  acwr: number | null;
  minutos_intensidade_mod: number | null;
  minutos_intensidade_vig: number | null;
  calorias_ativas: number | null;
}

export interface ColunasTreinoExtra {
  te_aerobico: number | null;
  te_anaerobico: number | null;
  zonas_fc_s: number[] | null;
}

// Linha lida do banco (jsonb): qualquer coluna pode faltar.
export type LinhaDiarioLida = Partial<LinhaDiario & ColunasDiarioExtra>;
export type LinhaTreinoLida = Partial<LinhaTreino & ColunasTreinoExtra>;

// Curva intradia, crua: o painel valida cada campo.
export interface LinhaIntraday {
  data?: unknown;
  tipo?: unknown;
  pontos?: unknown;
}

export interface Convertido {
  diario: LinhaDiario[];
  treinos: LinhaTreino[];
  usuarios: string[]; // userId (Garmin) visto na entrega: serve para travar GARMIN_API_USER_ID
  ignorados: Record<string, number>;
}
