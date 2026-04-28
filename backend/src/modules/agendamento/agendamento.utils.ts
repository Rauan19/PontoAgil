export function addMinutes(d: Date, m: number): Date {
  return new Date(d.getTime() + m * 60_000);
}

export function intervalosSobrepostos(
  inicioA: Date,
  duracaoMinA: number,
  inicioB: Date,
  duracaoMinB: number,
): boolean {
  const fimA = addMinutes(inicioA, duracaoMinA);
  const fimB = addMinutes(inicioB, duracaoMinB);
  return inicioA < fimB && inicioB < fimA;
}
