// Quanto esforço pedir em cada série. Na retomada (primeiros treinos depois de uma pausa) o
// objetivo é só aprender o movimento com carga leve; depois, hipertrofia com margem de segurança.
export function textoDeEsforco(composto: boolean, retomada: boolean): string {
  if (retomada) return "Carga leve: termine cada série sobrando 3-4 repetições";
  return composto ? "Pare quando sobrarem 1-2 repetições" : "Pare quando sobrarem 0-1 repetições";
}
