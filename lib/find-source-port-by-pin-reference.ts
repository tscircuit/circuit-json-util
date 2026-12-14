import type { SourcePort } from "circuit-json"

export type SourcePortId = SourcePort["source_port_id"]

/** Resolve one explicit pin name, alias or physical number within a component.
 * Ambiguous aliases remain unresolved; record IDs are not pin references.
 */
export function findSourcePortByPinReference(
  sourcePorts: SourcePort[],
  pinReference: string,
): SourcePort | undefined {
  const matches = sourcePorts.filter(
    (port) =>
      port.name === pinReference ||
      port.port_hints?.includes(pinReference) ||
      (port.pin_number !== undefined &&
        (String(port.pin_number) === pinReference ||
          `pin${port.pin_number}` === pinReference)),
  )
  return matches.length === 1 ? matches[0] : undefined
}
