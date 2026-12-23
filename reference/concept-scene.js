import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const SHOT = new URLSearchParams(location.search).get('shot') || 'overview';
const W = innerWidth, H = innerHeight;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const ridge = (x, y) => { let s = 0, a = .5, f = 1; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(noise(x * f, y * f) * 2 - 1)); a *= .5; f *= 2.1; } return s; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xb77f9c, 135, 470);

// sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p; void main(){ float h=p.y; vec3 a=vec3(.95,.42,.24), b=vec3(.62,.24,.36), c=vec3(.10,.12,.34);
   vec3 col=mix(a,b,smoothstep(-.03,.13,h)); col=mix(col,c,smoothstep(.06,.4,h));
   float s=max(dot(p,normalize(vec3(-.62,.17,-.76))),0.); col+=vec3(1.,.65,.3)*pow(s,14.)*.55+vec3(1.,.85,.6)*pow(s,500.)*3.; gl_FragColor=vec4(col,1.);}` }));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xffd9cf, 0x4b4a78, 1.55));
const sun = new THREE.DirectionalLight(0xffc48a, 4.2); sun.position.set(-70, 62, 58); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -60, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .08; scene.add(sun);
const rim = new THREE.DirectionalLight(0xff7aa0, 1.1); rim.position.set(60, 25, -60); scene.add(rim);

// trail
const P = [[-43, 2.6, 33], [-34, 3.2, 35], [-22, 4.6, 34], [-10, 6.2, 31.5], [2, 7.6, 31], [10, 8, 30], [26, 8.4, 28], [34, 10, 24], [35, 12.6, 17], [27, 15, 14], [15, 17, 14.5], [2, 19, 13.5], [-10, 21, 12], [-20, 23.2, 8], [-22, 25.6, 1], [-14, 28, -2], [-3, 30.8, -1.5], [8, 34, -3.5], [11, 38, -9], [6, 42, -13], [0, 45.5, -15]].map(p => new THREE.Vector3(...p));
const curve = new THREE.CatmullRomCurve3(P, false, 'catmullrom', .4);
const N = 700, S = curve.getSpacedPoints(N);
const GX = 18, GW = 6.2; // gorge
const inG = p => Math.abs(p.x - GX) < GW + .4 && p.z > 24;
function near(x, z) { let b = 1e9, k = 0; for (let i = 0; i <= N; i += 1) { const p = S[i]; if (inG(p)) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; k = i; } } return [Math.sqrt(b), S[k].y, k / N]; }
function base(x, z) {
  const d = Math.hypot(x * .92, (z + 14) * .98); const f = Math.max(0, 1 - d / 64);
  let h = 50 * Math.pow(f, 1.28) - 5 + (ridge(x * .055 + 3, z * .055) - .5) * 15 * sm(0, .25, f) * (1 - .35 * sm(.75, 1, f));
  h += (noise(x * .35, z * .35) - .5) * 1.5; if (f <= 0) h = -8; return h;
}
function height(x, z) {
  let h = base(x, z); const [d, y] = near(x, z);
  h = mix(y, h, sm(1.7, 8.5, d));
  const g = Math.abs(x - GX - Math.sin(z * .16) * 1.4); const cut = (1 - sm(2.2, GW + .6, g)) * sm(12, 25, z);
  h = mix(h, Math.min(h, -3.2), cut); return h;
}
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .92, ...o });
const SZ = 150, SEG = 230;
{
  let g = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); g.rotateX(-Math.PI / 2); const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { let x = q.getX(i) + (hash(i, 1) - .5) * .32, z = q.getZ(i) + (hash(i, 2) - .5) * .32; q.setXYZ(i, x, height(x, z), z); }
  g = g.toNonIndexed(); g.computeVertexNormals(); const a = g.attributes.position, n = g.attributes.normal, col = new Float32Array(a.count * 3);
  const C = h => new THREE.Color(h), grass = C(0x6f9a4a), gold = C(0xc79a45), moss = C(0x3f7a56), rock = C(0x675a76), rock2 = C(0x857084), snow = C(0xfff4f0), dirt = C(0xe4b98a), c = new THREE.Color();
  for (let i = 0; i < a.count; i += 3) {
    const x = (a.getX(i) + a.getX(i + 1) + a.getX(i + 2)) / 3, y = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3, z = (a.getZ(i) + a.getZ(i + 1) + a.getZ(i + 2)) / 3, ny = n.getY(i);
    const v = noise(x * .12, z * .12); c.copy(moss).lerp(grass, sm(.25, .6, v)).lerp(gold, sm(12, 25, y + v * 8) * .85);
    c.lerp(v > .5 ? rock : rock2, sm(.8, .62, ny)); c.lerp(rock2, sm(22, 29, y + v * 5) * .7);
    c.lerp(snow, sm(27, 32, y + v * 7) * sm(.42, .66, ny));
    const [d] = near(x, z); if (d < 1.25 && ny > .82) c.lerp(dirt, .92);
    c.offsetHSL(0, 0, (hash(x, z) - .5) * .035); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, mat(0xffffff, { vertexColors: true })); m.receiveShadow = m.castShadow = true; scene.add(m);
}
// river
{ const g = new THREE.PlaneGeometry(6, 52, 3, 30); g.rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i) + 40; a.setXYZ(i, a.getX(i) + GX + Math.sin(z * .16) * 1.4, -2.3 + (hash(i, 4) - .5) * .25, z); } const m = new THREE.Mesh(g.toNonIndexed(), mat(0x58c7d8, { roughness: .25, emissive: 0x1a6e86, emissiveIntensity: .5 })); m.geometry.computeVertexNormals(); scene.add(m); }

const add = (geo, m, x, y, z, par = scene, r) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const glow = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

// background peaks
for (let i = 0; i < 17; i++) {
  const a = -Math.PI * .5 + (i - 8) * .165 + rr(-.03, .03), R = rr(175, 260), hh = rr(48, 92) * (1 - Math.abs(i - 8) * .02), w = hh * rr(.95, 1.25);
  const g = new THREE.ConeGeometry(w, hh, 26, 14, true); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), t = 1 - (y / hh + .5); const an = Math.atan2(p.getZ(k), p.getX(k)); const s = 1 + (ridge(Math.cos(an) * 2 + i * 7, Math.sin(an) * 2 + t * 2.2) - .55) * .95 * Math.min(1, t * 3); p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, y + (noise(an * 3 + i, t * 9) - .5) * hh * .09); }
  const G = g.toNonIndexed(); G.computeVertexNormals(); const q = G.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color();
  for (let k = 0; k < q.count; k += 3) { const y = (q.getY(k) + q.getY(k + 1) + q.getY(k + 2)) / 3 / hh + .5; c.set(0x4a4478).lerp(new THREE.Color(0xfff0ee), sm(.4, .56, y + (hash(k, i) - .5) * .22)); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (k + j) * 3); }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(G, mat(0xffffff, { vertexColors: true })); m.position.set(Math.cos(a) * R, hh / 2 - 16, Math.sin(a) * R); scene.add(m);
}
// cloud sea
{ const g = new THREE.IcosahedronGeometry(1, 2), m = new THREE.MeshStandardMaterial({ color: 0xffe3da, roughness: 1, emissive: 0xd97f86, emissiveIntensity: .2 }), n = 950, I = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const a = rr(0, 6.283), r = 58 + Math.pow(rnd(), 1.4) * 200, s = rr(4, 11) * (1 + r / 190); o.position.set(Math.cos(a) * r, -8.5 - rr(0, 3) - s * .12, Math.sin(a) * r - 4); o.scale.set(s, s * rr(.34, .55), s * rr(.8, 1)); o.rotation.y = rr(0, 6); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } I.receiveShadow = true; scene.add(I); }

// trees
{ const slots = [], rho = []; let t = 0; while (slots.length < 520 && t++ < 9000) { const x = rr(-52, 52), z = rr(-30, 50), y = height(x, z); if (y < .2 || y > 25) continue; const [d] = near(x, z); if (d < 2.6 || Math.abs(x - GX) < 8 && z > 14) continue; if (x > -1 && x < 13 && z > 26.5 || Math.hypot(x + 24, z - 29) < 5.5 || Math.hypot(x + 3, z - 17) < 5 || Math.hypot(x + 38.6, z - 30) < 7.5) continue; const sl = Math.abs(height(x + .8, z) - y) + Math.abs(height(x, z + .8) - y); if (sl > 1.75 || noise(x * .1 + 9, z * .1) < .36) continue; (rnd() < .17 && y < 17 ? rho : slots).push([x, y, z, rr(.75, 1.45)]); }
  if (SHOT === 'trailhead') [slots, rho].forEach(l => { const k = l.filter(t => Math.hypot(t[0] + 32, t[2] - 39) > 6); l.length = 0; l.push(...k); });
  const inst = (geo, m, list, f) => { const I = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((s, i) => { f(o, s, i); o.updateMatrix(); I.setMatrixAt(i, o.matrix); c.setHSL(0, 0, rr(.78, 1)); I.setColorAt(i, c); }); I.castShadow = I.receiveShadow = true; scene.add(I); };
  const gr = mat(0x2f6b57), gr2 = mat(0x3d8160), tr = mat(0x6b4436);
  inst(new THREE.CylinderGeometry(.12, .18, 1, 5), tr, slots, (o, s) => { o.position.set(s[0], s[1] + .4 * s[3], s[2]); o.scale.setScalar(s[3]); });
  [[1.05, 1.5, 1.4], [.82, 1.35, 2.2], [.55, 1.2, 2.95]].forEach(([r, h, y], k) => inst(new THREE.ConeGeometry(r, h, 7), k % 2 ? gr2 : gr, slots, (o, s, i) => { o.position.set(s[0], s[1] + y * s[3], s[2]); o.scale.setScalar(s[3]); o.rotation.y = i + k; }));
  inst(new THREE.CylinderGeometry(.12, .2, 1.3, 5), tr, rho, (o, s) => { o.position.set(s[0], s[1] + .5, s[2]); o.scale.setScalar(s[3]); });
  [[0, 1.6, 0, .95], [.6, 1.35, .2, .65], [-.5, 1.3, .35, .7]].forEach(([a, b, c, r], k) => inst(new THREE.IcosahedronGeometry(r, 1), mat(k ? 0xe8436a : 0xd42e58), rho, (o, s) => { o.position.set(s[0] + a, s[1] + b * s[3], s[2] + c); o.scale.setScalar(s[3]); o.rotation.set(0, 0, 0); }));
  const rk = []; for (let i = 0; i < 260; i++) { const x = rr(-50, 50), z = rr(-20, 48), y = height(x, z); if (y > 0 && near(x, z)[0] > 1.7) rk.push([x, y, z, rr(.2, .85)]); } inst(new THREE.DodecahedronGeometry(1, 0), mat(0x9c8890), rk, (o, s, i) => { o.position.set(s[0], s[1] + .1, s[2]); o.scale.set(s[3], s[3] * .7, s[3]); o.rotation.set(i, i * 2, 0); }); }

// houses
function house(x, z, ry, s, wall, roof, big) { const g = new THREE.Group(); const y = height(x, z); g.position.set(x, y - .15, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
  add(box(4.6, .7, 3.8), mat(0x8d7c80), 0, .1, 0, g); add(box(4, 2.1, 3), mat(wall), 0, 1.4, 0, g); add(box(4.06, .5, 3.06), mat(0xb9573a), 0, .7, 0, g);
  if (big) { add(box(4, 1.7, 3), mat(wall), 0, 3.2, 0, g); add(box(4.5, .14, 1), mat(0x7a4a33), 0, 2.45, 1.8, g); for (let i = -2; i <= 2; i++) add(box(.08, .7, .08), mat(0x7a4a33), i * 1.08, 2.8, 2.24, g); add(box(4.5, .08, .08), mat(0x7a4a33), 0, 3.15, 2.24, g); }
  const top = big ? 4.05 : 2.45, sh = new THREE.Shape([[-2.2, 0], [2.2, 0], [0, 1.35]].map(a => new THREE.Vector2(...a))); const r = new THREE.ExtrudeGeometry(sh, { depth: 5, bevelEnabled: false }); add(r, mat(roof), -2.5, top, 0, g, [0, Math.PI / 2, 0]);
  const wn = glow(0xffb84d, 2.6); (big ? [1.55, 3.2] : [1.6]).forEach(h => [-1.25, 1.25].forEach(a => { add(box(.8, .85, .06), mat(0x5a3428), a, h, 1.51, g); add(box(.58, .62, .08), wn, a, h, 1.53, g); })); add(box(.75, 1.35, .1), mat(0x2f6f8f), 0, 1.15, 1.52, g); return g; }
// Trailhead village: brick houses and a three-tier pagoda temple
function newari(x, z, ry, s) { const g = new THREE.Group(), brick = mat(0xb5543a), wood = mat(0x4a2a22), wn = glow(0xffb84d, 2.6); g.position.set(x, height(x, z) - .2, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
  add(box(4.2, .6, 3.4), mat(0x8d7c80), 0, .1, 0, g); add(box(3.7, 4.6, 2.9), brick, 0, 2.6, 0, g); add(box(3.85, .16, 3.05), wood, 0, 1.9, 0, g); add(box(3.85, .16, 3.05), wood, 0, 3.4, 0, g);
  [2.65, 4.15].forEach(h => [-1, 0, 1].forEach(k => { add(box(.86, .95, .1), wood, k * 1.12, h, 1.47, g); add(box(.5, .6, .12), wn, k * 1.12, h, 1.5, g); })); [-1, 1].forEach(k => add(box(.7, 1.2, .1), wood, k * .95, 1, 1.47, g));
  const sh = new THREE.Shape([[-2.2, 0], [2.2, 0], [0, 1.2]].map(a => new THREE.Vector2(...a))); add(new THREE.ExtrudeGeometry(sh, { depth: 4.7, bevelEnabled: false }), mat(0x9c4631), -2.35, 4.85, 0, g, [0, Math.PI / 2, 0]); }
function pagoda(x, z, ry, s) { const g = new THREE.Group(), gold = mat(0xf4b942, { emissive: 0xc77a10, emissiveIntensity: .4 }); g.position.set(x, height(x, z) - .3, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
  [[5.6, 0], [4.7, .5], [3.8, 1]].forEach(([w, y]) => add(box(w, .55, w), mat(0xa8604a), 0, y + .25, 0, g));
  let y = 1.5; [[2.3, 1.7, 2.75], [1.65, 1.15, 2.1], [1.05, .95, 1.45]].forEach(([w, h, r]) => { add(box(w, h, w), mat(0xb5543a), 0, y + h / 2, 0, g); add(box(w * .4, h * .6, .1), glow(0xffb84d, 2.4), 0, y + h * .4, w / 2 + .02, g); add(new THREE.CylinderGeometry(r * 1.42, r * 1.42, .12, 4), gold, 0, y + h, 0, g, [0, Math.PI / 4, 0]); add(new THREE.CylinderGeometry(w * .42, r * 1.4, .95, 4), mat(0x8a3b2c), 0, y + h + .52, 0, g, [0, Math.PI / 4, 0]); y += h + .85; });
  add(new THREE.ConeGeometry(.24, 1.1, 8), gold, 0, y + .5, 0, g); }
pagoda(-38.6, 28.6, .15, 1.02); newari(-44.2, 29.6, .45, .8); newari(-33.6, 30, -.12, .72);
house(-23.5, 28.6, .12, 1.12, 0xf7ead6, 0xc4472f, true);
// flags
const FC = [0x2f6fd0, 0xe9e2dc, 0xe0342f, 0x2fa65a, 0xffc62e];
function flags(a, b, n, sag = 1.2, s = .55) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); } const c = new THREE.CatmullRomCurve3(pts); add(new THREE.TubeGeometry(c, n * 2, .025, 4), mat(0xf5e3cf), 0, 0, 0);
  const ang = -Math.atan2(b.z - a.z, b.x - a.x); for (let i = 0; i < n; i++) { const p = c.getPoint((i + .5) / n); const g = new THREE.PlaneGeometry(s, s * 1.15, 5, 1); const q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(q.getX(k) / s * 3.2 + i * 1.7) * .09 * s / .5); add(g, mat(FC[i % 5], { side: 2, emissive: FC[i % 5], emissiveIntensity: .06 }), p.x, p.y - s * .6, p.z, scene, [.12 * Math.sin(i * 2), ang, .08 * Math.sin(i)]); } }
const V = (x, dy, z) => new THREE.Vector3(x, height(x, z) + dy, z);
const pole = (x, z, h) => add(new THREE.CylinderGeometry(.07, .1, h, 6), mat(0x7a4a33), x, height(x, z) + h / 2 - .2, z);
// summit
{ const y = 45.5, x = 0, z = -15; add(new THREE.CylinderGeometry(1.2, 1.7, .8, 8), mat(0x9b8790), x, y + .2, z); add(new THREE.CylinderGeometry(.8, 1.2, .7, 8), mat(0xb7a3a6), x, y + .9, z); add(new THREE.CylinderGeometry(.09, .12, 6.4, 6), mat(0x7a4a33), x, y + 3.8, z);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .35, e = V(Math.cos(a) * 8.5, .9, z + Math.sin(a) * 8.5); flags(new THREE.Vector3(x, y + 6.8, z), e, 13, 1, .72); }
  add(new THREE.OctahedronGeometry(.55), glow(0xffd36b, 5), x, y + 7.8, z); }
// stupa on 2nd leg
{ const x = 30, z = 9.8, y = height(x, z), g = new THREE.Group(); g.position.set(x, y - .3, z); g.scale.setScalar(1.05); scene.add(g); const w = mat(0xfff6ea); add(box(4.2, .7, 4.2), w, 0, .35, 0, g); add(box(3.3, .6, 3.3), w, 0, 1, 0, g); add(new THREE.SphereGeometry(1.45, 14, 8, 0, 6.3, 0, 1.6), w, 0, 1.3, 0, g); add(box(.95, .7, .95), mat(0xf4b942), 0, 3, 0, g); add(new THREE.ConeGeometry(.55, 1.8, 8), mat(0xf4b942, { emissive: 0xc77a10, emissiveIntensity: .35 }), 0, 4.2, 0, g); const t = new THREE.Vector3(x, y + 4.9, z); flags(t, V(35.5, 1, 13), 10, .8, .45); flags(t, V(24.5, 1, 13), 10, .8, .45); }
// base camp tents (pods)
[[-8.5, 16.4, .3, 0xff8a2b], [-4.4, 17.2, -.15, 0xff8a2b], [-.2, 17.4, .2, 0xff8a2b], [3.9, 17.6, -.3, 0x35c6d6]].forEach(([x, z, r, c], i) => { const g = new THREE.Group(), y = height(x, z); g.position.set(x, y - .1, z); g.rotation.y = r; g.scale.setScalar(1.15); scene.add(g); add(box(3.2, .5, 3.2), mat(0x9b8790), 0, -.05, 0, g); const s = new THREE.Shape([[-1.35, 0], [1.35, 0], [0, 1.75]].map(a => new THREE.Vector2(...a))); add(new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false }), mat(c, { emissive: c, emissiveIntensity: .42 }), 0, .2, -1.3, g); const d = new THREE.Shape([[-.5, 0], [.5, 0], [0, 1.15]].map(a => new THREE.Vector2(...a))); add(new THREE.ShapeGeometry(d), glow(i === 3 ? 0xbffaff : 0xffe2a0, 2.4), 0, .22, 1.32, g); });
// candeo camp
{ house(-22.5, 12.6, .35, .82, 0xf7ead6, 0x2f8f83); pole(-19, 12.5, 3.2); pole(-25.6, 10.4, 3.2); flags(V(-19, 3, 12.5), V(-25.6, 3, 10.4), 9, .5, .45); }
// bridge
const bA = new THREE.Vector3(10.6, 8.05, 29.85), bB = new THREE.Vector3(25.4, 8.4, 28.1), bn = 34; const bp = t => { const p = bA.clone().lerp(bB, t); p.y -= Math.sin(Math.PI * t) * 1.5; return p; };
{ const dir = bB.clone().sub(bA).setY(0).normalize(), sd = new THREE.Vector3(-dir.z, 0, dir.x), wood = [mat(0xa8693f), mat(0x8d5533), mat(0xbb7a4b)], yaw = -Math.atan2(dir.z, dir.x), cable = mat(0x55485c), broken = [17, 18, 19, 20, 21];
  for (let i = 0; i < bn; i++) { const p = bp((i + .5) / bn); if (broken.includes(i)) { add(box(.34, .09, 1.7), new THREE.MeshStandardMaterial({ color: 0x8ff5ff, emissive: 0x23d5ee, emissiveIntensity: 1.7, transparent: true, opacity: .55 }), p.x, p.y, p.z, scene, [0, yaw, 0]); if (i % 2) add(box(.34, .1, 1.7), wood[1], p.x + .3, p.y - 1.9 - (i % 3) * .9, p.z, scene, [.9 * i, yaw, .7]); continue; } add(box(.36, .1, 1.8), wood[i % 3], p.x, p.y, p.z, scene, [Math.sin(i * 3) * .05, yaw + Math.sin(i) * .03, 0]); }
  for (const s of [-1, 1]) { const lo = [], hi = []; for (let i = 0; i <= 20; i++) { const p = bp(i / 20).addScaledVector(sd, s * .95); lo.push(p); hi.push(p.clone().setY(p.y + 1.25 + .7 * Math.pow(Math.abs(i / 10 - 1), 2))); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lo), 40, .05, 5), cable, 0, 0, 0); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hi), 40, .065, 5), cable, 0, 0, 0); for (let i = 0; i <= 20; i++) add(new THREE.CylinderGeometry(.025, .025, hi[i].y - lo[i].y, 4), cable, lo[i].x, (lo[i].y + hi[i].y) / 2, lo[i].z);
    for (const e of [bA, bB]) { add(box(.5, 3.3, .5), mat(0x8d7c80), e.x + sd.x * s * 1.15, e.y + 1.1, e.z + sd.z * s * 1.15); add(box(.62, .2, .62), mat(0xc4472f), e.x + sd.x * s * 1.15, e.y + 2.8, e.z + sd.z * s * 1.15); } }
  flags(bA.clone().addScaledVector(sd, -1.15).setY(bA.y + 2.75), bB.clone().addScaledVector(sd, -1.15).setY(bB.y + 2.75), 26, 1.35, .46); }
// checkpoint gate
function check(t, c = 0x23d5ee) { const p = curve.getPointAt(t), y = height(p.x, p.z); add(new THREE.TorusGeometry(1.05, .06, 8, 40), glow(c, 3.2), p.x, y + .12, p.z, scene, [Math.PI / 2, 0, 0]); }
// lamps along trail
for (let i = 14; i < N - 15; i += 17) { const p = S[i]; if (inG(p) || Math.abs(p.x - GX) < 8.5 && p.z > 24) continue; const t = curve.getTangentAt(i / N), s = i % 34 ? 1.55 : -1.55, x = p.x - t.z * s, z = p.z + t.x * s, y = height(x, z); add(new THREE.CylinderGeometry(.045, .06, 1, 5), mat(0x5a3b34), x, y + .4, z); add(new THREE.OctahedronGeometry(.17), glow(0xffc45e, 4.5), x, y + 1, z); }
// trekker
function trekker(x, y, z, ry, s) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g); const skin = mat(0xc98a5e), jac = mat(0x1f6f8b), pant = mat(0x3b3550), pack = mat(0xe2442f), boot = mat(0x4b2f28);
  [[-.17, .22], [.17, -.24]].forEach(([a, r]) => { add(new THREE.CapsuleGeometry(.12, .42, 3, 8), pant, a, .45, r * .5, g, [r, 0, 0]); add(box(.24, .16, .38), boot, a, .1, r * -.7 + .05, g); });
  add(new THREE.CapsuleGeometry(.29, .42, 4, 10), jac, 0, 1.1, 0, g); add(box(.62, .8, .38), pack, 0, 1.2, -.4, g); add(box(.5, .28, .16), mat(0xb8321f), 0, 1.02, -.64, g); add(new THREE.CylinderGeometry(.13, .13, .72, 8), mat(0xffc62e), 0, 1.7, -.42, g, [0, 0, Math.PI / 2]);
  add(new THREE.SphereGeometry(.25, 12, 10), skin, 0, 1.76, .02, g); add(new THREE.CylinderGeometry(.2, .27, .24, 9), mat(0xd43c5c), .02, 1.98, 0, g, [0, 0, -.1]); add(new THREE.CylinderGeometry(.272, .275, .07, 9), mat(0xffd67a), .01, 1.89, 0, g, [0, 0, -.1]);
  [[-.38, .5], [.38, -.4]].forEach(([a, r]) => add(new THREE.CapsuleGeometry(.09, .46, 3, 7), jac, a, 1.13, r * .3, g, [-r, 0, a * .5])); add(new THREE.CylinderGeometry(.02, .02, 1.5, 5), mat(0xe8dccb), .52, .74, .36, g, [-.16, 0, 0]); return g; }

const cam = new THREE.PerspectiveCamera(33, W / H, .1, 900); let bloom = .32;
if (SHOT === 'overview') {
  cam.position.set(-22, 43, 131); cam.lookAt(-7, 24.5, 0); check(.05); trekker(-29, height(-29, 34.8) + .05, 34.8, 1.5, 1.7);
} else if (SHOT === 'phone') {
  cam.fov = 46; cam.position.set(-24, 40, 122); cam.lookAt(-4, 30, 0); cam.updateProjectionMatrix(); check(.05); trekker(-29, height(-29, 34.8) + .05, 34.8, 1.5, 1.7);
} else if (SHOT === 'trailhead') {
  Object.assign(sun.shadow.camera, { left: -70, right: 10, top: 50, bottom: -45 }); sun.shadow.camera.updateProjectionMatrix();
  const x = -36.2, z = 34.2, y = height(x, z); trekker(x, y + .05, z, -2.2, 1.05); cam.fov = 50; cam.position.set(-29.2, y + 4.4, 43); cam.lookAt(-38.4, y + 2.7, 29); cam.updateProjectionMatrix(); check(.12);
} else if (SHOT === 'summit') {
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 65, bottom: -20 }); sun.shadow.camera.updateProjectionMatrix();
  const x = 2.6, z = -11, y = height(x, z); trekker(x, y + .05, z, 2.6, 1.05); cam.fov = 56; cam.position.set(6.5, y + 4.6, -1); cam.lookAt(1.2, 47.8, -15); cam.updateProjectionMatrix();
  const bx = 4.9, bz = -14.2, by = height(bx, bz), w = mat(0x7a4a33), g = mat(0xf4b942, { emissive: 0xc77a10, emissiveIntensity: .4 });
  [-.7, .7].forEach(k => add(new THREE.CylinderGeometry(.08, .1, 2.6, 6), w, bx + k, by + 1.1, bz)); add(box(1.9, .16, .2), w, bx, by + 2.4, bz); add(new THREE.CylinderGeometry(.2, .46, .75, 10), g, bx, by + 1.85, bz); add(new THREE.SphereGeometry(.12, 8, 6), g, bx, by + 1.42, bz);
} else {
  sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -35; sun.shadow.camera.updateProjectionMatrix();
  const p = bp(.36); trekker(p.x, p.y + .05, p.z, 1.69, 1.12); cam.fov = 46; cam.position.set(9.4, 12.6, 33.6); cam.lookAt(19.5, 8.9, 25.6); cam.updateProjectionMatrix(); bloom = .32;
  add(new THREE.TorusGeometry(.95, .055, 8, 40), glow(0x23d5ee, 3), bp(.1).x, bp(.1).y + .12, bp(.1).z, scene, [Math.PI / 2, 0, 0]);
  const c = bp(.36); add(new THREE.OctahedronGeometry(.2), glow(0xffd36b, 5), c.x, c.y + 3.1, c.z);
}
cam.updateMatrixWorld();
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, cam));

comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), bloom, .6, 1.0)); comp.addPass(new OutputPass());
comp.render();
if (SHOT === 'overview') {
  const L = [[-38.6, 10.6, 28.6, '1', 'Trailhead', 'Start here'], [-23.5, 8.2, 28.6, '2', 'Teahouse', 'CareGene Health app'], [18, 11.5, 29, '3', 'Broken bridge', 'Ekchoti payments'], [0, 3.6, 17.2, '4', 'Base camp', 'Kubernetes pods'], [-22.5, 5, 12.6, '5', 'Candeo camp', 'Trekking website'], [0, 9.4, -15, '6', 'Summit', 'Resume and contact']];
  for (const [x, dy, z, n, a, b] of L) { const y = n === '3' ? dy : n === '6' ? 45.5 + dy : height(x, z) + dy; const v = new THREE.Vector3(x, y, z).project(cam); const e = document.createElement('div'); e.className = 'pin'; e.style.left = (v.x + 1) / 2 * W + 'px'; e.style.top = (1 - v.y) / 2 * H + 'px'; e.innerHTML = `<div class="c"><i>${n}</i><span><b>${a}</b><small>${b}</small></span></div><u></u>`; document.body.append(e); }
}
document.body.className = SHOT; window.DONE = renderer.info.render.triangles;
