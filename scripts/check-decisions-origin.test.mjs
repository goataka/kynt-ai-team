// 動かし方：node --test "scripts/*.test.mjs"
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  hashesIn,
  listText,
  originProblems,
  parseList,
} from "./check-decisions-origin.mjs";

const listed = { "0001-a.md": "x", "0002-b.md": "y" };

test("元のファイルと同じで、まだ写していなければ通る", () => {
  assert.deepEqual(
    originProblems({ listed, original: listed, copied: {} }),
    [],
  );
});

test("全部を同じ中身で写したら通る", () => {
  assert.deepEqual(
    originProblems({ listed, original: listed, copied: listed }),
    [],
  );
});

test("写しの1文字の違い、写しの抜けで止まる", () => {
  const copied = { "0001-a.md": "z" };
  assert.deepEqual(originProblems({ listed, original: listed, copied }), [
    "このリポジトリに 0002-b.md がありません",
    "このリポジトリの 0001-a.md が、一覧の SHA-256 と違います",
  ]);
});

test("一覧と写しを一緒に書き換えても、元のファイルと違えば止まる", () => {
  const changed = { ...listed, "0001-a.md": "z" };
  assert.deepEqual(
    originProblems({ listed: changed, original: listed, copied: changed }),
    ["kynt-ai の元の場所の 0001-a.md が、一覧の SHA-256 と違います"],
  );
});

test("一覧から1件を抜いても、一覧を空にしても止まる", () => {
  assert.deepEqual(
    originProblems({
      listed: { "0001-a.md": "x" },
      original: listed,
      copied: {},
    }),
    ["一覧に 0002-b.md がありません（kynt-ai の元の場所にはある）"],
  );
  assert.ok(
    originProblems({ listed: {}, original: {}, copied: {} }).length > 0,
  );
});

test("移す記録だけを見る。0055 からの記録とひな形は見ない", () => {
  const dir = mkdtempSync(join(tmpdir(), "decisions-"));
  for (const name of ["0054-a.md", "0055-b.md", "TEMPLATE.md"])
    writeFileSync(join(dir, name), "中身\n");
  assert.deepEqual(Object.keys(hashesIn(dir)), ["0054-a.md"]);
  assert.deepEqual(hashesIn(join(dir, "無い")), {});
});

test("一覧は書いたとおりに読め、読めない行と重なる行で止まる", () => {
  const hashes = { "0001-a.md": "a".repeat(64), "0002-b.md": "b".repeat(64) };
  const text = listText("abc", hashes);
  assert.deepEqual(parseList(text), hashes);
  assert.throws(() => parseList(`${text}0003-c.md\n`), /読めない行/);
  assert.throws(() => parseList(text + text), /重なる行/);
});
