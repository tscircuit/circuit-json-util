const CIRCUIT_JSON_ID_PATTERN =
  /\b(?:pcb|source|schematic|subcircuit)_[a-z0-9_]+\b/i

export const containsCircuitJsonId = (message: string): boolean =>
  CIRCUIT_JSON_ID_PATTERN.test(message)

/** Keep generated record identifiers out of diagnostics, including IDs copied into name fields. */
export function getReadableCircuitName({
  name,
  id,
  fallback,
}: { name: string | null | undefined; id: string; fallback: string }): string {
  if (
    !name?.trim() ||
    name === id ||
    (id.length > 0 && name.includes(id)) ||
    containsCircuitJsonId(name)
  )
    return fallback
  return name
}
