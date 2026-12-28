import * as parsel from "parsel-js"
import { convertAbbrToType } from "./convert-abbreviation-to-soup-element-type"
import type { AnyCircuitElement, SourceGroup } from "circuit-json"

const filterByType = (
  elements: AnyCircuitElement[],
  type: string,
): AnyCircuitElement[] => {
  type = convertAbbrToType(type)
  return elements.filter(
    (elm) => ("ftype" in elm && elm.ftype === type) || elm.type === type,
  )
}

/**
 * Filter elements to match the selector, e.g. to access the left port of a
 * resistor you can do ".R1 > port.left"
 */
export const applySelector = (
  elements: AnyCircuitElement[],
  selectorRaw: string,
): AnyCircuitElement[] => {
  const selectorAST = parsel.parse(selectorRaw)
  return applySelectorAST(elements, selectorAST!)
}

const doesElmMatchClassName = (elm: AnyCircuitElement, className: string) =>
  ("name" in elm && elm.name === className) ||
  ("port_hints" in elm && elm.port_hints?.includes(className))

// Group membership and component ownership determine the search scope.
// A trace between two groups doesn't make their ports descendants of both.
const getGroupDescendants = (
  elements: AnyCircuitElement[],
  roots: SourceGroup[],
): Set<AnyCircuitElement> => {
  const byGroup = new Map<string, AnyCircuitElement[]>()
  const byComponent = new Map<string, AnyCircuitElement[]>()
  const add = (
    index: Map<string, AnyCircuitElement[]>,
    id: string | undefined,
    elm: AnyCircuitElement,
  ) => {
    if (!id) return
    const members = index.get(id) ?? []
    members.push(elm)
    index.set(id, members)
  }

  for (const elm of elements) {
    if (elm.type === "source_group") {
      add(byGroup, elm.parent_source_group_id, elm)
    } else if ("source_group_id" in elm) {
      add(byGroup, elm.source_group_id, elm)
    }
    if (elm.type !== "source_component" && "source_component_id" in elm) {
      add(byComponent, elm.source_component_id, elm)
    }
  }

  const matches = new Set<AnyCircuitElement>()
  for (const root of roots) {
    const queue = [root]
    for (const group of queue) {
      for (const child of byGroup.get(group.source_group_id) ?? []) {
        if (child === root || matches.has(child)) continue
        matches.add(child)
        if (child.type === "source_group") queue.push(child)
        if (child.type === "source_component") {
          for (const member of byComponent.get(child.source_component_id) ??
            []) {
            matches.add(member)
          }
        }
      }
    }
  }
  return matches
}

export const applySelectorAST = (
  elements: AnyCircuitElement[],
  selectorAST: parsel.AST,
): AnyCircuitElement[] => {
  switch (selectorAST.type) {
    case "complex": {
      switch (selectorAST.combinator) {
        case " ":
        case ">": {
          const { left, right } = selectorAST
          if (left.type === "class" || left.type === "type") {
            // TODO should also check if content matches any element tags
            let matchElms: AnyCircuitElement[]
            if (left.type === "class") {
              matchElms = elements.filter((elm) =>
                doesElmMatchClassName(elm, left.name),
              )
            } else if (left.type === "type") {
              matchElms = filterByType(elements, left.name)
            } else {
              matchElms = []
            }

            const groups =
              selectorAST.combinator === " "
                ? matchElms.filter((elm) => elm.type === "source_group")
                : []
            if (groups.length) {
              matchElms = matchElms.filter((elm) => elm.type !== "source_group")
            }
            const childrenOfMatchingElms = matchElms.flatMap((matchElm) =>
              elements.filter(
                (elm: any) =>
                  elm[`${matchElm.type}_id`] ===
                    (matchElm as any)[`${matchElm.type}_id`] &&
                  elm !== matchElm,
              ),
            )
            if (groups.length) {
              const matches = getGroupDescendants(elements, groups)
              for (const child of childrenOfMatchingElms) matches.add(child)
              return applySelectorAST(
                elements.filter((elm) => matches.has(elm)),
                right,
              )
            }
            return applySelectorAST(childrenOfMatchingElms, right)
          } else {
            throw new Error(`unsupported selector type "${left.type}" `)
          }
        }
        default: {
          throw new Error(
            `Couldn't apply selector AST for complex combinator "${selectorAST.combinator}"`,
          )
        }
      }
      return []
    }
    case "compound": {
      const conditionsToMatch = selectorAST.list.map((part) => {
        switch (part.type) {
          case "class": {
            return (elm: any) => doesElmMatchClassName(elm, part.name)
          }
          case "type": {
            const name = convertAbbrToType(part.name)
            return (elm: any) => elm.type === name
          }
        }
      })

      return elements.filter((elm) =>
        conditionsToMatch.every((condFn) => condFn?.(elm)),
      )
    }
    case "type": {
      return filterByType(elements, selectorAST.name) as AnyCircuitElement[]
    }
    case "class": {
      return elements.filter((elm) =>
        doesElmMatchClassName(elm, selectorAST.name),
      )
    }
    default: {
      throw new Error(
        `Couldn't apply selector AST for type: "${
          selectorAST.type
        }" ${JSON.stringify(selectorAST, null, " ")}`,
      )
    }
  }
}
