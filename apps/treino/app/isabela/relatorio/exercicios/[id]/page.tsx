"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ExercicioEvolucaoView } from "@/components/ExercicioEvolucaoView";
import { getLog } from "@/lib/isabela/storage";
import { getExercicio } from "@/lib/isabela/exercicios";
import { recordesPorFaixa, type RecordesDaFaixa } from "@/lib/recordes";
import { historicoExercicio, recordesPessoais, type PontoHistorico, type RecordesPessoais } from "@/lib/relatorio";

export default function ExercicioEvolucaoPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const [hist, setHist] = useState<PontoHistorico[] | null>(null);
  const [recordes, setRecordes] = useState<RecordesPessoais | null>(null);
  const [faixas, setFaixas] = useState<RecordesDaFaixa[] | null>(null);

  useEffect(() => {
    setHist(historicoExercicio(id, getLog()));
    setRecordes(recordesPessoais(id, undefined, getLog()));
    setFaixas(recordesPorFaixa(id, getLog()));
  }, [id]);

  return <ExercicioEvolucaoView exercicio={getExercicio(id)} hist={hist} recordes={recordes} faixas={faixas} voltarHref="/isabela/relatorio/exercicios" />;
}
