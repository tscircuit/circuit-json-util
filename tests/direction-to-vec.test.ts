import { expect, test } from "bun:test"
import { vecToDirection } from "../lib/direction-to-vec"

test("vecToDirection returns the nearest cardinal direction for negative-dominant vectors", () => {
  expect(vecToDirection({ x: -5, y: 1 })).toBe("left")
  expect(vecToDirection({ x: 1, y: -5 })).toBe("down")
  expect(vecToDirection({ x: -1, y: -5 })).toBe("down")
  expect(vecToDirection({ x: -5, y: -1 })).toBe("left")
})

test("vecToDirection returns the nearest cardinal direction for positive-dominant vectors", () => {
  expect(vecToDirection({ x: 5, y: 1 })).toBe("right")
  expect(vecToDirection({ x: 1, y: 5 })).toBe("up")
  expect(vecToDirection({ x: 5, y: -1 })).toBe("right")
  expect(vecToDirection({ x: -1, y: 5 })).toBe("up")
})

test("vecToDirection handles exact cardinal vectors", () => {
  expect(vecToDirection({ x: 1, y: 0 })).toBe("right")
  expect(vecToDirection({ x: -1, y: 0 })).toBe("left")
  expect(vecToDirection({ x: 0, y: 1 })).toBe("up")
  expect(vecToDirection({ x: 0, y: -1 })).toBe("down")
})

test("vecToDirection throws for ties and the zero vector", () => {
  expect(() => vecToDirection({ x: 1, y: 1 })).toThrow()
  expect(() => vecToDirection({ x: -1, y: -1 })).toThrow()
  expect(() => vecToDirection({ x: 1, y: -1 })).toThrow()
  expect(() => vecToDirection({ x: 0, y: 0 })).toThrow()
})
