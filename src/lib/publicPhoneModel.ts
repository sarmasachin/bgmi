/** Phone model shown on public reviews. An email must never appear there. */
export function publicPhoneModel(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text || text.includes("@")) return null;
  return text;
}
