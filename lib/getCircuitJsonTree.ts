import type {
  AnyCircuitElement,
  SourceComponentBase,
  SourceGroup,
} from "circuit-json"

/**
 * A tree of circuit elements. This is often used for layout because you want
 * to consider only the top-level elements of a group for layout (child groups
 * move together)
 */
export interface CircuitJsonTreeNode {
  nodeType: "group" | "component"
  sourceGroup?: SourceGroup
  sourceComponent?: SourceComponentBase
  childNodes: Array<CircuitJsonTreeNode>
  otherChildElements: Array<AnyCircuitElement>
}

export const getCircuitJsonTree = (
  circuitJson: AnyCircuitElement[],
  opts?: {
    source_group_id?: string
  },
): CircuitJsonTreeNode => {
  type ChildGroupId = string
  type ParentGroupId = string
  type GroupId = string
  const groupChildMap: Map<ParentGroupId, ChildGroupId[]> = new Map()

  // Records can precede their owners. Index them in file order before
  // assembling the tree so each component doesn't rescan the whole board.
  const groups = new Map<GroupId, SourceGroup>()
  const componentsByGroup = new Map<GroupId, SourceComponentBase[]>()
  const pcbByComponent = new Map<string, AnyCircuitElement[]>()
  for (const elm of circuitJson) {
    if (elm.type === "source_group") {
      if (!groups.has(elm.source_group_id)) groups.set(elm.source_group_id, elm)
    } else if (elm.type === "source_component" && elm.source_group_id) {
      const components = componentsByGroup.get(elm.source_group_id) ?? []
      components.push(elm)
      componentsByGroup.set(elm.source_group_id, components)
    } else if (elm.type === "pcb_component") {
      const records = pcbByComponent.get(elm.source_component_id) ?? []
      records.push(elm)
      pcbByComponent.set(elm.source_component_id, records)
    }
  }

  // Find orphaned groups (groups whose parent is not in the circuit JSON)
  const orphanedGroups: string[] = []

  for (const elm of circuitJson) {
    if (elm.type === "source_group" && elm.parent_source_group_id) {
      const parentId = elm.parent_source_group_id
      const childId = elm.source_group_id

      // If parent doesn't exist in circuit JSON, this is an orphaned group
      if (!groups.has(parentId)) {
        orphanedGroups.push(childId)
        // Treat orphaned groups as root-level groups
        if (!groupChildMap.has(childId)) {
          groupChildMap.set(childId, [])
        }
      } else {
        // Normal parent-child relationship
        const children = groupChildMap.get(parentId) ?? []
        children.push(childId)
        groupChildMap.set(parentId, children)
        if (!groupChildMap.has(childId)) {
          groupChildMap.set(childId, [])
        }
      }
    }
  }

  // Ensure that every source_group, including root-level groups that have no parent,
  // is present in the groupChildMap. This guarantees that even standalone boards
  // (with no nested groups) are processed and appear at the top of the tree.
  for (const id of groups.keys()) {
    if (!groupChildMap.has(id)) groupChildMap.set(id, [])
  }

  const groupNodes = new Map<GroupId, CircuitJsonTreeNode>()

  const getNextGroupId = () => {
    for (const [parentId, children] of groupChildMap) {
      if (groupNodes.has(parentId)) continue
      if (children.every((childId) => groupNodes.has(childId))) {
        return parentId
      }
    }
    return null
  }

  // Compute any node we have the dependencies for until we've computed all of
  // them
  let lastGroupId: GroupId | null = null
  while (true) {
    const nextGroupId = getNextGroupId()
    if (!nextGroupId) break

    // Create the tree node for this group
    const node: CircuitJsonTreeNode = {
      nodeType: "group",
      sourceGroup: groups.get(nextGroupId),
      otherChildElements: [],
      childNodes: [
        ...(groupChildMap
          .get(nextGroupId)
          ?.map((childId) => groupNodes.get(childId)!) ?? []),
        ...(componentsByGroup.get(nextGroupId) ?? []).map(
          (sourceComponent): CircuitJsonTreeNode => ({
            nodeType: "component",
            sourceComponent,
            childNodes: [],
            otherChildElements: [
              ...(pcbByComponent.get(sourceComponent.source_component_id) ??
                []),
            ],
          }),
        ),
      ],
    }

    groupNodes.set(nextGroupId, node)
    lastGroupId = nextGroupId
  }

  if (!lastGroupId) {
    console.warn("No groups were processed, returning tree without sourceGroup")
    return {
      nodeType: "group",
      childNodes: [], // TODO populate
      otherChildElements: circuitJson,
    }
  }

  // Determine which group to return as root
  let rootGroupId: string | null = null
  if (opts && opts.source_group_id !== undefined) {
    // Use explicitly specified group
    rootGroupId = opts.source_group_id
  } else if (orphanedGroups.length > 0) {
    // Use the first orphaned group as root (most likely scenario when filtering circuit JSON)
    rootGroupId = orphanedGroups[0]!
  } else {
    // Fall back to the last processed group (typically the top-level parent)
    rootGroupId = lastGroupId as string | null
  }

  if (!rootGroupId) {
    console.warn(
      "No valid root group found, returning tree without sourceGroup",
    )
    return {
      nodeType: "group",
      childNodes: [],
      otherChildElements: circuitJson,
    }
  }

  return groupNodes.get(rootGroupId)!
}
