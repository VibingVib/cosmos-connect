"use client";
import { OrbitControls, Stars } from "@react-three/drei";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import * as THREE from "three";
import type { SpaceObject } from "@/lib/types";

export type Level = "earth" | "solar" | "galaxy" | "universe";
type Positions = RefObject<Map<string, THREE.Vector3>>;

// Display sizes and distances are compressed. The page says so next to the scene.
const radiusOf = (o: SpaceObject) => (o.slug === "sun" ? 3 : 0.2 + Math.pow((o.radiusKm ?? 500) / 6371, 0.45) * 0.42);
const orbitOf = (o: SpaceObject) => 3.2 + Math.pow(o.distanceAu ?? 1, 0.5) * 6;
const START: Record<string, number> = { mercury: 200, venus: 320, earth: 70, mars: 150, ceres: 20, jupiter: 235, saturn: 345, uranus: 120, neptune: 40, pluto: 165 };
const startAngle = (slug: string) => ((START[slug] ?? 0) * Math.PI) / 180;

/** Moves the HTML labels over their objects. Hides any behind the camera or the Sun, or on top of another label. */
function LabelSync({ labels, positions, level }: { labels: RefObject<HTMLDivElement | null>; positions: Positions; level: Level }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const taken: [x: number, y: number, half: number][] = [];
    for (const el of labels.current?.children ?? []) {
      const label = el as HTMLElement, p = positions.current.get(label.dataset.slug!);
      if (!p) { label.style.visibility = "hidden"; continue; }
      const lift = Number(label.dataset.lift);
      v.copy(p); v.y += lift; v.project(camera);
      let hide = v.z > 1;
      if (level === "solar" && label.dataset.slug !== "sun") {
        const toPlanet = p.clone().sub(camera.position), along = -camera.position.dot(toPlanet) / toPlanet.lengthSq();
        if (along > 0 && along < 1 && camera.position.clone().addScaledVector(toPlanet, along).length() < 3) hide = true;
      }
      const x = ((v.x + 1) / 2) * size.width, y = ((1 - v.y) / 2) * size.height, half = label.textContent!.length * 4.6;
      hide ||= taken.some(([tx, ty, th]) => Math.abs(tx - x) < th + half && Math.abs(ty - y) < 20);
      if (!hide) taken.push([x, y, half]);
      label.style.visibility = hide ? "hidden" : "visible";
      label.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
    }
  });
  return null;
}

function seeded(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

function Surface({ o }: { o: SpaceObject }) {
  const map = useLoader(THREE.TextureLoader, o.texture!);
  useMemo(() => { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }, [map]);
  return <meshStandardMaterial map={map} roughness={0.95} />;
}
const Plain = ({ o }: { o: SpaceObject }) => o.kind === "star" ? <meshBasicMaterial color={o.color} toneMapped={false} /> : <meshStandardMaterial color={o.color} roughness={0.95} />;

function Rings({ r }: { r: number }) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 1;
    const g = c.getContext("2d")!, rand = seeded(42);
    for (let x = 0; x < 256; x++) {
      const f = x / 256, gap = f > 0.63 && f < 0.69;
      const a = gap ? 0.04 : f < 0.22 ? 0.18 + rand() * 0.1 : 0.55 + rand() * 0.35;
      g.fillStyle = `rgba(${205 + rand() * 25},${185 + rand() * 25},${150 + rand() * 20},${a})`; g.fillRect(x, 0, 1, 1);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const geometry = useMemo(() => {
    const inner = r * 1.24, outer = r * 2.27, g = new THREE.RingGeometry(inner, outer, 128);
    const p = g.attributes.position!, uv = g.attributes.uv!;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - inner) / (outer - inner), 0.5);
    return g;
  }, [r]);
  useEffect(() => () => { texture.dispose(); geometry.dispose(); }, [texture, geometry]);
  return <mesh geometry={geometry} rotation-x={-Math.PI / 2}><meshBasicMaterial map={texture} transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>;
}

function Globe({ o, r, spin, onPick }: { o: SpaceObject; r: number; spin: number; onPick?: () => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (mesh.current) mesh.current.rotation.y += Math.min(dt, 0.1) * spin * (o.dayHours && o.dayHours < 0 ? -0.15 : 0.15); });
  return (
    <group rotation-z={-((o.tilt ?? 0) > 90 ? (o.tilt ?? 0) - 180 : o.tilt ?? 0) * (Math.PI / 180)}>
      <mesh ref={mesh} rotation-y={o.slug === "earth" ? -2.8 : 0} onClick={onPick && ((e) => { e.stopPropagation(); onPick(); })} onPointerOver={onPick && (() => { document.body.style.cursor = "pointer"; })} onPointerOut={onPick && (() => { document.body.style.cursor = ""; })}>
        <sphereGeometry args={[r, 64, 48]} />
        {o.texture ? <Suspense fallback={<Plain o={o} />}><Surface o={o} /></Suspense> : <Plain o={o} />}
      </mesh>
      {o.slug === "saturn" && <Rings r={r} />}
    </group>
  );
}

