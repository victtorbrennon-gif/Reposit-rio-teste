// Gera models/musculos.json a partir do modelo anatômico do BodyExplorer (BodyParts3D + Z-Anatomy).
// Uso: npm install @gltf-transform/core@4 meshoptimizer@0.22
//      node tools/gerar-musculos.mjs anatomy.glb skeleton.glb models/musculos.json 0.28
// Os .glb vêm de https://github.com/JohanBellander/BodyExplorer (pasta public/).
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

const [, , muscleGlb, skeletonGlb, out, ratioArg] = process.argv;
const RATIO = Number(ratioArg || 0.12);

const GROUPS = [
  ['peito', /pectoralis major/],
  ['ombro', /deltoid/],
  ['biceps', /biceps brachii|brachialis|coracobrachialis/],
  ['triceps', /triceps brachii|anconeus/],
  ['antebraco', /brachioradialis|carpi|pronator|supinator|palmaris|flexor digitorum (superficialis|profundus)|extensor digitorum$|extensor digiti minimi|extensor indicis|pollicis longus|extensor pollicis brevis/],
  ['trapezio', /trapezius|levator scapulae/],
  ['costas', /latissimus|teres|rhomboid|infraspinatus|supraspinatus/],
  ['abdomen', /rectus abdominis|external oblique/],
  ['gluteo', /gluteus|tensor fasciae latae/],
  ['quadriceps', /rectus femoris|vastus (lateralis|medialis)/],
  ['posterior', /biceps femoris|semitendinosus|semimembranosus/],
  ['panturrilha', /gastrocnemius|soleus|calcaneal tendon/],
];
// músculos escondidos lá dentro: não aparecem, então ficam de fora para o arquivo ficar leve
const SKIP = /\b(superior|inferior|lateral|medial) rectus\b|^(superior|inferior) oblique$|arytenoid|crico|vocalis|coccygeus|iliococcygeus|pubococcygeus|puborectalis|anal sphincter|levator ani|intercostal|diaphragm|transversus|levatores costarum|intertransversari|interspinal|rotatores|multifidus (cervicis|thoracis)|longus colli|longus capitis|rectus capitis|pterygoid|veli palatini|psoas|iliacus|obturator|gemellus|quadratus femoris|tibialis posterior|flexor digitorum longus|flexor hallucis longus|popliteus|vastus intermedius|interosseous membrane|retinaculum|ligament|intermediate tendon|tendon of levator|internal oblique|subscapularis|pectoralis minor|subclavius|(anterior|middle) layer of thoracolumbar|quadratus lumborum|plantaris|geniohyoid|mylohyoid|stylohyoid|digastric|semispinalis|longissimus (capitis|cervicis)|iliocostalis cervicis|spinalis thoracis|splenius cervicis|scalenus|levator palpebrae|lumbrical|interossei|interosseous|flexor accessorius|of foot$|hallucis brevis|adductor hallucis|platysma|^spinalis|multifidus lumborum/;

const base = (n) => n.toLowerCase().replace(/\b(right|left)\b ?/g, '').replace(/ \(\d+\)$/, '').trim();
function groupOf(name) {
  const b = base(name);
  for (const [k, re] of GROUPS) if (re.test(b)) return k;
  if (SKIP.test(b)) return null;
  return 'outros';
}

const io = new NodeIO();
const parts = {}; // grupo -> { pos: [], idx: [] }
const stats = {};
const flipped = [];
function addMesh(group, posArr, idxArr, ratio) {
  // solda vértices repetidos (costuras de normal) para a simplificação funcionar
  const map = new Map(), remap = new Uint32Array(posArr.length / 3), wp = [];
  for (let i = 0; i < posArr.length / 3; i++) {
    const k = `${posArr[i * 3].toFixed(5)},${posArr[i * 3 + 1].toFixed(5)},${posArr[i * 3 + 2].toFixed(5)}`;
    let n = map.get(k);
    if (n === undefined) { n = wp.length / 3; map.set(k, n); wp.push(posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2]); }
    remap[i] = n;
  }
  const pos = new Float32Array(wp);
  let idx = Uint32Array.from(idxArr, (i) => remap[i]);
  const target = Math.max(60 * 3, Math.floor((idx.length * ratio) / 3) * 3);
  let [simp] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.05);
  if (simp.length > target * 1.6) [simp] = [MeshoptSimplifier.simplifySloppy(idx, pos, 3, target, 0.05)];
  if (simp.length < 3) return;
  const [rm, count] = MeshoptSimplifier.compactMesh(simp);
  const P = new Float32Array(count * 3);
  for (let o = 0; o < rm.length; o++) { const n = rm[o]; if (n !== 0xffffffff) P.set(pos.subarray(o * 3, o * 3 + 3), n * 3); }
  // malhas viradas do avesso (normais para dentro) somem na tela: desvira pelo sinal do volume
  let vol = 0;
  for (let t = 0; t < simp.length; t += 3) {
    const a = rm[0] === undefined ? 0 : 0;
    const [i0, i1, i2] = [simp[t] * 3, simp[t + 1] * 3, simp[t + 2] * 3];
    const ax = P[i0], ay = P[i0 + 1], az = P[i0 + 2], bx = P[i1], by = P[i1 + 1], bz = P[i1 + 2], cx = P[i2], cy = P[i2 + 1], cz = P[i2 + 2];
    vol += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  if (vol < 0) { for (let t = 0; t < simp.length; t += 3) { const x = simp[t + 1]; simp[t + 1] = simp[t + 2]; simp[t + 2] = x; } flipped.push(group); }
  const g = (parts[group] ||= { pos: [], idx: [] });
  const offset = g.pos.length / 3;
  for (const v of P) g.pos.push(v);
  for (const i of simp) g.idx.push(i + offset);
  stats[group] = (stats[group] || 0) + simp.length / 3;
}

