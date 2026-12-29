// 動かし方：pnpm test
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vitest";
import {
  hashesIn,
  hasNewRecord,
  indexTable,
  listText,
  originProblems,
  parseList,
  withTable,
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

test("0055 からの記録があるのに写しが1件も無ければ止まる。写しをまとめて消しても通らない", () => {
  assert.deepEqual(
    originProblems({ listed, original: listed, copied: {}, started: true }),
    [
      "このリポジトリに 0001-a.md がありません",
      "このリポジトリに 0002-b.md がありません",
    ],
  );
});

test("案内の表は、元のファイルへのリンクを番号の順に並べ、表の所だけを替える。印が無ければ止まる", () => {
  const table = indexTable("abc", { "0001-a.md": "役割" });
  assert.match(
    table,
    /\| 0001 \| \[役割\]\(https:\/\/github\.com\/goataka\/kynt-ai\/blob\/abc\/docs\/records\/decisions\/0001-a\.md\) \|/,
  );
  const text =
    "前\n\n<!-- 移す記録の表：始まり -->\n\n古い\n\n<!-- 移す記録の表：終わり -->\n\n後\n";
  const replaced = withTable(text, table);
  assert.ok(replaced.startsWith("前\n") && replaced.endsWith("\n後\n"));
  assert.ok(replaced.includes(table) && !replaced.includes("古い"));
  assert.throws(() => withTable("印が無い", table), /印がありません/);
});

test("移す記録だけを見る。0055 からの記録とひな形は見ない", () => {
  const dir = mkdtempSync(join(tmpdir(), "decisions-"));
  for (const name of ["0054-a.md", "0055-b.md", "TEMPLATE.md"])
    writeFileSync(join(dir, name), "中身\n");
  assert.deepEqual(Object.keys(hashesIn(dir)), ["0054-a.md"]);
  assert.deepEqual(hashesIn(join(dir, "無い")), {});
  assert.equal(hasNewRecord(dir), true);
  assert.equal(hasNewRecord(join(dir, "無い")), false);
});

test("一覧は書いたとおりに読め、読めない行と重なる行で止まる", () => {
  const hashes = { "0001-a.md": "a".repeat(64), "0002-b.md": "b".repeat(64) };
  const text = listText("abc", hashes);
  assert.deepEqual(parseList(text), hashes);
  assert.throws(() => parseList(`${text}0003-c.md\n`), /読めない行/);
  assert.throws(() => parseList(text + text), /重なる行/);
});
