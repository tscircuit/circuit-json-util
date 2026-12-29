import { expect, test } from "bun:test"
import { vecToDirection } from "../lib/direction-to-vec"

test("picks the dominant axis for vectors with negative components", () => {
  expect(vecToDirection({ x: -5, y: 1 })).toBe("left")
  expect(vecToDirection({ x: 1, y: -5 })).toBe("down")
  expect(vecToDirection({ x: -1, y: -5 })).toBe("down")
  expect(vecToDirection({ x: -5, y: -1 })).toBe("left")
})

test("picks the dominant axis for vectors with positive components", () => {
  expect(vecToDirection({ x: 5, y: 1 })).toBe("right")
  expect(vecToDirection({ x: 1, y: 5 })).toBe("up")
})

test("handles pure axial vectors", () => {
  expect(vecToDirection({ x: 5, y: 0 })).toBe("right")
  expect(vecToDirection({ x: -5, y: 0 })).toBe("left")
  expect(vecToDirection({ x: 0, y: 5 })).toBe("up")
  expect(vecToDirection({ x: 0, y: -5 })).toBe("down")
})

test("throws on equal-magnitude ties and zero vectors", () => {
  expect(() => vecToDirection({ x: 5, y: 5 })).toThrow()
  expect(() => vecToDirection({ x: -5, y: 5 })).toThrow()
  expect(() => vecToDirection({ x: 5, y: -5 })).toThrow()
  expect(() => vecToDirection({ x: -5, y: -5 })).toThrow()
  expect(() => vecToDirection({ x: 0, y: 0 })).toThrow()
})
