"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ExercicioEvolucaoView } from "@/components/ExercicioEvolucaoView";
import { getLog } from "@/lib/storage";
import { getExercicio } from "@/lib/exercicios";
import { historicoExercicio, recordesPessoais, type PontoHistorico, type RecordesPessoais } from "@/lib/relatorio";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";

export default function ExercicioEvolucaoPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const [hist, setHist] = useState<PontoHistorico[] | null>(null);
  const [recordes, setRecordes] = useState<RecordesPessoais | null>(null);
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    setHist(historicoExercicio(id, getLog()));
    setRecordes(recordesPessoais(id, undefined, getLog()));
  }, [id, versaoDados]);

  return <ExercicioEvolucaoView exercicio={getExercicio(id)} hist={hist} recordes={recordes} voltarHref="/relatorio/exercicios" />;
}
