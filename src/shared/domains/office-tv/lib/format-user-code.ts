export function formatUserCode(code: string): string {
  const clean = code.replace(/[\s-]/g, '')
  return clean.length > 4 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean
}
