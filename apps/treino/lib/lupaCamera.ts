import { ALTURA, LARGURA } from "./contornoCorpo";
import type { Ponto2D } from "./tipos";

export const LUPA_PX = 128; // diâmetro da lupa na tela
const LUPA_FOLGA_PX = 28; // distância entre o ponto e a lupa

// Posição da lupa (centro, em px do quadro): acima do ponto; se não couber, abaixo; sempre
// inteira dentro do quadro.
export function posicaoLupa(ponto: Ponto2D, largura: number, altura: number, diametro = LUPA_PX, folga = LUPA_FOLGA_PX) {
  const r = diametro / 2;
  const px = ponto.x * largura;
  const py = ponto.y * altura;
  let cy = py - folga - r;
  if (cy - r < 4) cy = py + folga + r;
  const cx = Math.min(Math.max(px, r + 4), Math.max(r + 4, largura - r - 4));
  return { x: cx, y: Math.min(Math.max(cy, r + 4), Math.max(r + 4, altura - r - 4)) };
}

const PROPORCAO_QUADRO = LARGURA / ALTURA; // 9:16

// Região do vídeo que `object-cover` mostra num quadro 9:16.
export function recorteCover(vw: number, vh: number): { sx: number; sy: number; sw: number; sh: number } {
  if (vw / vh > PROPORCAO_QUADRO) {
    const sw = vh * PROPORCAO_QUADRO;
    return { sx: (vw - sw) / 2, sy: 0, sw, sh: vh };
  }
  const sh = vw / PROPORCAO_QUADRO;
  return { sx: 0, sy: (vh - sh) / 2, sw: vw, sh };
}

// Zoom digital: reduz o recorte em torno do centro, igual ao que o `scale` mostra na tela.
export function recorteComZoom(r: { sx: number; sy: number; sw: number; sh: number }, zoom: number) {
  const sw = r.sw / zoom;
  const sh = r.sh / zoom;
  return { sx: r.sx + (r.sw - sw) / 2, sy: r.sy + (r.sh - sh) / 2, sw, sh };
}
