"use client";

import { useState } from "react";
import { CardBackup, type MensagemBackup } from "@/components/CardBackup";
import { exportarTudo, importarTudo } from "@/lib/isabela/storage";

export function BackupCard() {
  const [mensagem, setMensagem] = useState<MensagemBackup>(null);
  return (
    <CardBackup exportar={exportarTudo} importar={importarTudo} prefixoArquivo="meu-treino-backup" mensagem={mensagem} aoMensagem={setMensagem} />
  );
}
