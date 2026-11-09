export function normalizeUserCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase()
}
