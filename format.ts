export function formatPhone(digits: string): string {
  const clean = digits.replace(/\D/g, "");
  if (clean.length !== 9) return digits;
  return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
}

export function formatEuros(cents: number): string {
  return `${(cents / 100).toFixed(2).replace(".", ",")} €`;
}
