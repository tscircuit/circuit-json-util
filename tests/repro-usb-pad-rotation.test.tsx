import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { rotateDEG, translate } from "transformation-matrix"
import { Circuit } from "tscircuit"
import { computeGapBetweenCopper, transformPCBElements } from "../index"

// D− and D+ on a TYPE-C-31-M-12 connector, rounded to the nominal dimensions.
async function rotatePads(ccwAnglesInDegrees: number[]) {
  const circuit = new Circuit()
  circuit.add(
    <board width={5} height={5} routingDisabled>
      <chip
        name="J1"
        footprint={
          <footprint>
            <smtpad
              shape="rect"
              portHints={["pin7"]}
              pcbX={-0.25}
              width={0.3}
              height={1.3}
            />
            <smtpad
              shape="rect"
              portHints={["pin8"]}
              pcbX={0.25}
              width={0.3}
              height={1.3}
            />
          </footprint>
        }
      />
    </board>,
  )
  await circuit.renderUntilSettled()
  const pads = circuit.getCircuitJson().filter((e) => e.type === "pcb_smtpad")
  for (const ccwRotationDegrees of ccwAnglesInDegrees) {
    transformPCBElements(pads, rotateDEG(ccwRotationDegrees))
  }
  return pads
}

test("USB pads after 90° (left) and 45° twice (right)", async () => {
  const singleRotationPads = await rotatePads([90])
  const repeatedRotationPads = await rotatePads([45, 45])
  transformPCBElements(repeatedRotationPads, translate(2.5, 0))
  const svg = convertCircuitJsonToPcbSvg([
    ...singleRotationPads,
    ...repeatedRotationPads,
  ])
  await expect(svg).toMatchSvgSnapshot(import.meta.path)
})

test("two 45° rotations preserve the gap between USB data pads", async () => {
  const [dmPad, dpPad] = await rotatePads([45, 45])
  expect(computeGapBetweenCopper(dmPad!, dpPad!)).toBeCloseTo(0.2)
})

test("the USB pad gap is measurable at 45°", async () => {
  const [dmPad, dpPad] = await rotatePads([45])
  expect(computeGapBetweenCopper(dmPad!, dpPad!)).toBeCloseTo(0.2)
})
