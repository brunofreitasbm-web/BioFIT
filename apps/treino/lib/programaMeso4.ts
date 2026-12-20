import type { GrupoMuscular, SessaoTreino } from "./tipos";
import type { DefExercicioMeso } from "./programaMesos23";

// Meso 4 — Recomposição corporal, sessões de ~55 min. Gerado no Painel geral a partir das metas de volume,
// do mapa de dor e dos equipamentos disponíveis. Rodadas 1–4 = treino (RIR 3 · 2 · 1-2 · 1, em
// RIR_POR_RODADA); rodada 5 = deload.
// Mapa de dor de 20/12/2026: cotovelo FORTE (epicondilite lateral e medial nos dois braços, dor 7/10)
// e lombar leve. Sem rosca nem tríceps direto; puxada e desenvolvimento trocados; o que ainda pede
// pegada vem com `protecao: "cotovelo"` (RIR 3, sem subir carga). Para reabrir rosca/tríceps, gere de
// novo no Montar treino com o cotovelo no nível de dor atual.

const BISET = "Biset: alternar sem descanso entre os dois";
const e = (id: string, grupoMuscular: GrupoMuscular, series: number, reps: string, descanso: string, extra: Partial<DefExercicioMeso> = {}): DefExercicioMeso => ({ id, grupoMuscular, series, reps, descanso, ...extra });

export const MESO4: Record<SessaoTreino, DefExercicioMeso[]> = {
  A: [
    e("supino-inclinado-maquina", "Peito", 3, "6-10", "2-3 min", { protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("remada-cavalinho-apoio-peito", "Costas", 3, "8-12", "2 min", { protecao: "cotovelo", notas: "Aparelho trocado: calibrar a carga" + ". " + "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("remada-baixa-triangulo", "Costas", 3, "8-12", "2 min", { nome: "Remada baixa na polia (triângulo)", protecao: "cotovelo", notas: "Dor leve: começar leve (RIR 3)" + ". " + "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("elevacao-lateral-em-pe-maquina", "Deltoides", 4, "12-20", "60-90 s", { nome: "Elevação lateral em pé (máquina)", notas: "Aparelho trocado: calibrar a carga (RIR 2)" }),
    e("face-pull-polia", "Postura", 3, "12-20", "60-90 s", { partida: "12", protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
  ],
  B: [
    e("leg-press-45", "Quadríceps", 5, "8-12", "2-3 min", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("flexora-sentada", "Posterior", 5, "8-12", "2 min"),
    e("cadeira-extensora", "Quadríceps", 3, "10-15", "90 s"),
    e("elevacao-pelvica-maquina", "Glúteo", 3, "8-12", "90 s", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("panturrilha-em-pe", "Panturrilha", 2, "10-15", "60 s"),
    e("abdominal-polia-alta", "Core", 2, "10-15", "60 s", { notas: "Dor leve: começar leve (RIR 3)" }),
  ],
  C: [
    e("supino-maquina-convergente", "Peito", 4, "6-10", "2-3 min", { protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("elevacao-lateral-em-pe-maquina", "Deltoides", 4, "12-20", "60-90 s", { nome: "Elevação lateral em pé (máquina)", notas: "Aparelho trocado: calibrar a carga (RIR 2)" }),
    e("peck-deck", "Peito", 4, "10-15", "90 s", { protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("crucifixo-polia-baixa", "Peito", 3, "10-15", "90 s", { nome: "Crucifixo na polia baixa (ascendente)", protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("elevacao-lateral-banco-inclinado", "Deltoides", 4, "12-20", "60 s", { nome: "Elevação lateral no banco inclinado (de lado)", protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
  ],
  D: [
    e("remada-sentada-hoist", "Costas", 3, "8-12", "2 min", { nome: "Remada sentada Hoist", protecao: "cotovelo", notas: "Aparelho trocado: calibrar a carga" + ". " + "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("remada-cavalinho-apoio-peito", "Costas", 3, "8-12", "2 min", { protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("pullover-polia", "Costas", 3, "10-15", "90 s", { nome: "Pullover na polia", protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("crucifixo-inverso-polia-cruzada", "Postura", 4, "12-20", "60-90 s", { protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("y-raise-prono", "Postura", 3, "12-15", "60 s", { partida: "5", protecao: "cotovelo", notas: "Cotovelo protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício" }),
    e("extensao-toracica-prono", "Postura", 3, "8-12", "60 s", { pesoCorporal: true, notas: "Dor leve: começar leve (RIR 3)" }),
  ],
  E: [
    e("hack-squat", "Quadríceps", 5, "6-10", "2-3 min"),
    e("flexora-deitada", "Posterior", 5, "10-15", "2 min"),
    e("leg-press-unilateral", "Quadríceps", 3, "8-12", "2 min", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("elevacao-pelvica-maquina", "Glúteo", 3, "8-12", "90 s", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("panturrilha-sentado", "Panturrilha", 2, "12-20", "60 s"),
    e("prancha-lateral", "Core", 2, "30-45 s/lado", "45 s", { pesoCorporal: true, notas: "Dor leve: começar leve (RIR 3)" }),
  ],
};