function Orbiting({ o, moon, speed, positions, selected, onSelect }: { o: SpaceObject; moon?: SpaceObject; speed: number; positions: Positions; selected: boolean; onSelect: (slug: string) => void }) {
  const group = useRef<THREE.Group>(null), moonRef = useRef<THREE.Group>(null);
  const angle = useRef(startAngle(o.slug)), moonAngle = useRef(1);
  const r = radiusOf(o), d = o.slug === "sun" ? 0 : orbitOf(o);
  const line = useMemo(() => new THREE.BufferGeometry().setFromPoints(Array.from({ length: 181 }, (_, i) => new THREE.Vector3(Math.cos((i / 90) * Math.PI) * d, 0, Math.sin((i / 90) * Math.PI) * d))), [d]);
  useEffect(() => () => line.dispose(), [line]);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1) * speed;
    if (o.orbitDays) angle.current += (step * 2 * Math.PI * 12) / o.orbitDays;
    group.current?.position.set(Math.cos(angle.current) * d, 0, -Math.sin(angle.current) * d);
    if (group.current) positions.current.set(o.slug, group.current.position);
    if (moonRef.current && group.current) {
      moonAngle.current += step * 0.5;
      moonRef.current.position.set(Math.cos(moonAngle.current) * r * 2.4, 0, -Math.sin(moonAngle.current) * r * 2.4);
      positions.current.set("moon", moonRef.current.position.clone().add(group.current.position));
    }
  });
  return (
    <>
      {d > 0 && <lineLoop geometry={line}><lineBasicMaterial color={selected ? "#39ff14" : "#6e6e6e"} transparent opacity={selected ? 1 : 0.85} /></lineLoop>}
      <group ref={group}>
        <Globe o={o} r={r} spin={speed ? 1 : 0} onPick={() => onSelect(o.slug)} />
        {moon && <group ref={moonRef}><Globe o={moon} r={r * 0.27} spin={0} onPick={() => onSelect("moon")} /></group>}
      </group>
    </>
  );
}

/** A soft halo so the Sun reads as a light source. */
function Glow() {
  const map = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d")!, f = g.createRadialGradient(128, 128, 40, 128, 128, 128);
    f.addColorStop(0, "rgba(255,196,84,0.75)"); f.addColorStop(0.35, "rgba(255,160,50,0.2)"); f.addColorStop(1, "rgba(255,140,30,0)");
    g.fillStyle = f; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return <sprite scale={[17, 17, 1]}><spriteMaterial map={map} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
}

const VIEW = new THREE.Vector3(0, 24, 44);
/** Flies to the chosen object, then keeps following it while leaving the controls free. */
function Rig({ target, radius, positions, home }: { target: string | null; radius: number; positions: Positions; home: THREE.Vector3 }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const flight = useRef({ t: 1, cam: new THREE.Vector3(), look: new THREE.Vector3(), offset: new THREE.Vector3(), aimed: false });
  const last = useRef<THREE.Vector3 | null>(null);
  const calm = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useEffect(() => {
    const f = flight.current;
    f.t = calm ? 0.999 : 0; f.cam.copy(camera.position); f.look.copy(controls.current?.target ?? new THREE.Vector3()); last.current = null;
    f.aimed = false;
  }, [target, radius, home, camera, calm]);
  useFrame((_, dt) => {
    const c = controls.current, f = flight.current;
    if (!c) return;
    const p = (target && positions.current.get(target)) || new THREE.Vector3();
    if (!f.aimed) {
      if (target && !positions.current.has(target)) return;
      // Approach from the sunlit side.
      const toSun = p.lengthSq() > 0.01 ? p.clone().negate().normalize() : new THREE.Vector3(0, 0, 1);
      if (target) f.offset.copy(toSun.applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.75)).multiplyScalar(radius * 4.6).add(new THREE.Vector3(0, radius * 1.1, 0));
      else f.offset.copy(home);
      f.aimed = true;
    }
    if (f.t < 1) {
      f.t = Math.min(1, f.t + Math.min(dt, 0.4) / 1.8);
      const e = 1 - Math.pow(1 - f.t, 3);
      c.target.lerpVectors(f.look, p, e); camera.position.lerpVectors(f.cam, p.clone().add(f.offset), e);
    } else if (target && last.current) { camera.position.add(p.clone().sub(last.current)); c.target.copy(p); }
    last.current = p.clone();
    c.update();
  });
  return <OrbitControls ref={controls} enablePan={false} minDistance={target ? radius * 1.6 : 5} maxDistance={130} enableDamping={false} />;
}