async function load(file, fn) {
  const doc = await io.read(file);
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pa = prim.getAttribute('POSITION').getArray();
      const world = new Float32Array(pa.length);
      for (let i = 0; i < pa.length; i += 3) {
        const [x, y, z] = [pa[i], pa[i + 1], pa[i + 2]];
        world[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
        world[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        world[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      const ia = prim.getIndices() ? prim.getIndices().getArray() : Uint32Array.from({ length: pa.length / 3 }, (_, i) => i);
      fn(node.getName(), world, ia);
    }
  }
}
const DEEP = /iliocostalis|longissimus|spinalis|multifidus|serratus posterior|thoracolumbar|supraspinatus/;
await load(muscleGlb, (name, p, i) => {
  const g = groupOf(name); if (!g) return;
  const r = g === 'outros' ? RATIO * 0.3 : g === 'antebraco' ? RATIO * 0.45 : DEEP.test(base(name)) ? RATIO * 0.35 : RATIO;
  addMesh(g, p, i, r);
});
await load(skeletonGlb, (name, p, i) => {
  const b = base(name);
  if (/intervertebral|cartilage|gingiva|hyoid|sesamoid|thoracic vertebra|lumbar vertebra|sacrum|coccyx/.test(b)) return;
  addMesh('osso', p, i, RATIO * 0.18);
});

// limites para quantizar em Int16
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const g of Object.values(parts)) for (let i = 0; i < g.pos.length; i++) { const a = i % 3; min[a] = Math.min(min[a], g.pos[i]); max[a] = Math.max(max[a], g.pos[i]); }
const header = { v: 1, min, max, groups: [] };
const bufs = []; let off = 0;
const push = (typed) => { const pad = (4 - (off % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } const o = off; const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength); bufs.push(b); off += b.length; return o; };
for (const [key, g] of Object.entries(parts)) {
  const vc = g.pos.length / 3;
  const q = new Int16Array(g.pos.length);
  for (let i = 0; i < g.pos.length; i++) { const a = i % 3; q[i] = Math.round(((g.pos[i] - min[a]) / (max[a] - min[a])) * 65535 - 32768); }
  const idx = vc < 65536 ? Uint16Array.from(g.idx) : Uint32Array.from(g.idx);
  header.groups.push({ key, vc, ic: g.idx.length, i32: vc >= 65536, p: push(q), i: push(idx) });
}
const hj = Buffer.from(JSON.stringify(header));
const hl = Buffer.alloc(4); const padded = Buffer.concat([hj, Buffer.alloc((4 - ((hj.length + 4) % 4)) % 4, 32)]);
hl.writeUInt32LE(padded.length);
const bin = Buffer.concat([hl, padded, ...bufs]);
// o artifact só serve tipos de texto/web, então o binário vai em base64 dentro de um JSON
if (out.endsWith('.json')) fs.writeFileSync(out, JSON.stringify({ formato: 'musculos-v1', licenca: 'CC BY-SA 4.0 (BodyParts3D CC BY 4.0 + Z-Anatomy CC BY-SA 4.0), ver models/ATTRIBUTION.md', base64: bin.toString('base64') }));
else fs.writeFileSync(out, bin);
console.log('desviradas', flipped.length, JSON.stringify(flipped.reduce((m, g) => ((m[g] = (m[g] || 0) + 1), m), {})));
console.log(JSON.stringify(stats), 'total tris', Object.values(stats).reduce((a, b) => a + b, 0) | 0, 'bytes', fs.statSync(out).size, 'bounds', min.map((v) => v.toFixed(3)), max.map((v) => v.toFixed(3)));
