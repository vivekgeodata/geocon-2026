export function maskEmail(email: string): string {
  const cleaned = email.trim().toLowerCase();
  const atIdx = cleaned.indexOf("@");
  if (atIdx <= 0) return cleaned;
  const local = cleaned.slice(0, atIdx);
  const domain = cleaned.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}
