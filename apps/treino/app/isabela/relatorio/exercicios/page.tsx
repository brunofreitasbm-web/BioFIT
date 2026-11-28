"use client";

import { useEffect, useState } from "react";
import { getLog } from "@/lib/isabela/storage";
import { resumoExercicios } from "@/lib/isabela/relatorio";
import type { ResumoExercicio } from "@/lib/relatorio";
import { ExerciciosView } from "@/components/ExerciciosView";
import { RelatorioTabs } from "@/components/isabela/RelatorioTabs";

export default function ExerciciosPage() {
  const [lista, setLista] = useState<ResumoExercicio[] | null>(null);

  useEffect(() => {
    setLista(resumoExercicios(getLog()));
  }, []);

  return <ExerciciosView tabs={<RelatorioTabs />} lista={lista} basePath="/isabela/relatorio" />;
}
