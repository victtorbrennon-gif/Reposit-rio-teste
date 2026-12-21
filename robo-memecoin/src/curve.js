// Matemática da curva de ligação (bonding curve) da pump.fun: produto constante
// sobre as reservas virtuais. Valores em SOL e em tokens "inteiros" (não lamports).
export const TOTAL_SUPPLY = 1_000_000_000;

/** Quantos tokens saem ao entrar com `solIn` (já sem taxa). */
export function tokensForSol(vSol, vTokens, solIn) {
  if (solIn <= 0) return 0;
  const k = vSol * vTokens;
  return vTokens - k / (vSol + solIn);
}

/** Quanto SOL sai ao vender `tokensIn` (antes da taxa). */
export function solForTokens(vSol, vTokens, tokensIn) {
  if (tokensIn <= 0) return 0;
  const k = vSol * vTokens;
  return vSol - k / (vTokens + tokensIn);
}

/** Preço spot em SOL por token. */
export function spotPrice(vSol, vTokens) {
  return vSol / vTokens;
}
