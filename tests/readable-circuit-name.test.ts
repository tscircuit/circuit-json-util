import { expect, test } from "bun:test"
import { getReadableCircuitName } from "../index"

test("diagnostics retain circuit names and use honest fallbacks for absent or generated names", () => {
  expect(
    getReadableCircuitName({
      name: "U1",
      id: "source_component_0",
      fallback: "unnamed chip",
    }),
  ).toBe("U1")
  for (const name of [
    undefined,
    "",
    " ",
    "source_component_0",
    "source_port_hidden",
    "opaque-id",
  ]) {
    expect(
      getReadableCircuitName({
        name,
        id: "opaque-id",
        fallback: "unnamed chip",
      }),
    ).toBe("unnamed chip")
  }
})