function Points({ positions, colors, size }: { positions: Float32Array; colors: Float32Array; size: number }) {
  return <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /><bufferAttribute attach="attributes-color" args={[colors, 3]} /></bufferGeometry><pointsMaterial size={size} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation /></points>;
}

const SUN_IN_GALAXY = new THREE.Vector3(9.4, 0.1, 9), CENTRE = new THREE.Vector3();
function Galaxy({ speed, spots }: { speed: number; spots: Positions }) {
  const group = useRef<THREE.Group>(null);
  const [positions, colors] = useMemo(() => {
    const n = 38000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), rand = seeded(7), color = new THREE.Color();
    const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;
    for (let i = 0; i < n; i++) {
      const kind = rand();
      let x, y, z, r;
      if (kind < 0.2) { r = Math.abs(gauss()) * 5; const a = rand() * 6.283; x = Math.cos(a) * r; z = Math.sin(a) * r; y = gauss() * 1.9 * Math.exp(-r / 4); color.set("#ffdcab"); }
      else if (kind < 0.28) { x = (rand() - 0.5) * 13; z = gauss() * 1.7; y = gauss() * 0.8; r = Math.abs(x); color.set("#ffcf96"); }
      else {
        r = 5 + Math.pow(rand(), 0.75) * 20; const arm = Math.floor(rand() * 4) * (Math.PI / 2);
        const a = arm + Math.log(r / 5) * 3.4 + gauss() * (0.32 + 2 / r);
        x = Math.cos(a) * r + gauss() * 1.1; z = Math.sin(a) * r + gauss() * 1.1; y = gauss() * 0.4; color.set(rand() < 0.2 ? "#ffd2c4" : rand() < 0.5 ? "#b9ccff" : "#eef3ff");
      }
      p.set([x, y, z], i * 3); const dim = 0.45 + rand() * 0.55; c.set([color.r * dim, color.g * dim, color.b * dim], i * 3);
    }
    return [p, c];
  }, []);
  useFrame((_, dt) => { if (group.current) { group.current.rotation.y += Math.min(dt, 0.1) * 0.025 * speed; spots.current.set("here", SUN_IN_GALAXY.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, group.current.rotation.y)); } });
  // The Sun sits a little over halfway out from the centre.
  return <group ref={group}><Points positions={positions} colors={colors} size={0.11} /><mesh position={SUN_IN_GALAXY}><sphereGeometry args={[0.2, 16, 16]} /><meshBasicMaterial color="#fdb813" /></mesh></group>;
}

function Universe({ speed, spots }: { speed: number; spots: Positions }) {
  const group = useRef<THREE.Group>(null);
  const [positions, colors] = useMemo(() => {
    const n = 34000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), rand = seeded(11), color = new THREE.Color();
    const nodes: THREE.Vector3[] = [];
    while (nodes.length < 130) { const v = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1); if (v.length() < 1) nodes.push(v.multiplyScalar(23)); }
    const links = nodes.flatMap((a) => [...nodes].sort((x, y) => x.distanceTo(a) - y.distanceTo(a)).slice(1, 4).map((b) => [a, b] as const));
    const g = () => (rand() + rand() + rand() - 1.5) / 1.5;
    for (let i = 0; i < n; i++) {
      const [a, b] = links[Math.floor(rand() * links.length)]!, knot = rand() < 0.35, t = knot ? 0 : rand(), w = knot ? 0.9 : 0.45;
      const v = a.clone().lerp(b, t).add(new THREE.Vector3(g() * w, g() * w, g() * w));
      p.set(v.toArray(), i * 3); color.set(knot ? "#ffe6c4" : rand() < 0.3 ? "#c9b8c4" : "#8fa0c8"); const dim = 0.4 + rand() * 0.6; c.set([color.r * dim, color.g * dim, color.b * dim], i * 3);
    }
    return [p, c];
  }, []);
  useFrame((_, dt) => { if (group.current) group.current.rotation.y += Math.min(dt, 0.1) * 0.02 * speed; spots.current.set("here", CENTRE); });
  return <group ref={group}><Points positions={positions} colors={colors} size={0.13} /></group>;
}

