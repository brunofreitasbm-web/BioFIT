import type { GrupoMuscular } from "./tipos";

// Grupos de membro inferior: na progressão a carga sobe +5% (superior: menor incremento).
export const GRUPOS_INFERIORES = new Set<GrupoMuscular>(["Quadríceps", "Posterior", "Glúteo", "Panturrilha"]);
