import { expect, test } from "bun:test"
import { Circuit } from "tscircuit"
import { categorizeErrorOrWarning } from "../lib/categorize-error-or-warning"

test("routing check diagnostics are in the routing category", async () => {
  const circuit = new Circuit()
  circuit.add(
    <board width={20} height={10}>
      <resistor name="R1" resistance="1k" footprint="0402" pcbX={-5} />
      <resistor name="R2" resistance="1k" footprint="0402" pcbX={5} />
      <capacitor
        name="C1"
        capacitance="1uF"
        footprint="0402"
        pcbX={0}
        pcbY={0.38}
      />
      <trace
        from=".R1 > .pin2"
        to=".R2 > .pin1"
        pcbPath={[{ x: 0, y: -0.1 }]}
      />
    </board>,
  )
  await circuit.renderUntilSettled()

  // The trace passes just under C1's pads, closer than the minimum clearance
  const padTraceErrors = circuit
    .getCircuitJson()
    .filter((element) => element.type === "pcb_pad_trace_clearance_error")
  expect(padTraceErrors.length).toBeGreaterThan(0)
  expect(padTraceErrors.map(categorizeErrorOrWarning)).toEqual(
    padTraceErrors.map(() => "routing"),
  )

  // Types emitted by runAllRoutingChecks in @tscircuit/checks that no other
  // category lists
  const routingCheckTypes = [
    "pcb_pad_trace_clearance_error",
    "pcb_via_trace_clearance_error",
    "pcb_trace_too_long_error",
    "pcb_trace_warning",
    "pcb_trace_style_warning",
    "pcb_bus_length_skew_error",
    "pcb_bus_routing_constraint_error",
    "pcb_bus_routing_constraint_warning",
    "pcb_copper_pour_isolated_warning",
  ]
  expect(
    Object.fromEntries(
      routingCheckTypes.map((type) => [type, categorizeErrorOrWarning(type)]),
    ),
  ).toEqual(Object.fromEntries(routingCheckTypes.map((t) => [t, "routing"])))
})
