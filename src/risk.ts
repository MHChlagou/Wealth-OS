export interface PositionSizeResult {
  riskAmount: number
  lossPerUnit: number
  positionSize: number
}

/**
 * Generic position sizing estimate.
 * valuePerUnit is the account-currency loss for one position unit per one price unit.
 * Contract-specific pip/tick value must be supplied by the user.
 */
export function calculatePositionSize(
  accountEquity: number,
  riskPercent: number,
  stopDistance: number,
  valuePerUnit: number,
): PositionSizeResult {
  const inputs = [accountEquity, riskPercent, stopDistance, valuePerUnit]
  if (!inputs.every(Number.isFinite)) throw new Error('All risk inputs must be finite numbers')
  if (accountEquity <= 0 || riskPercent <= 0 || riskPercent > 100 || stopDistance <= 0 || valuePerUnit <= 0) {
    throw new Error('Equity, risk, stop distance and unit value must be positive; risk cannot exceed 100%')
  }
  const riskAmount = accountEquity * (riskPercent / 100)
  const lossPerUnit = stopDistance * valuePerUnit
  const positionSize = riskAmount / lossPerUnit
  if (!Number.isFinite(positionSize) || positionSize <= 0)
    throw new Error('Position size cannot be calculated from these inputs')
  return { riskAmount, lossPerUnit, positionSize }
}
