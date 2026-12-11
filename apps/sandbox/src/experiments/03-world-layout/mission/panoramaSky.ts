import type { Body, SkyState } from "../../../world.js";

// The sun and moon for the panoramic window. The world's own time-of-day model (`skyAt`) answers every question about the LIGHT (daylight,
// twilight, stars, glowing windows) and those answers are used unchanged; only WHERE the sun and moon are is remapped, because the world
// draws them around a planet's limb and this window is a wide, shallow strip. Here each rides a low arc across the strip: it rises at the
// left edge, peaks at the middle and sets at the right edge, and for the other twelve hours it is below the horizon line (hidden by the
// distant ground drawn over it), the moon half a day behind the sun, as in the world.

export function panoramaSky(sky: SkyState, width: number, height: number, horizonY: number): SkyState {
  const amplitude = Math.max(10, horizonY - height * 0.1);
  const bodyAt = (hour: number): Body => {
    const theta = (Math.PI * (hour - 6)) / 12;
    const h = Math.sin(theta);
    return { x: width * (0.5 - 0.42 * Math.cos(theta)), y: horizonY - h * amplitude, h };
  };
  const sun = bodyAt(sky.hour);
  const moon = bodyAt(sky.hour + 12);
  const mix = (a: number, b: number): number => a + (b - a) * sky.daylight;
  return { ...sky, sun, moon, focus: { x: mix(moon.x, sun.x), y: mix(moon.y, sun.y) } };
}
