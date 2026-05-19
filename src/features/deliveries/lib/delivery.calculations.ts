/**
 * delivery.calculations.ts — Pure pricing functions for deliveries.
 * No DB access. Safe on both server and client.
 */

export type DeliveryPricingMode = "FLAT" | "ZONE" | "DISTANCE"

export type DeliveryPricingInput = {
  pricingMode: DeliveryPricingMode

  // FLAT mode
  flatFee?: number

  // DISTANCE mode
  distanceKm?: number
  baseFee?: number
  ratePerKm?: number

  // ZONE mode
  zoneFlatFee?: number

  // Surcharges (apply to all modes)
  fuelSurcharge?: number
  urgentFee?: number
  nightFee?: number
}

export type DeliveryPricingBreakdown = {
  baseCharge: number
  fuelSurcharge: number
  urgentFee: number
  nightFee: number
  totalCustomerCharge: number
}

/**
 * Compute the delivery charge broken down by component.
 */
export function computeDeliveryCharge(input: DeliveryPricingInput): DeliveryPricingBreakdown {
  let baseCharge = 0

  switch (input.pricingMode) {
    case "FLAT":
      baseCharge = input.flatFee ?? 0
      break

    case "DISTANCE": {
      const distanceFee = (input.distanceKm ?? 0) * (input.ratePerKm ?? 0)
      baseCharge = (input.baseFee ?? 0) + distanceFee
      break
    }

    case "ZONE":
      baseCharge = input.zoneFlatFee ?? 0
      break
  }

  const fuelSurcharge = input.fuelSurcharge ?? 0
  const urgentFee = input.urgentFee ?? 0
  const nightFee = input.nightFee ?? 0
  const totalCustomerCharge = baseCharge + fuelSurcharge + urgentFee + nightFee

  return {
    baseCharge: round2(baseCharge),
    fuelSurcharge: round2(fuelSurcharge),
    urgentFee: round2(urgentFee),
    nightFee: round2(nightFee),
    totalCustomerCharge: round2(totalCustomerCharge),
  }
}

/**
 * Compute the internal cost of a delivery (driver + fuel).
 * Purely based on distance × cost-per-km set in settings.
 */
export function computeInternalDeliveryCost(opts: {
  distanceKm: number
  costPerKm: number
}): number {
  return round2(opts.distanceKm * opts.costPerKm)
}

/**
 * Profit = customer charge − internal cost.
 * Negative = loss.
 */
export function computeDeliveryProfitLoss(customerCharge: number, internalCost: number): number {
  return round2(customerCharge - internalCost)
}

/**
 * Returns true if the given hour falls within the night window.
 * startHour > endHour means the window crosses midnight (e.g. 20:00–08:00).
 */
export function isNightHour(hour: number, startHour: number, endHour: number): boolean {
  if (startHour > endHour) {
    // crosses midnight, e.g. 20 → 8
    return hour >= startHour || hour < endHour
  }
  return hour >= startHour && hour < endHour
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
