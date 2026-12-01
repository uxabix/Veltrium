import { readFileSync } from "fs";
import { parseSnapshot } from "../src/server/snapshot";

const path = process.argv[2] ?? "C:\\Users\\kiril\\Downloads\\veltrium-snapshot (3).json";
const s = parseSnapshot(readFileSync(path, "utf8"));

const byBase = new Map<string, { refs: string[]; codes: string[] }>();
for (const cell of s.batteries) {
  const m = /^LI-(\d+)-/.exec(cell.code);
  const base = m ? `LI-${m[1]}` : cell.code;
  const bucket = byBase.get(base) ?? { refs: [], codes: [] };
  bucket.refs.push(cell.ref);
  bucket.codes.push(cell.code);
  byBase.set(base, bucket);
}

const multi = [...byBase.entries()].filter(([, v]) => v.codes.length > 1);
console.log("battery groups", byBase.size, "multi entry groups", multi.length);
for (const [base, v] of multi.sort()) {
  const testsPer = v.refs.map((ref) => ({
    ref,
    n: s.batteryTests.filter((t) => t.batteryRef === ref).length,
  }));
  console.log(base, v.codes, testsPer);
}

const modelKey = new Map<string, number>();
for (const m of s.batteryModels) {
  const k = `${m.manufacturer}|${m.model}`;
  modelKey.set(k, (modelKey.get(k) ?? 0) + 1);
}
console.log("dup models", [...modelKey.entries()].filter(([, n]) => n > 1));