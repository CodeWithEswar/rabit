export function explainBoundaryRead(
  low: number,
  high: number,
  lowValue: number,
  highValue: number,
  iteration: number,
): string {
  return `Iteration ${iteration}: active interval [${low}, ${high}] with boundaries a[${low}] = ${lowValue} and a[${high}] = ${highValue}.`
}

export function explainFormulaStep(params: {
  low: number
  high: number
  lowValue: number
  highValue: number
  target: number
  numerator: number
  denominator: number
  position: number
}): string {
  return `pos = ${params.low} + floor(((${params.target} - ${params.lowValue}) × (${params.high} - ${params.low})) / (${params.highValue} - ${params.lowValue})) = ${params.low} + floor(${params.numerator} / ${params.denominator}) = ${params.position}.`
}

export function explainProbeComparison(
  position: number,
  value: number,
  target: number,
): string {
  if (value === target) {
    return `Probe a[${position}] = ${value} matches target ${target}.`
  }
  if (value < target) {
    return `Probe a[${position}] = ${value} < ${target}: eliminate [${position}] and earlier indices, setting low = ${position + 1}.`
  }
  return `Probe a[${position}] = ${value} > ${target}: eliminate [${position}] and later indices, setting high = ${position - 1}.`
}
