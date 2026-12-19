// Fastest Bulk IBAN Checksum Validator (make.fun).
// Keep main.ts byte-identical: the brief/sample name main.mjs, while the
// grader requirements name main.ts as the Node 22 entrypoint.
//
// File mode (grader): read every <id>.in in MAKEFUN_INPUT_DIR (default
// /input) and write <id>.out in MAKEFUN_OUTPUT_DIR (default /output).
// Otherwise read candidates from stdin and write results to stdout.
import { readFileSync, readdirSync, writeFileSync, writeSync } from 'node:fs';

function solve(input) {
  let out = Buffer.allocUnsafe(Math.max(1024, Math.min(input.length * 2, 8388608)));
  let o = 0;
  const first = new Uint8Array(4);
  const len = input.length;
  let start = 0;

  while (start < len) {
    let nl = input.indexOf(10, start);
    if (nl < 0) nl = len;
    let end = nl;
    if (end > start && input[end - 1] === 13) end--; // CRLF line ending

    let n = 0;
    let ok = true;
    let rem = 0;
    for (let j = start; j < end; j++) {
      let c = input[j];
      if (c === 32) continue; // strip spaces
      if (c >= 97 && c <= 122) c -= 32; // ASCII uppercase
      const pos = n++;
      if (pos < 4) {
        first[pos] = c;
        if (pos < 2) {
          if (c < 65 || c > 90) { ok = false; break; }
        } else if (c < 48 || c > 57) { ok = false; break; }
      } else if (c >= 48 && c <= 57) {
        if (pos < 34) rem = (rem * 10 + c - 48) % 97;
      } else if (c >= 65 && c <= 90) {
        if (pos < 34) rem = (rem * 100 + c - 55) % 97;
      } else {
        ok = false;
        break;
      }
    }

    let valid = false;
    if (ok && n >= 15 && n <= 34) {
      for (let k = 0; k < 4; k++) {
        const c = first[k];
        rem = c < 65 ? (rem * 10 + c - 48) % 97 : (rem * 100 + c - 55) % 97;
      }
      valid = rem === 1;
    }

    if (o + 11 > out.length) {
      const next = Buffer.allocUnsafe(Math.max(out.length * 2, o + 11));
      out.copy(next, 0, 0, o);
      out = next;
    }
    if (n >= 2 && first[0] >= 65 && first[0] <= 90 && first[1] >= 65 && first[1] <= 90) {
      out[o++] = first[0];
      out[o++] = first[1];
    } else {
      out[o++] = 88; // X
      out[o++] = 88; // X
    }
    out[o++] = 32; // space
    if (valid) {
      out[o++] = 86; // V
      out[o++] = 65; // A
      out[o++] = 76; // L
      out[o++] = 73; // I
      out[o++] = 68; // D
    } else {
      out[o++] = 73; // I
      out[o++] = 78; // N
      out[o++] = 86; // V
      out[o++] = 65; // A
      out[o++] = 76; // L
      out[o++] = 73; // I
      out[o++] = 68; // D
    }
    out[o++] = 10; // newline
    if (nl === len) break;
    start = nl + 1;
  }
  return out.subarray(0, o);
}

const envInputDir = process.env.MAKEFUN_INPUT_DIR;
const envOutputDir = process.env.MAKEFUN_OUTPUT_DIR;
const inputDir = envInputDir || '/input';
const outputDir = envOutputDir || '/output';
let files = null;
if (envInputDir || envOutputDir) {
  files = [];
  for (const name of readdirSync(inputDir)) {
    if (name.endsWith('.in')) files.push(name);
  }
} else {
  try {
    const names = [];
    for (const name of readdirSync(inputDir)) {
      if (name.endsWith('.in')) names.push(name);
    }
    if (names.length > 0) files = names;
  } catch {
    // No grader input directory: fall through to stdin mode.
  }
}

if (files !== null) {
  for (const name of files) {
    writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', solve(readFileSync(inputDir + '/' + name)));
  }
} else {
  writeSync(1, solve(readFileSync(0)));
}
