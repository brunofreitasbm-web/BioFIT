import { diasEntre } from "@/lib/datas";
import { LEMBRETE_DIAS as LEMBRETE_CORPO_DIAS, ordenarCorpo, periodoDoDia } from "@/lib/corpo";
import type { RegistroCorpo } from "@/lib/tipos";
import type { Contexto } from "./comum";

// Bloco curto de corpo, usado pela ferramenta de leitura e pelo relatório semanal.

export function resumoLeitura(r: RegistroCorpo) {
  return {
    data: r.data,
    hora: r.quando.slice(11, 16),
    periodo: periodoDoDia(r.quando),
    pesoKg: r.pesoKg,
    gorduraPct: r.gorduraPct,
    massaGordaKg: r.massaGordaKg,
    massaLivreKg: r.massaLivreKg,
    musculoEsqueleticoKg: r.musculoEsqueleticoKg,
    aguaTotalL: r.aguaTotalL,
    gorduraVisceral: r.gorduraVisceral,
    imc: r.imc,
    tmbKcal: r.tmbKcal,
  };
}

export function blocoCorpo(ctx: Contexto) {
  const regs = ordenarCorpo(ctx.dados.corpo);
  if (regs.length === 0) return null;
  const ultima = regs[regs.length - 1];
  const dias = diasEntre(ultima.data, ctx.hoje);
  return {
    ultima: resumoLeitura(ultima),
    diasDesdeUltima: dias,
    lembrete: dias > LEMBRETE_CORPO_DIAS ? `Última bioimpedância há ${dias} dias.` : null,
  };
}
