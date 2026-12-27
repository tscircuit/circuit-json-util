import type {
  AnyCircuitElement,
  SourceNet,
  SourcePort,
  SourceTrace,
} from "circuit-json"

type Component = Extract<AnyCircuitElement, { type: "source_component" }>
type Endpoint = { key: string; port?: SourcePort }
type TraceAttributes = Omit<
  SourceTrace,
  "connected_source_port_ids" | "connected_source_net_ids"
>

export interface SourceTraceGraph {
  options: { type: "undirected"; multi: true; allowSelfLoops: true }
  attributes: { skippedTraceIds: string[] }
  nodes: Array<{
    key: string
    attributes: { element: Component | SourceNet | SourcePort | SourceTrace }
  }>
  edges: Array<{
    key: string
    source: string
    target: string
    undirected: true
    attributes: {
      trace: TraceAttributes
      sourcePort?: SourcePort
      targetPort?: SourcePort
      weight: number
    }
  }>
}

/**
 * Project source traces onto components and nets for graph traversal.
 * This is a component adjacency graph. Passing through a component does
 * not imply an electrical connection between its pins.
 */
export function getSourceTraceGraph(
  circuitJson: readonly AnyCircuitElement[],
): SourceTraceGraph {
  const graph: SourceTraceGraph = {
    options: { type: "undirected", multi: true, allowSelfLoops: true },
    attributes: { skippedTraceIds: [] },
    nodes: [],
    edges: [],
  }
  const nodes = new Set<string>()
  const ports = new Map<string, SourcePort>()
  const traces = new Map<string, SourceTrace>()

  for (const element of circuitJson) {
    let key: string
    switch (element.type) {
      case "source_component":
        key = `component:${element.source_component_id}`
        break
      case "source_net":
        key = `net:${element.source_net_id}`
        break
      case "source_port": {
        const id = element.source_port_id
        if (ports.has(id)) throw new Error(`Duplicate source port ${id}`)
        ports.set(id, element)
        if (element.source_component_id != null) continue
        key = `port:${id}`
        break
      }
      case "source_trace": {
        const id = element.source_trace_id
        if (traces.has(id)) throw new Error(`Duplicate source trace ${id}`)
        traces.set(id, element)
        continue
      }
      default:
        continue
    }
    if (nodes.has(key)) throw new Error(`Duplicate graph node ${key}`)
    nodes.add(key)
    graph.nodes.push({ key, attributes: { element } })
  }

  for (const [id, element] of traces) {
    const { connected_source_port_ids, connected_source_net_ids, ...trace } =
      element
    const ends: Endpoint[] = []
    // Deduplicate by pin, never by owning component. Two pins on the
    // same component still form two distinct trace endpoints.
    for (const pin of new Set(connected_source_port_ids)) {
      const port = ports.get(pin)
      const key =
        port?.source_component_id == null
          ? `port:${pin}`
          : `component:${port.source_component_id}`
      ends.push({ key, port })
    }
    for (const net of new Set(connected_source_net_ids)) {
      ends.push({ key: `net:${net}` })
    }

    const [first, second] = ends
    if (!first || !second || ends.some((end) => !nodes.has(end.key))) {
      graph.attributes.skippedTraceIds.push(id)
      continue
    }

    const connect = (key: string, a: Endpoint, b: Endpoint, weight: number) => {
      graph.edges.push({
        key,
        source: a.key,
        target: b.key,
        undirected: true,
        attributes: {
          trace,
          ...(a.port && { sourcePort: a.port }),
          ...(b.port && { targetPort: b.port }),
          weight,
        },
      })
    }
    if (ends.length === 2) {
      connect(`trace:${id}`, first, second, 1)
    } else {
      // A star needs one edge per endpoint. Two half-edges traverse
      // one trace, whatever its fanout.
      const junction = { key: `trace:${id}` }
      graph.nodes.push({ ...junction, attributes: { element } })
      ends.forEach((end, i) => connect(`leg:${i}:${id}`, end, junction, 0.5))
    }
  }
  return graph
}
