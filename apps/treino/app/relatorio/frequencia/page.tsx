"use client";

import { useEffect, useState } from "react";
import { calcularFrequenciaPorGrupo, calcularFrequenciaPorSessao, type FrequenciaGrupo, type FrequenciaSessao } from "@/lib/relatorio";
import { getLog, getTodasSessoes } from "@/lib/storage";
import { SESSAO_NOME } from "@/lib/exercicios";
import { RelatorioTabs } from "@/components/RelatorioTabs";
import { FrequenciaView } from "@/components/FrequenciaView";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";
import type { Periodo } from "@/components/SeletorPeriodo";

const nomeTipo = (tipo: FrequenciaSessao["tipo"]) => (tipo === "PPL" ? "Programa anterior (PPL)" : SESSAO_NOME[tipo]);
const letraTipo = (tipo: FrequenciaSessao["tipo"]) => (tipo === "PPL" ? "—" : tipo);

export default function FrequenciaPage() {
  const [periodo, setPeriodo] = useState<Periodo>(30);
  const [porSessao, setPorSessao] = useState<FrequenciaSessao[]>([]);
  const [porGrupo, setPorGrupo] = useState<FrequenciaGrupo[]>([]);
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    setPorSessao(calcularFrequenciaPorSessao(periodo, new Date(), getTodasSessoes()));
    setPorGrupo(calcularFrequenciaPorGrupo(periodo, new Date(), getLog()));
  }, [periodo, versaoDados]);

  return (
    <FrequenciaView
      tabs={<RelatorioTabs />}
      periodo={periodo}
      onPeriodo={setPeriodo}
      porSessao={porSessao}
      porGrupo={porGrupo}
      nomeTipo={nomeTipo}
      letraTipo={letraTipo}
      lerLog={getLog}
    />
  );
}
