import { twoline2satrec } from "satellite.js";
import { expect, it } from "vitest";
import { locate } from "../src/services/spaceData.js";

// Orbit data from CelesTrak and an independent reading from wheretheiss.at, both taken on 7 December 2026.
it("places the space station where an independent tracker saw it", () => {
  const orbit = twoline2satrec("1 25544U 98067A   26341.00392604  .00009266  00000+0  17149-3 0  9997", "2 25544  51.6301 164.8181 0007336 102.8608 257.3201 15.49760093598546");
  const p = locate(orbit, new Date(1796665062_000));
  expect(p.lat).toBeCloseTo(43.45, 1);
  expect(p.lon).toBeCloseTo(-47.96, 1);
  expect(Math.abs(p.altitudeKm - 416.68)).toBeLessThan(1);
  expect(Math.abs(p.speedKmh - 27609.9)).toBeLessThan(5);
});
