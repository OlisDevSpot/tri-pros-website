// The figure as the money field draws it, so the box can be sized to it. Half a character of slack covers the one the
// field shows mid-typing before it becomes a value ("185." or "185.0").
export function moneyFigureWidth(value: number | null, cents: boolean, placeholder: string): string {
  const figure = value === null
    ? placeholder
    : `$${value.toLocaleString('en-US', { minimumFractionDigits: cents && !Number.isInteger(value) ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`
  return `${figure.length + 0.5}ch`
}
