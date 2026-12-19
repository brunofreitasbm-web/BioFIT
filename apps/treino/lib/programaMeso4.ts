import type { GrupoMuscular, SessaoTreino } from "./tipos";
import type { DefExercicioMeso } from "./programaMesos23";

// Meso 4 — Recomposição corporal, sessões de ~55 min. Gerado no Painel geral a partir das metas de volume,
// do mapa de dor e dos equipamentos disponíveis. Rodadas 1–4 = treino (RIR 3 · 2 · 1-2 · 1); rodada 5 = deload.

const BISET = "Biset: alternar sem descanso entre os dois";
const e = (id: string, grupoMuscular: GrupoMuscular, series: number, reps: string, descanso: string, extra: Partial<DefExercicioMeso> = {}): DefExercicioMeso => ({ id, grupoMuscular, series, reps, descanso, ...extra });

export const MESO4: Record<SessaoTreino, DefExercicioMeso[]> = {
  A: [
    e("supino-inclinado-maquina", "Peito", 3, "6-10", "2-3 min"),
    e("puxada-frente-supinada", "Costas", 3, "8-12", "2 min", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("remada-baixa-triangulo", "Costas", 3, "8-12", "2 min", { nome: "Remada baixa na polia (triângulo)", notas: "Dor leve: começar leve (RIR 3)" }),
    e("elevacao-lateral-halteres", "Deltoides", 4, "12-20", "60-90 s", { nome: "Elevação lateral com halteres" }),
    e("face-pull-polia", "Postura", 3, "12-20", "60-90 s", { partida: "12" }),
    e("rosca-bayesian-polia", "Bíceps", 3, "10-15", "60 s", { bisetCom: 7, notas: BISET + ". " + "Dor leve: começar leve (RIR 3)" }),
    e("triceps-barra-reta", "Tríceps", 4, "8-12", "60 s", { bisetCom: 6, notas: BISET + ". " + "Dor leve: começar leve (RIR 3)" }),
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
    e("supino-maquina-convergente", "Peito", 4, "6-10", "2-3 min"),
    e("desenvolvimento-arnold", "Deltoides", 4, "8-12", "2 min", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("peck-deck", "Peito", 4, "10-15", "90 s"),
    e("crucifixo-polia-baixa", "Peito", 3, "10-15", "90 s", { nome: "Crucifixo na polia baixa (ascendente)" }),
    e("elevacao-lateral-banco-inclinado", "Deltoides", 4, "12-20", "60 s", { nome: "Elevação lateral no banco inclinado (de lado)" }),
    e("triceps-overhead-polia-corda", "Tríceps", 2, "10-15", "60-90 s", { notas: "Dor leve: começar leve (RIR 3)" }),
  ],
  D: [
    e("puxada-neutra-fechada", "Costas", 3, "8-12", "2 min", { notas: "Dor leve: começar leve (RIR 3)" }),
    e("remada-cavalinho-apoio-peito", "Costas", 3, "8-12", "2 min"),
    e("pullover-polia", "Costas", 3, "10-15", "90 s", { nome: "Pullover na polia" }),
    e("crucifixo-inverso-polia-cruzada", "Postura", 4, "12-20", "60-90 s"),
    e("y-raise-prono", "Postura", 3, "12-15", "60 s", { partida: "5" }),
    e("extensao-toracica-prono", "Postura", 3, "8-12", "60 s", { pesoCorporal: true, notas: "Dor leve: começar leve (RIR 3)" }),
    e("rosca-martelo-halteres", "Bíceps", 4, "10-12", "60-90 s", { nome: "Rosca martelo com halteres", notas: "Dor leve: começar leve (RIR 3)" }),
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
