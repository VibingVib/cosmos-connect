export const G = 6.6743e-11, C = 299_792_458, SUN_KG = 1.98847e30;
export const AU_KM = 149_597_870.7, LY_KM = 9.4607304725808e12, PC_KM = 3.0856775814913673e13;

export const LAUNCH_WORLDS = {
  earth: { name: "Earth", mu: 3.986004e14, radius: 6.371e6, color: "#3A76B8" },
  moon: { name: "Moon", mu: 4.9048695e12, radius: 1.7374e6, color: "#BDBDBD" },
  mars: { name: "Mars", mu: 4.282837e13, radius: 3.3895e6, color: "#B9562C" },
};
export type LaunchWorld = keyof typeof LAUNCH_WORLDS;

/** Predicts the result of a sideways launch from the orbit's energy and angular momentum. Air is ignored. */
export function launch(world: LaunchWorld, altitudeKm: number, speedKms: number) {
  const { mu, radius } = LAUNCH_WORLDS[world], r = radius + altitudeKm * 1000, v = speedKms * 1000;
  const circular = Math.sqrt(mu / r), escape = Math.SQRT2 * circular, energy = (v * v) / 2 - mu / r, h = r * v;
  const e = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (mu * mu)));
  if (v >= escape) return { kind: "escape" as const, circular, escape, e, r, a: Infinity, low: r, high: Infinity, period: Infinity };
  const a = -mu / (2 * energy), low = a * (1 - e), high = a * (1 + e);
  return { kind: low <= radius ? ("crash" as const) : e < 0.01 ? ("circle" as const) : ("ellipse" as const), circular, escape, e, r, a, low, high, period: 2 * Math.PI * Math.sqrt(a ** 3 / mu) };
}

/**
 * Path of light past a black hole that isn't spinning, with distances in Schwarzschild radii.
 * Solves u'' = -u + 1.5u² with u = 1/r, using fourth-order Runge-Kutta steps.
 */
export function lightPath(b: number, far = 14): { points: [number, number][]; captured: boolean } {
  const sign = Math.sign(b) || 1, B = Math.abs(b), f = (u: number) => -u + 1.5 * u * u, d = 0.004;
  const start = Math.hypot(far, B);
  let u = 1 / start, w = Math.sqrt(Math.max(0, 1 / (B * B) - u * u + u ** 3)), phi = Math.PI - Math.asin(B / start);
  const points: [number, number][] = [[Math.cos(phi) / u, (sign * Math.sin(phi)) / u]];
  for (let i = 0; i < 6000; i++) {
    const k1u = w, k1w = f(u), k2u = w + (d / 2) * k1w, k2w = f(u + (d / 2) * k1u), k3u = w + (d / 2) * k2w, k3w = f(u + (d / 2) * k2u), k4u = w + d * k3w, k4w = f(u + d * k3u);
    u += (d / 6) * (k1u + 2 * k2u + 2 * k3u + k4u); w += (d / 6) * (k1w + 2 * k2w + 2 * k3w + k4w); phi -= d;
    if (u >= 1) return { points, captured: true };
    if (u <= 1 / (far * 1.6)) return { points, captured: false };
    if (i % 4 === 0) points.push([Math.cos(phi) / u, (sign * Math.sin(phi)) / u]);
  }
  return { points, captured: false };
}
/** Light closer than this, in Schwarzschild radii, is captured. */
export const CRITICAL = (3 * Math.sqrt(3)) / 2;

/** Share of a disk of radius r covered by a disk of radius R whose centre is d away. */
export function covered(r: number, R: number, d: number) {
  if (d >= r + R) return 0;
  if (d <= Math.abs(R - r)) return R >= r ? 1 : (R / r) ** 2;
  const a = r * r * Math.acos((d * d + r * r - R * R) / (2 * d * r)), b = R * R * Math.acos((d * d + R * R - r * r) / (2 * d * R));
  return (a + b - 0.5 * Math.sqrt((-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R))) / (Math.PI * r * r);
}
