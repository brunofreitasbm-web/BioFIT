import type { GrupoMuscular, SessaoTreino } from "./tipos";

// Mesociclos 2 e 3 (hipertrofia, 5 sessões/semana, ~55 min por sessão).
// Fonte: documento "Mesociclos 2 e 3 — hipertrofia, 5 sessões por semana" (projeto PersonalTrainer).
//
// Diferente do Meso 1 (prescrição compartilhada por posição + variação alternada), aqui cada
// meso define a sessão inteira: séries, reps e descanso por exercício, e o número de posições
// pode mudar (Meso 2: C=6 e D=7). `exercicios.ts` resolve nome/vídeo/imagem pelo `id`; ids já
// usados no Meso 1 mantêm o histórico de carga. Ids novos precisam de `nome`.
//
// Esforço (RIR declarado; o real tende a ser ~+1, ver calibração de RIR do app):
//  Meso 2 (acúmulo): R1 3 · R2 2 · R3 1–2 (isolados 1) · R4 1 (isolados 0–1)
//  Meso 3 (intensificação): R1 2 · R2 1–2 · R3 1 (isolados 0–1) · R4 1 (0 na última série do isolado)
// Sem teste de falha (as cargas de partida vêm do histórico/calibração, não de um teste).
// Rodada 5 = deload, como no Meso 1 (−10% carga, metade das séries, RIR 3–4).

export interface DefExercicioMeso {
  id: string;
  grupoMuscular: GrupoMuscular;
  series: number;
  reps: string;
  descanso: string;
  nome?: string; // obrigatório para ids que não existem no Meso 1
  partida?: string;
  notas?: string;
  pesoCorporal?: boolean;
  bisetCom?: number; // ordem do par no biset
  protecao?: string; // região com dor (ver SlotPrograma.protecao)
}

type Lista = DefExercicioMeso[];
const e = (
  id: string,
  grupoMuscular: GrupoMuscular,
  series: number,
  reps: string,
  descanso: string,
  extra: Partial<DefExercicioMeso> = {},
): DefExercicioMeso => ({ id, grupoMuscular, series, reps, descanso, ...extra });

const BISET = "Biset: alternar sem descanso entre os dois";

const MESO2: Record<SessaoTreino, Lista> = {
  A: [
    e("supino-inclinado-maquina", "Peito", 3, "6-10", "2-3 min"),
    e("puxada-frente-supinada", "Costas", 3, "8-12", "2 min"),
    e("remada-baixa-triangulo", "Costas", 3, "8-12", "2 min", { nome: "Remada baixa na polia (triângulo)" }),
    e("elevacao-lateral-halteres", "Deltoides", 4, "12-20", "60-90 s", { nome: "Elevação lateral com halteres", notas: "Carga registrada por halter" }),
    e("face-pull-polia", "Postura", 3, "12-20", "60-90 s", { partida: "12" }),
    e("rosca-bayesian-polia", "Bíceps", 3, "10-15", "60 s", { bisetCom: 7, notas: BISET + " (unilateral)" }),
    e("triceps-barra-reta", "Tríceps", 3, "8-12", "60 s", { bisetCom: 6, notas: BISET + " (polia alta)" }),
  ],
  B: [
    e("leg-press-45", "Quadríceps", 4, "8-12", "2-3 min"),
    e("flexora-sentada", "Posterior", 4, "8-12", "2 min"),
    e("cadeira-extensora", "Quadríceps", 3, "10-15", "90 s"),
    e("elevacao-pelvica-maquina", "Glúteo", 4, "8-12", "90 s"),
    e("panturrilha-em-pe", "Panturrilha", 5, "10-15", "60 s"),
    e("abdominal-polia-alta", "Core", 3, "10-15", "60 s"),
  ],
  C: [
    e("supino-maquina-convergente", "Peito", 4, "6-10", "2-3 min"),
    e("desenvolvimento-arnold", "Deltoides", 4, "8-12", "2 min", { notas: "Carga registrada por halter" }),
    e("peck-deck", "Peito", 4, "10-15", "90 s"),
    e("crucifixo-polia-baixa", "Peito", 3, "10-15", "90 s", { nome: "Crucifixo na polia baixa (ascendente)" }),
    e("elevacao-lateral-banco-inclinado", "Deltoides", 4, "12-20", "60 s", { nome: "Elevação lateral no banco inclinado (de lado)", notas: "Carga registrada por halter" }),
    e("triceps-overhead-polia-corda", "Tríceps", 4, "10-15", "60-90 s"),
  ],
  D: [
    e("puxada-neutra-fechada", "Costas", 3, "8-12", "2 min", { notas: "Triângulo" }),
    e("remada-cavalinho-apoio-peito", "Costas", 3, "8-12", "2 min"),
    e("pullover-polia", "Costas", 3, "10-15", "90 s", { nome: "Pullover na polia" }),
    e("crucifixo-inverso-polia-cruzada", "Postura", 4, "12-20", "60-90 s"),
    e("y-raise-prono", "Postura", 3, "12-15", "60 s", { partida: "5" }),
    e("extensao-toracica-prono", "Postura", 3, "8-12", "60 s", { pesoCorporal: true }),
    e("rosca-martelo-halteres", "Bíceps", 4, "10-12", "60-90 s", { nome: "Rosca martelo com halteres", notas: "Carga registrada por halter" }),
  ],
  E: [
    e("hack-squat", "Quadríceps", 4, "6-10", "2-3 min"),
    e("flexora-deitada", "Posterior", 4, "10-15", "2 min"),
    e("leg-press-unilateral", "Quadríceps", 3, "8-12", "2 min", { notas: "Por perna; registrar a carga total do carrinho" }),
    e("elevacao-pelvica-maquina", "Glúteo", 4, "8-12", "90 s"),
    e("panturrilha-sentado", "Panturrilha", 5, "12-20", "60 s"),
    e("prancha-lateral", "Core", 3, "30-45 s/lado", "45 s", { pesoCorporal: true }),
  ],
};

