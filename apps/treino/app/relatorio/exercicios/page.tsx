"use client";

import { useEffect, useState } from "react";
import { getLog } from "@/lib/storage";
import { resumoExercicios, type ResumoExercicio } from "@/lib/relatorio";
import { ExerciciosView } from "@/components/ExerciciosView";
import { RelatorioTabs } from "@/components/RelatorioTabs";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";

export default function ExerciciosPage() {
  const [lista, setLista] = useState<ResumoExercicio[] | null>(null);
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    setLista(resumoExercicios(getLog()));
  }, [versaoDados]);

  return <ExerciciosView tabs={<RelatorioTabs />} lista={lista} basePath="/relatorio" />;
}
