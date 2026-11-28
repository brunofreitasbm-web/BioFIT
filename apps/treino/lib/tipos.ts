import type { SessaoLegada } from "./arquivo/pplV4";

export type GrupoMuscular =
  | "Peito"
  | "Costas"
  | "Deltoides"
  | "Bíceps"
  | "Tríceps"
  | "Quadríceps"
  | "Posterior"
  | "Glúteo"
  | "Panturrilha"
  | "Postura"
  | "Core";

// Sequência fixa A → B → C → D → E → A. Não existe "treino de quarta": faltou um dia, faz o
// próximo da fila.
export type SessaoTreino = "A" | "B" | "C" | "D" | "E";
export type EscolhaDoDia = SessaoTreino | "DESCANSO";

// Uma variação de exercício para uma posição da sessão. Cada posição tem uma variação para o
// Mesociclo 1 e outra para o Mesociclo 2 (coluna "Meso 2 (troca)" da planilha).
// O `id` é do EXERCÍCIO, não da posição: o mesmo exercício em sessões/mesos diferentes
// (ex.: Hack squat em B no meso 1 e em E no meso 2) compartilha o histórico de carga.
export interface VariacaoExercicio {
  id: string;
  nome: string;
  partida: string; // "45", "42,5", "calibrar", "peso corporal"
  notas: string;
  youtubeId: string | null;
  // Grupos trabalhados indiretamente, com peso (0,5 = meia série por série feita). Entram no
  // volume por grupo do relatório, não na frequência.
  secundarios?: Partial<Record<GrupoMuscular, number>>;
  // Pasta das fotos início/fim em `public/exercicios/` (free-exercise-db). null = sem foto.
  imagem?: string | null;
}

// Prescrição de uma posição dentro da sessão — vale para as duas variações (meso 1 e 2).
export interface SlotPrograma {
  sessao: SessaoTreino;
  ordem: number;
  grupoMuscular: GrupoMuscular;
  series: number;
  reps: string;
  descanso: string;
  testeFalha: boolean; // "Teste falha (rod.1)" = SIM
  composto: boolean; // exercícios 1–2 de cada sessão: alvo de esforço RIR 1–2 (isolados: 0–1)
  pesoCorporal: boolean; // carga opcional no registro
  bisetCom?: number; // ordem do par no biset (A6 rosca + tríceps)
  meso1: VariacaoExercicio;
  meso2: VariacaoExercicio;
}

// Slot já resolvido para o mesociclo corrente — é o formato que a UI consome.
export interface ExercicioEfetivo extends Omit<SlotPrograma, "meso1" | "meso2">, VariacaoExercicio {}

// `S` é o conjunto de sessões do programa: o app principal usa A–E, o /isabela usa A–D.
export interface SerieRegistradaDe<S extends string = SessaoTreino> {
  exercicioId: string;
  data: string; // YYYY-MM-DD
  serieNumero: number;
  cargaKg: number | null;
  reps: number | null;
  rir?: number | null; // só na última série
  sessao?: S; // a partir do meso 1; registros do PPL não têm
  observacoes?: string;
  registradoEm: string; // ISO timestamp
}
export type SerieRegistrada = SerieRegistradaDe;

export interface RegistroSessaoDe<T extends string = SessaoTreino | SessaoLegada> {
  data: string; // YYYY-MM-DD
  sessaoTipo: T;
  inicioISO: string;
  fimISO: string | null;
  atualizadoEm?: string; // ISO — última mudança (iniciar/terminar/reabrir), desempata o sync
}
export type RegistroSessao = RegistroSessaoDe;

export interface RegistroBikeIndoor {
  data: string; // YYYY-MM-DD
  tempoMinutos: number;
  concluido: boolean;
  registradoEm: string; // ISO timestamp
}

// Massa magra e gorda de um segmento do corpo (bioimpedância segmentada).
export interface SegmentoCorpo {
  massaMagraKg: number | null;
  massaGordaKg: number | null;
}

export type NomeSegmento = "bracoDireito" | "bracoEsquerdo" | "tronco" | "pernaDireita" | "pernaEsquerda";

// Uma medição de composição corporal (hoje, só a importada dos relatórios da Avanutri).
// `chave` é única por medição ("avanutri:<id>") e é o que o sync usa para não duplicar.
export interface RegistroCorpo {
  chave: string;
  fonte: "avanutri";
  data: string; // YYYY-MM-DD, horário local de quem mediu
  quando: string; // YYYY-MM-DDTHH:mm:ss, mesmo horário local (a hora do dia importa na leitura)
  pesoKg: number;
  gorduraPct: number | null;
  massaGordaKg: number | null;
  massaLivreKg: number | null; // sem gordura (ffm)
  musculoEsqueleticoKg: number | null;
  aguaTotalL: number | null;
  aguaIntraL: number | null;
  aguaExtraL: number | null;
  gorduraVisceral: number | null;
  imc: number | null;
  proteinaKg: number | null;
  mineraisKg: number | null;
  tmbKcal: number | null;
  idadeMetabolica: number | null;
  segmentos: Record<NomeSegmento, SegmentoCorpo> | null;
  registradoEm: string; // ISO — quando foi importada; desempata o sync
}

// ===== Postura (avaliação por foto) =====

export interface Ponto2D {
  x: number; // 0–1, fração da largura da foto
  y: number; // 0–1, fração da altura da foto
}

export type VistaPostura = "perfil" | "frontal";

// Uma captura de postura: os pontos marcados na foto (do detector e dos toques) e os ângulos
// calculados. A foto não é guardada. `chave` é única por captura ("postura:<quando>:<vista>").
export interface RegistroPostura {
  chave: string;
  vista: VistaPostura;
  data: string; // YYYY-MM-DD local
  quando: string; // YYYY-MM-DDTHH:mm:ss local
  proporcao: number; // largura / altura da foto, para refazer as contas a partir dos pontos
  pontos: Record<string, Ponto2D>;
  medidas: Record<string, number>;
  confiancaDeteccao: number | null; // visibilidade média dos pontos do detector (0–1); null = tudo manual
  registradoEm: string; // ISO — desempata o sync
}

// Aba "Calibração RIR": na rodada 1, antes da última série de um exercício "Teste falha",
// anota-se o palpite de reps até a falha. O real vem da própria série registrada.
export interface PalpiteCalibracao {
  data: string; // YYYY-MM-DD
  exercicioId: string;
  palpite: number;
}