const MESO3: Record<SessaoTreino, Lista> = {
  A: [
    e("supino-inclinado-hoist", "Peito", 3, "5-8", "2-3 min", { nome: "Supino inclinado Hoist", notas: "Aparelho novo: calibrar a carga (RIR 2)" }),
    e("puxada-neutra-fechada", "Costas", 3, "6-10", "2-3 min", { notas: "Triângulo, pegada neutra; usar straps. " + "Cotovelo protegido: começar leve (RIR 3)" }),
    e("remada-inclinada-articulada", "Costas", 3, "8-12", "2 min", { nome: "Remada inclinada articulada", notas: "Aparelho novo: calibrar a carga (RIR 2)" }),
    e("elevacao-lateral-em-pe-maquina", "Deltoides", 4, "12-20", "60-90 s", { nome: "Elevação lateral em pé (máquina)", notas: "Aparelho novo: calibrar a carga (RIR 2)" }),
    e("face-pull-polia", "Postura", 3, "12-20", "60-90 s", { partida: "12" }),
    e("rosca-bayesian-polia", "Bíceps", 4, "10-15", "60 s", { bisetCom: 7, notas: BISET + " (unilateral). " + "Cotovelo protegido: começar leve (RIR 3)" }),
    e("triceps-corda", "Tríceps", 3, "10-15", "60 s", { bisetCom: 6, notas: BISET + " (pushdown, cotovelo junto ao corpo). Cotovelo protegido: começar leve (RIR 3)" }),
  ],
  B: [
    e("hack-squat", "Quadríceps", 4, "5-8", "2-3 min"),
    e("flexora-sentada", "Posterior", 4, "8-12", "2 min"),
    e("leg-press-45", "Quadríceps", 3, "8-12", "2 min"),
    e("elevacao-pelvica-maquina", "Glúteo", 4, "6-10", "90 s"),
    e("panturrilha-em-pe", "Panturrilha", 5, "8-12", "60 s"),
    e("abdominal-maquina", "Core", 3, "8-12", "60 s", { nome: "Abdominal na máquina", notas: "Aparelho novo: calibrar a carga" }),
  ],
  C: [
    e("multi-press-hoist", "Peito", 4, "5-8", "2-3 min", { nome: "Supino multi-press Hoist", notas: "Aparelho novo: calibrar a carga (RIR 2)" }),
    e("desenvolvimento-maquina", "Deltoides", 4, "6-10", "2-3 min", { notas: "Cotovelo protegido: pegada frouxa, começar leve (RIR 3)" }),
    e("crossover-polia-alta", "Peito", 3, "10-15", "90 s"),
    e("elevacao-lateral-polia-unilateral", "Deltoides", 4, "12-20", "60 s", { nome: "Elevação lateral na polia (unilateral)", notas: "Alça no punho, pegada frouxa; carga por lado. Cotovelo protegido: começar leve (RIR 3)" }),
    e("triceps-corda", "Tríceps", 4, "10-15", "60-90 s", { notas: "Pushdown, cotovelo junto ao corpo. Cotovelo protegido: começar leve (RIR 3)" }),
    e("peck-deck", "Peito", 4, "10-15", "90 s"),
  ],
  D: [
    e("graviton-neutra", "Costas", 3, "5-8", "2-3 min", { notas: "Registrar a ASSISTÊNCIA: progredir = diminuir o número" }),
    e("remada-sentada-hoist", "Costas", 3, "8-12", "2 min", { nome: "Remada sentada Hoist", notas: "Aparelho novo: calibrar a carga (RIR 2)" }),
    e("remada-alta-polia-corda", "Postura", 3, "12-15", "90 s", { nome: "Remada alta na polia (corda)" }),
    e("crucifixo-inverso-maquina", "Postura", 4, "12-20", "60-90 s"),
    e("y-raise-prono", "Postura", 3, "12-15", "60 s", { partida: "5" }),
    e("extensao-toracica-prono", "Postura", 3, "8-12", "60 s", { pesoCorporal: true }),
    e("rosca-polia-baixa-corda", "Bíceps", 4, "10-12", "60-90 s", { nome: "Rosca na polia baixa com corda (pegada neutra)", notas: "Cotovelo protegido: começar leve (RIR 3)" }),
  ],
  E: [
    e("agachamento-smith", "Quadríceps", 3, "6-10", "2-3 min"),
    e("flexora-deitada", "Posterior", 5, "10-15", "2 min"),
    e("cadeira-extensora", "Quadríceps", 3, "12-15", "90 s"),
    e("elevacao-pelvica-maquina", "Glúteo", 4, "8-12", "90 s"),
    e("panturrilha-sentado", "Panturrilha", 5, "10-15", "60 s"),
    e("prancha-lateral", "Core", 3, "30-45 s/lado", "45 s", { pesoCorporal: true }),
  ],
};

// Só os mesos 2 e 3. Meso 1 e a regra de alternância dos demais continuam em SLOTS (exercicios.ts).
export const PROGRAMA_MESOS_23: Record<2 | 3, Record<SessaoTreino, Lista>> = { 2: MESO2, 3: MESO3 };
