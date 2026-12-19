// Reproducible differential test: node test.mjs [random-case-count]
// The reference below is deliberately independent of the entry code: it
// normalizes with string operations, validates with a regular expression,
// and computes mod 97 with BigInt.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const randomCount = Number(process.argv[2] || 200000);
if (!Number.isInteger(randomCount) || randomCount < 0) {
  throw new Error('random-case-count must be a non-negative integer');
}

function reference(line) {
  const s = line.replace(/ /g, '').replace(/[a-z]/g, (ch) => ch.toUpperCase());
  const cc = /^[A-Z]{2}/.test(s) ? s.slice(0, 2) : 'XX';
  let valid = false;
  if (s.length >= 15 && s.length <= 34 && /^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) {
    const rearranged = s.slice(4) + s.slice(0, 4);
    let digits = '';
    for (const ch of rearranged) {
      digits += ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
    }
    valid = BigInt(digits) % 97n === 1n;
  }
  return cc + ' ' + (valid ? 'VALID' : 'INVALID');
}

// Deterministic PRNG (mulberry32) so every run generates the same cases.
let state = 0xc0ffee;
function rand() {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randInt(n) {
  return Math.floor(rand() * n);
}
function pick(chars) {
  return chars[randInt(chars.length)];
}
function randomString(chars, length) {
  let s = '';
  for (let i = 0; i < length; i++) s += pick(chars);
  return s;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALNUM = LETTERS + '0123456789';

function makeValidIban() {
  const cc = randomString(LETTERS, 2);
  const totalLength = 15 + randInt(20); // 15..34
  const bban = randomString(ALNUM, totalLength - 4);
  const rearranged = bban + cc + '00';
  let digits = '';
  for (const ch of rearranged) {
    digits += ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
  }
  const check = String(98 - Number(BigInt(digits) % 97n)).padStart(2, '0');
  return cc + check + bban;
}

function formatCandidate(s) {
  const mode = randInt(5);
  if (mode === 0) return s;
  if (mode === 1) return s.toLowerCase();
  if (mode === 2) return s.replace(/(.{4})/g, '$1 ').trim();
  if (mode === 3) return ' ' + s.split('').join(' ') + ' ';
  return s
    .split('')
    .map((ch) => (rand() < 0.5 ? ch.toLowerCase() : ch))
    .join('');
}

function mutate(s) {
  const chars = s.split('');
  const pos = randInt(chars.length);
  const mode = randInt(3);
  if (mode === 0) chars[pos] = pick(ALNUM + '-_.');
  else if (mode === 1) chars.splice(pos, 1);
  else chars.splice(pos, 0, pick(ALNUM));
  return chars.join('');
}

const edgeCases = [
  'GB82 WEST 1234 5698 7654 32',
  'DE89 3704 0044 0532 0130 01',
  '12345',
  '',
  ' ',
  'A',
  'AB',
  'A1' + '0'.repeat(20),
  '1A' + '0'.repeat(20),
  'gb82 west 1234 5698 7654 32',
  '  GB82WEST12345698765432  ',
  'GB82\tWEST12345698765432',
  'GB82WEST1234569876543', // 21 chars, checksum decides
  'GB82WEST123456987654', // shorter candidate
  'ZZ00' + 'A'.repeat(30), // 34 chars
  'ZZ00' + 'A'.repeat(31), // 35 chars: too long
  'ZZ00' + 'A'.repeat(10), // 14 chars: too short
  'GB8AWEST12345698765432', // letter in check-digit position
  'GB82WEST-12345698765432', // symbol in BBAN
  'éé82WEST12345698765432', // non-ASCII leading characters
];

const cases = [...edgeCases];
for (let i = 0; i < randomCount; i++) {
  const r = rand();
  if (r < 0.4) {
    cases.push(formatCandidate(makeValidIban()));
  } else if (r < 0.7) {
    cases.push(formatCandidate(mutate(makeValidIban())));
  } else if (r < 0.9) {
    const head = randomString(LETTERS + '0123456789', 2) + randomString('0123456789' + LETTERS, 2);
    cases.push(formatCandidate(head + randomString(ALNUM, 6 + randInt(33))));
  } else {
    cases.push(randomString(ALNUM + 'abcdefghijklmnopqrstuvwxyz -_.\t', randInt(41)));
  }
}

function runEntry(file, input, env = {}) {
  const started = performance.now();
  const result = spawnSync(process.execPath, [join(here, file)], {
    input,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const elapsedMs = performance.now() - started;
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(file + ' exited ' + result.status + ': ' + result.stderr);
  }
  return { stdout: result.stdout, elapsedMs };
}

function assertExact(label, actual, expected) {
  if (actual === expected) return;
  const a = actual.split('\n');
  const e = expected.split('\n');
  for (let i = 0; i < Math.max(a.length, e.length); i++) {
    if (a[i] !== e[i]) {
      throw new Error(
        label + ' mismatch at line ' + (i + 1) + ': got ' + JSON.stringify(a[i]) +
          ', expected ' + JSON.stringify(e[i]) + ', input ' + JSON.stringify(cases[i]),
      );
    }
  }
  throw new Error(label + ' mismatch in trailing bytes');
}

// The two entrypoints must stay byte-identical.
const mjs = readFileSync(join(here, 'main.mjs'));
const ts = readFileSync(join(here, 'main.ts'));
if (!mjs.equals(ts)) throw new Error('main.mjs and main.ts differ');

// Official sample, via stdin, on both entrypoints.
const sampleInput = 'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 01\n12345\n';
const sampleExpected = 'GB VALID\nDE INVALID\nXX INVALID\n';
assertExact('main.mjs sample', runEntry('main.mjs', sampleInput).stdout, sampleExpected);
assertExact('main.ts sample', runEntry('main.ts', sampleInput).stdout, sampleExpected);

// Large differential run against the independent reference.
const input = cases.join('\n') + '\n';
const expected = cases.map(reference).join('\n') + '\n';
const mjsRun = runEntry('main.mjs', input);
assertExact('main.mjs differential', mjsRun.stdout, expected);
const tsRun = runEntry('main.ts', input);
assertExact('main.ts differential', tsRun.stdout, expected);

// Grader file mode: <id>.in -> <id>.out, CRLF endings, no final newline.
const root = mkdtempSync(join(tmpdir(), 'iban-test-'));
try {
  const inDir = join(root, 'input');
  const outDir = join(root, 'output');
  mkdirSync(inDir);
  mkdirSync(outDir);
  writeFileSync(join(inDir, 'case1.in'), sampleInput.replace(/\n/g, '\r\n').trimEnd());
  writeFileSync(join(inDir, 'case2.in'), edgeCases.join('\n') + '\n');
  runEntry('main.ts', '', { MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir });
  assertExact('file mode case1', readFileSync(join(outDir, 'case1.out'), 'utf8'), sampleExpected);
  assertExact(
    'file mode case2',
    readFileSync(join(outDir, 'case2.out'), 'utf8'),
    edgeCases.map(reference).join('\n') + '\n',
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log('sample: passed (main.mjs and main.ts, stdin)');
console.log('edge cases: ' + edgeCases.length);
console.log('random cases: ' + randomCount);
console.log('total compared: ' + cases.length + ' lines, all matched the reference');
console.log('main.mjs: ' + mjsRun.elapsedMs.toFixed(1) + ' ms including Node startup (' +
  Math.round(cases.length / (mjsRun.elapsedMs / 1000)).toLocaleString('en-US') + ' lines/sec)');
console.log('main.ts: ' + tsRun.elapsedMs.toFixed(1) + ' ms including Node startup');
console.log('file mode: passed (<id>.in -> <id>.out, CRLF, no final newline)');
console.log('main.mjs and main.ts: byte-identical');
