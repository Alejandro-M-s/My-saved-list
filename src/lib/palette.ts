/**
 * Colores por categoría (los de las etiquetas de Notion, más los nuevos).
 * [fondo claro, texto claro, fondo oscuro, texto oscuro]
 */
export const PALETTE: Record<string, [string, string, string, string]> = {
  utiles: ["#E7DDD3", "#6B4F3A", "#3A3029", "#E3C8B0"],
  viajes: ["#D5E6F4", "#2B5A80", "#1F3344", "#A9CDEE"],
  rest: ["#F6DDC6", "#8A4B1B", "#43301F", "#F2C49B"],
  ideas: ["#E6DDF3", "#5B3E86", "#322843", "#CDB8EF"],
  ver: ["#D8EBDD", "#2F6A42", "#213A2A", "#A9D8B6"],
  wish: ["#F5DCE6", "#8C3459", "#43263A", "#F0B5CC"],
  exp: ["#F8DAD6", "#963C31", "#45282A", "#F2B3AA"],
  rec: ["#E4E4E0", "#4C4C47", "#2E2F2C", "#D3D3CC"],
  bares: ["#F3E3C3", "#7A5418", "#3E3218", "#EBCB8B"],
  regalos: ["#F7D9EE", "#83306F", "#40213A", "#EBB0DA"],
  casa: ["#DCE9E4", "#2E6353", "#1F3830", "#A3D3C2"],
  estilo: ["#E9E0F0", "#5D4480", "#2F2740", "#CDB9E6"],
  deporte: ["#DDEBCF", "#44662A", "#28381C", "#B8D99A"],
  new: ["#FFF3C9", "#7A5A00", "#3E3514", "#F2D77E"],
};

/** Variables CSS --c-<clave> y --c-<clave>-i. Las tarjetas son siempre claras, así que se usan los tonos claros. */
export function paletteCss(): string {
  const light = Object.entries(PALETTE).map(([k, [b, f]]) => `--c-${k}:${b};--c-${k}-i:${f};`).join("");
  return `:root{${light}}`;
}
