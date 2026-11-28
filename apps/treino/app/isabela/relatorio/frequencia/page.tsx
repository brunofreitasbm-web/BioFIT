"use client";

import { useEffect, useState } from "react";
import { calcularFrequenciaPorGrupo, calcularFrequenciaPorSessao, type FrequenciaSessao } from "@/lib/isabela/relatorio";
import type { FrequenciaGrupo } from "@/lib/relatorio";
import { getLog, getTodasSessoes } from "@/lib/isabela/storage";
import { SESSAO_NOME } from "@/lib/isabela/exercicios";
import { RelatorioTabs } from "@/components/isabela/RelatorioTabs";
import { FrequenciaView } from "@/components/FrequenciaView";
import type { Periodo } from "@/components/SeletorPeriodo";

export default function FrequenciaPage() {
  const [periodo, setPeriodo] = useState<Periodo>(30);
  const [porSessao, setPorSessao] = useState<FrequenciaSessao[]>([]);
  const [porGrupo, setPorGrupo] = useState<FrequenciaGrupo[]>([]);

  useEffect(() => {
    const agora = new Date();
    setPorSessao(calcularFrequenciaPorSessao(periodo, agora, getTodasSessoes()));
    setPorGrupo(calcularFrequenciaPorGrupo(periodo, agora, getLog()));
  }, [periodo]);

  return (
    <FrequenciaView
      tabs={<RelatorioTabs />}
      periodo={periodo}
      onPeriodo={setPeriodo}
      porSessao={porSessao}
      porGrupo={porGrupo}
      nomeTipo={(tipo) => SESSAO_NOME[tipo]}
      lerLog={getLog}
    />
  );
}
