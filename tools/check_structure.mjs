#!/usr/bin/env node
/**
 * check_structure — menjaga arsitektur produksi Naysi (lihat docs/VISUAL-MEMORY.md §4).
 *
 * Pakai:
 *   npm run structure            # periksa video aktif (scenes/manifest.json)
 *   node tools/check_structure.mjs --dir scenes
 *
 * Manifest (dibuat saat video baru dimulai):
 * {
 *   "slug": "gps",
 *   "main": { "file": "scenes/gps.tsx", "min": 2000, "max": 3000 },
 *   "script": { "file": "scenes/script.tsx", "min": 200, "max": 300 },
 *   "layers": ["scenes/y1.tsx", "scenes/y2.tsx"]
 * }
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const args = process.argv.slice(2);
const dirArg = args.indexOf('--dir');
const root = resolve(dirArg >= 0 ? args[dirArg + 1] : '.');
const manifestPath = resolve(root, 'scenes/manifest.json');

const problems = [];
const notes = [];
const fail = (msg) => problems.push(msg);

const countLines = (p) => readFileSync(p, 'utf8').split('\n').length;

if (!existsSync(manifestPath)) {
  console.log('structure: tidak ada scenes/manifest.json — lewati pemeriksaan bentuk berkas.');
} else {
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const checkSize = (spec, label) => {
    if (!spec) return;
    const p = resolve(root, spec.file);
    if (!existsSync(p)) return fail(`${label}: ${spec.file} tidak ada`);
    const n = countLines(p);
    if (n < spec.min || n > spec.max) fail(`${label}: ${spec.file} ${n} baris (harus ${spec.min}–${spec.max})`);
    else notes.push(`${label}: ${spec.file} ${n} baris`);
  };
  checkSize(m.script, 'script');
  checkSize(m.main, 'main');
  for (const f of m.layers ?? []) {
    const p = resolve(root, f);
    if (!existsSync(p)) fail(`layer: ${f} tidak ada`);
  }

  // script.tsx tidak boleh menggambar
  if (m.script && existsSync(resolve(root, m.script.file))) {
    const src = readFileSync(resolve(root, m.script.file), 'utf8');
    for (const banned of ['<svg', '<AbsoluteFill', 'useCurrentFrame']) {
      if (src.includes(banned)) fail(`script: ${m.script.file} tidak boleh berisi ${banned}`);
    }
  }

  // lapisan tidak boleh saling impor
  for (const f of m.layers ?? []) {
    const p = resolve(root, f);
    if (!existsSync(p)) continue;
    const src = readFileSync(p, 'utf8');
    const here = f.split('/').pop();
    for (const other of m.layers ?? []) {
      const name = other.split('/').pop();
      if (name !== here && src.includes(`./${name.replace(/\.tsx?$/, '')}`)) {
        fail(`layer: ${here} mengimpor ${name} (lapisan tidak boleh saling bergantung)`);
      }
    }
  }
}

// aturan global: tidak ada localhost, tidak ada mesin 3D/partikel
const BANNED = [
  [/localhost(:\d+)?/i, 'localhost (video harus dirender, bukan disajikan)'],
  [/from ['"]three['"]/, 'three.js (ingatan visual: tanpa 3D)'],
  [/particle/i, 'partikel (ingatan visual §2)'],
];
// Berkas yang diperiksa: berkas video aktif (dari manifest) + tools + docs.
// Berkas video lama (arsip) tidak diperiksa supaya pustaka lama tetap valid.
const targets = new Set();
const addTarget = (p) => {
  if (!existsSync(p)) return;
  if (p.endsWith('check_structure.mjs')) return; // pemeriksa tidak memeriksa dirinya
  const src = readFileSync(p, 'utf8');
  const label = p.replace(root + '/', '');
  for (const [re, why] of BANNED) if (re.test(src)) fail(`${label}: ${why}`);
  if (statSync(p).size > 400 * 1024) fail(`${label}: berkas > 400 KB, pecah per bab`);
};
if (existsSync(manifestPath)) {
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (const f of [m.script?.file, m.main?.file, ...(m.layers ?? [])]) if (f) targets.add(resolve(root, f));
}
for (const d of ['tools', 'docs']) {
  const walkDir = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = resolve(dir, entry.name);
      if (entry.isDirectory()) walkDir(p);
      else if (/\.(tsx?|mjs|jsx?)$/.test(entry.name)) targets.add(p);
    }
  };
  if (existsSync(resolve(root, d))) walkDir(resolve(root, d));
}
for (const p of targets) addTarget(p);

if (notes.length) console.log('structure:\n  ' + notes.join('\n  '));
if (problems.length) {
  console.error('\nstructure GAGAL:');
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log('\nstructure OK');
