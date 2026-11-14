export function countVisibleScopes(
  available: number,
  widths: readonly number[],
  overflowWidths: readonly number[],
  gap: number
) {
  let used = 0
  let visible = 0
  for (let count = 0; count <= widths.length; count++) {
    if (count > 0) used += widths[count - 1] + (count > 1 ? gap : 0)
    const hidden = widths.length - count
    const required =
      used + (hidden ? overflowWidths[hidden - 1] + (count ? gap : 0) : 0)
    if (required <= available) visible = count
  }
  return visible
}
