import type { FibonacciTriple } from "./fibonacci-sequence"

export function reduceFibonacciRight(triple: FibonacciTriple): FibonacciTriple {
  const nextFibM = triple.fibM1
  const nextFibM1 = triple.fibM2
  const nextFibM2 = nextFibM - nextFibM1
  return {
    fibM2: nextFibM2,
    fibM1: nextFibM1,
    fibM: nextFibM,
  }
}

export function reduceFibonacciLeft(triple: FibonacciTriple): FibonacciTriple {
  const nextFibM = triple.fibM2
  const nextFibM1 = triple.fibM1 - triple.fibM2
  const nextFibM2 = nextFibM - nextFibM1
  return {
    fibM2: nextFibM2,
    fibM1: nextFibM1,
    fibM: nextFibM,
  }
}
