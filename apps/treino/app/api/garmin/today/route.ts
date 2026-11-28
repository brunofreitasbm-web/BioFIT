import { NextResponse } from "next/server";
import { lerGarminLido } from "@/lib/servidor/garmin";
import { avaliarVfc } from "@/lib/prontidao";

export const runtime = "nodejs";
// Sem isso o Next pré-renderiza a resposta no build e o cartão fica congelado até o próximo deploy.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const garmin = await lerGarminLido();
    if (!garmin) {
      return NextResponse.json({
        disponivel: false,
        mensagem: "Nenhum dado do Garmin sincronizado ainda. Execute a sincronização.",
        biometria: null,
      });
    }

    const { dias, atividades } = garmin; // dias: mais recente primeiro
    if (dias.length === 0) {
      return NextResponse.json({
        disponivel: false,
        biometria: null,
      });
    }

    const maisRecente = dias[0];
    const biometria = {
      data: maisRecente.data,
      bodyBattery: maisRecente.bodyBatteryAcordar ?? maisRecente.bodyBatteryMax,
      sonoMinutos: maisRecente.sonoMinutos,
      sonoHoras: maisRecente.sonoHoras,
      sonoScore: maisRecente.sonoScore,
      hrvStatus: maisRecente.vfcStatus,
      hrvMs: maisRecente.hrvMs,
      stress: maisRecente.estresse,
      fcRepouso: maisRecente.fcRepouso,
      passos: maisRecente.passos,
    };

    // Janela dos últimos 30 dias (mais antigo primeiro) para o Coach cruzar com a bioimpedância.
    const janela = {
      diario: dias
        .slice(0, 30)
        .reverse()
        .map((d) => ({
          data: d.data,
          sonoHoras: d.sonoHoras,
          sonoScore: d.sonoScore,
          hrvMs: d.hrvMs,
          fcRepouso: d.fcRepouso,
          passos: d.passos,
          estresse: d.estresse,
          bodyBattery: d.bodyBatteryAcordar ?? d.bodyBatteryMax,
        })),
      treinos: atividades.slice(0, 30).map((t) => ({ ...t, fcMedia: t.fcMedia === null ? null : Math.round(t.fcMedia) })),
    };

    // A base da VFC precisa de ~5 semanas: avalia sobre tudo o que foi lido, não só a janela de 30 dias.
    const vfc = avaliarVfc(dias, maisRecente.data);

    return NextResponse.json({
      disponivel: true,
      biometria,
      janela,
      vfc,
    });
  } catch (error) {
    console.error("[Erro na rota Garmin]:", error);
    return NextResponse.json(
      { disponivel: false, erro: "Falha ao carregar dados do Garmin" },
      { status: 500 },
    );
  }
}
