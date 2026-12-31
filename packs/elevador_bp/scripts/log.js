// Diagnóstico no console do servidor (não é texto para o jogador).
export function warn(tag, e) {
  try {
    console.warn("[elev] " + tag + ": " + (e?.message ?? e));
  } catch { /* console indisponível */ }
}
