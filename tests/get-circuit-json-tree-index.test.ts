import { expect, test } from "bun:test"
import {
  type AnyCircuitElement,
  pcb_component,
  source_group,
  source_simple_resistor,
} from "circuit-json"
import { getCircuitJsonTree } from "../lib/getCircuitJsonTree"

const board = source_group.parse({
  type: "source_group",
  source_group_id: "board",
})

const resistor = (name: string, group = "board") =>
  source_simple_resistor.parse({
    type: "source_component",
    ftype: "simple_resistor",
    name,
    source_component_id: name,
    source_group_id: group,
    resistance: 1000,
  })

const footprint = (id: string, component: string) =>
  pcb_component.parse({
    type: "pcb_component",
    pcb_component_id: id,
    source_component_id: component,
    center: { x: 0, y: 0 },
    layer: "top",
    rotation: 0,
    width: 2,
    height: 1,
  })

test("keeps group, component and footprint order when records are interleaved", () => {
  const group = source_group.parse({
    type: "source_group",
    source_group_id: "filter",
    parent_source_group_id: "board",
  })
  const r1 = resistor("R1", "filter")
  const r2 = resistor("R2")
  const r3 = resistor("R3")
  const a = footprint("a", "R1")
  const b = footprint("b", "R1")
  const c = footprint("c", "R3")
  const rows = [a, r3, r1, c, group, r2, b, board, footprint("unused", "R4")]

  const tree = getCircuitJsonTree(rows)
  expect(tree.sourceGroup).toBe(board)
  expect(tree.childNodes).toHaveLength(3)
  const [nested, first, second] = tree.childNodes
  expect(nested?.sourceGroup).toBe(group)
  expect(nested?.childNodes).toHaveLength(1)
  expect(nested?.childNodes[0]?.sourceComponent).toBe(r1)
  expect(nested?.childNodes[0]?.otherChildElements).toEqual([a, b])
  expect(first?.sourceComponent).toBe(r3)
  expect(first?.otherChildElements[0]).toBe(c)
  expect(second?.sourceComponent).toBe(r2)
  expect(second?.otherChildElements).toEqual([])
  expect(nested).toEqual(
    getCircuitJsonTree(rows, { source_group_id: "filter" }),
  )
})

test("building a flat board does not rescan all records for each component", () => {
  const countReads = (size: number) => {
    const rows: AnyCircuitElement[] = [board]
    for (let i = 0; i < size; i++) {
      rows.push(resistor(`R${i}`), footprint(`pcb_${i}`, `R${i}`))
    }
    let reads = 0
    const input = new Proxy(rows, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) reads++
        return Reflect.get(target, key, receiver)
      },
    })
    const tree = getCircuitJsonTree(input)
    expect(tree.childNodes).toHaveLength(size)
    expect(tree.childNodes.at(-1)?.otherChildElements[0]).toBe(rows.at(-1))
    return reads
  }

  // Four times as many parts should cost about four times as many reads.
  const small = countReads(16)
  expect(small).toBeGreaterThan(0)
  expect(countReads(64)).toBeLessThan(8 * small)
})
