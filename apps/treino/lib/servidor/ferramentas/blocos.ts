import { diasEntre } from "@/lib/datas";
import { LEMBRETE_DIAS as LEMBRETE_CORPO_DIAS, ordenarCorpo, periodoDoDia } from "@/lib/corpo";
import { LEMBRETE_DIAS as LEMBRETE_POSTURA_DIAS, ordenarPostura, sessoesPorDia } from "@/lib/postura";
import type { RegistroCorpo } from "@/lib/tipos";
import type { Contexto } from "./comum";

// Blocos curtos de corpo e postura, usados pelas ferramentas de leitura de cada um e pelo
// relatório semanal.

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

export function blocoPostura(ctx: Contexto) {
  const regs = ordenarPostura(ctx.dados.postura);
  if (regs.length === 0) return null;
  const ultima = regs[regs.length - 1];
  const dias = diasEntre(ultima.data, ctx.hoje);
  const perfil = sessoesPorDia(regs, "perfil");
  return {
    ultimaSessaoPerfil: perfil.length ? perfil[perfil.length - 1] : null,
    diasDesdeUltima: dias,
    lembrete: dias > LEMBRETE_POSTURA_DIAS ? `Última avaliação postural há ${dias} dias.` : null,
  };
}
