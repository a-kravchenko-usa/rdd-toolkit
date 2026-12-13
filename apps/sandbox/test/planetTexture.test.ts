import { describe, expect, it } from "vitest";
import { advance, still, turnPoint } from "../src/experiments/04-two-cities/planetTexture.js";

const limb = (lat: number): [number, number, number] => [Math.cos(lat), Math.sin(lat), 0];
const close = (a: readonly number[], b: readonly number[]): void => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 10));

describe("the planet's surface moves as the buildings on it do", () => {
  it("scrolling carries a point of the limb along it, by the scrolled arc over the radius", () => {
    close(turnPoint(advance(still, 0, 0.2), limb(0.5)), limb(0.3));
  });

  it("the planetary flip turns a point of the limb toward the viewer at the same height", () => {
    close(turnPoint(advance(still, 0.4, 0), limb(0.3)), [Math.cos(0.3) * Math.cos(0.4), Math.sin(0.3), Math.cos(0.3) * Math.sin(0.4)]);
  });

  it("a flip after a scroll turns about the vertical axis, from where the scroll left the planet", () => {
    close(turnPoint(advance(advance(still, 0, 0.2), 0.4, 0), limb(0.5)), [Math.cos(0.3) * Math.cos(0.4), Math.sin(0.3), Math.cos(0.3) * Math.sin(0.4)]);
  });
});
