export function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}

export function sanitizeSingleLine(value: string): string {
  return sanitizeText(value).replace(/\s+/g, " ");
}
