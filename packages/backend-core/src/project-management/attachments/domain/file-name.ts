export const FILE_NAME_MAX_LENGTH = 255;

export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[/\\]/).pop() ?? '';
  const clean = base
    .replace(/[\p{Cc}"]/gu, '')
    .trim()
    .replace(/^\.+/, '');
  return clean.slice(-FILE_NAME_MAX_LENGTH);
}
