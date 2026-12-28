import { expect, test } from "bun:test"
import {
  source_group,
  source_port,
  source_simple_resistor,
  source_trace,
} from "circuit-json"
import { applySelector } from "../lib/apply-selector"

const group = (name: string, parent?: string) =>
  source_group.parse({
    type: "source_group",
    name,
    source_group_id: name,
    parent_source_group_id: parent,
  })

const part = (name: string, owner: string) =>
  source_simple_resistor.parse({
    type: "source_component",
    ftype: "simple_resistor",
    resistance: 1000,
    name,
    source_component_id: name,
    source_group_id: owner,
  })

const port = (owner: string, groupId?: string) =>
  source_port.parse({
    type: "source_port",
    name: "left",
    source_port_id: "port_" + owner,
    source_component_id: owner,
    source_group_id: groupId,
  })

test("space follows nested group and component links, > stays direct", () => {
  const left = port("R1")
  const otherLeft = port("R2")
  const board = group("board")
  const filter = group("filter", "board")
  const sharedTrace = source_trace.parse({
    type: "source_trace",
    source_trace_id: "t",
    connected_source_port_ids: ["port_R1", "port_R2"],
    connected_source_net_ids: [],
  })
  const input = [
    otherLeft,
    left,
    sharedTrace,
    part("R1", "filter"),
    part("R2", "other"),
    group("other"),
    filter,
    board,
  ]

  expect(applySelector(input, ".board port.left")).toEqual([left])
  expect(applySelector(input, ".board source_group")).toEqual([filter])
  expect(applySelector(input, ".other port.left")).toEqual([otherLeft])
  expect(applySelector(input, ".filter > port.left")).toEqual([])
  expect(applySelector(input, ".R1 > port.left")).toEqual([left])
})

test("matching both an outer and inner group doesn't repeat the inner port", () => {
  const inner = group("filter", "board")
  const left = port("R1")
  const input = [inner, part("R1", "filter"), group("board"), left]
  expect(applySelector(input, "source_group port.left")).toEqual([left])
  expect(applySelector(input, "source_group source_group")).toEqual([inner])
})

test("a port reachable through both its group and part appears once in input order", () => {
  const indirect = port("R1")
  const shared = port("R2", "board")
  const input = [
    indirect,
    shared,
    part("R2", "board"),
    group("board"),
    part("R1", "board"),
  ]
  expect(applySelector(input, ".board port")).toEqual([indirect, shared])
  expect(applySelector(input, ".board > port")).toEqual([shared])
})

test("nested group links can form a cycle without matching the starting group", () => {
  const a = group("a", "b")
  const b = group("b", "a")
  expect(applySelector([a, b], ".a source_group")).toEqual([b])
})

test("a component and group sharing an ID have separate children", () => {
  const input = [group("R1"), part("R1", "other"), port("R1")]
  expect(applySelector(input, "source_group port")).toEqual([])
})