const HOME = { earth: new THREE.Vector3(0, 3, 9), solar: VIEW, galaxy: new THREE.Vector3(0, 26, 27), universe: new THREE.Vector3(0, 12, 52) };

export default function Scene({ level, objects, selected, speed, onSelect }: { level: Level; objects: SpaceObject[]; selected: SpaceObject | null; speed: number; onSelect: (slug: string) => void }) {
  const positions = useRef(new Map<string, THREE.Vector3>());
  const spots = useRef(new Map<string, THREE.Vector3>());
  const labels = useRef<HTMLDivElement>(null);
  const orbiters = useMemo(() => objects.filter((o) => ["sun", "ceres", "pluto"].includes(o.slug) || o.kind === "planet"), [objects]);
  const moon = objects.find((o) => o.slug === "moon"), earth = objects.find((o) => o.slug === "earth");
  // Small worlds that aren't in the main scene are shown alone.
  const inScene = !!selected && (orbiters.some((o) => o.slug === selected.slug) || selected.slug === "moon");
  const solo = level === "solar" && selected && !inScene && selected.radiusKm ? selected : null;
  const radius = selected?.slug === "moon" && earth ? radiusOf(earth) * 0.27 : selected ? radiusOf(selected) : 1;
  return (
    <>
    <Canvas flat camera={{ position: VIEW.toArray(), fov: 45, near: 0.02, far: 600 }} dpr={[1, 2]} fallback={<p className="p-8">Your browser can&apos;t show 3D graphics. You can still read about every object in the list.</p>}>
      <color attach="background" args={["#000000"]} />
      <Stars radius={220} depth={60} count={5000} factor={6} saturation={0} fade speed={0} />
      {level === "solar" && !solo && <>
        <ambientLight intensity={1} /><pointLight position={[0, 0, 0]} intensity={2.9} decay={0} /><Glow />
        {orbiters.map((o) => <Orbiting key={o.slug} o={o} moon={o.slug === "earth" ? moon : undefined} speed={speed} positions={positions} selected={selected?.slug === o.slug} onSelect={onSelect} />)}
        <Rig target={inScene ? selected!.slug : null} radius={radius} positions={positions} home={HOME.solar} />
      </>}
      {(solo || level === "earth") && <><ambientLight intensity={0.14} /><directionalLight position={[6, 2, 6]} intensity={3} /></>}
      {solo && <><Globe key={solo.slug} o={solo} r={1.6} spin={speed ? 1 : 0} /><Rig key="solo" target={null} radius={1} positions={positions} home={HOME.earth} /></>}
      {level === "earth" && earth && moon && <><Globe o={earth} r={2} spin={speed ? 0.6 : 0} onPick={() => onSelect("earth")} /><group position={[5.2, 0.8, -4]}><Globe o={moon} r={0.54} spin={0} onPick={() => onSelect("moon")} /></group><Rig key="earth" target={null} radius={1} positions={positions} home={HOME.earth} /></>}
      {level === "galaxy" && <><Galaxy speed={speed ? 1 : 0} spots={spots} /><Rig key="galaxy" target={null} radius={1} positions={positions} home={HOME.galaxy} /></>}
      {level === "universe" && <><Universe speed={speed ? 1 : 0} spots={spots} /><Rig key="universe" target={null} radius={1} positions={positions} home={HOME.universe} /></>}
      <LabelSync labels={labels} positions={level === "solar" ? positions : spots} level={level} />
    </Canvas>
    <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden">
      {level === "solar" && !solo && orbiters.filter((o) => o.slug !== selected?.slug).map((o) => <button key={o.slug} type="button" data-slug={o.slug} data-lift={radiusOf(o) + 0.25} onClick={() => onSelect(o.slug)} className="pointer-events-auto invisible absolute left-0 top-0 rounded-xs px-2 py-0.5 text-[0.95rem] font-bold [text-shadow:0_1px_4px_#000,0_0_2px_#000] hover:text-neon">{o.name}</button>)}
      {(level === "galaxy" || level === "universe") && <span data-slug="here" data-lift="0.6" className="invisible absolute left-0 top-0 whitespace-nowrap rounded-xs bg-neon px-3 py-1 text-sm font-bold text-black">{level === "galaxy" ? "The Sun is here" : "We look out from here"}</span>}
    </div>
    </>
  );
}
