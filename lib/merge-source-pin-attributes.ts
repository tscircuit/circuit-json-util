import type { SourcePinAttributes } from "circuit-json"

/** Preserve project selections while retaining mandatory inherited chip facts.
 * Projects can tighten bounds or add controlled supplies, never weaken them.
 * Neither input is mutated. Capacitances are normalized farads.
 */
export function mergeSourcePinAttributes({
  declared,
  inherited,
}: {
  declared: SourcePinAttributes
  inherited: SourcePinAttributes
}): SourcePinAttributes {
  const merged = { ...inherited, ...declared }
  if (inherited.is_software_control) merged.is_software_control = true
  if (inherited.requires_decoupling_capacitor)
    merged.requires_decoupling_capacitor = true
  if (
    inherited.controlled_power_pins !== undefined ||
    declared.controlled_power_pins !== undefined
  )
    merged.controlled_power_pins = [
      ...new Set([
        ...(inherited.controlled_power_pins ?? []),
        ...(declared.controlled_power_pins ?? []),
      ]),
    ]
  const minimums = [
    declared.min_decoupling_capacitance,
    inherited.min_decoupling_capacitance,
  ].filter((capacitance): capacitance is number => capacitance !== undefined)
  const maximums = [
    declared.max_decoupling_capacitance,
    inherited.max_decoupling_capacitance,
  ].filter((capacitance): capacitance is number => capacitance !== undefined)
  if (minimums.length) merged.min_decoupling_capacitance = Math.max(...minimums)
  if (maximums.length) merged.max_decoupling_capacitance = Math.min(...maximums)
  if (inherited.decoupling_ground_pin !== undefined)
    merged.decoupling_ground_pin = inherited.decoupling_ground_pin
  return merged
}
