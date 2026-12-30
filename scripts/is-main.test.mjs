import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isMain } from "./is-main.mjs";

describe("node_modules のリンクから動かす時", () => {
  let dir;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "is-main-"));
    mkdirSync(join(dir, "node_modules"));
    symlinkSync(resolve("."), join(dir, "node_modules/kynt-ai-team"));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("リンクから動かしても確かめが動き、誤りがあれば落ちる", () => {
    writeFileSync(join(dir, "a.md"), `連絡先は ${"someone"}@${"corp.co.jp"}\n`);
    const run = spawnSync(
      process.execPath,
      ["node_modules/kynt-ai-team/scripts/check-personal-info.mjs", "a.md"],
      { cwd: dir, encoding: "utf8" },
    );
    expect(run.status).toBe(1);
  });

  it("読み込まれただけの時や、動かしたファイルが無い時は、コマンドではない", () => {
    expect(isMain(import.meta.url, undefined)).toBe(false);
    expect(isMain(import.meta.url, "/無い/ファイル.mjs")).toBe(false);
    expect(isMain(import.meta.url, resolve("scripts/is-main.mjs"))).toBe(false);
  });

  it("自分と同じ名前のコマンドの場所を読めない時は、成功にせず落ちる", () => {
    expect(() => isMain(import.meta.url, "/無い/is-main.test.mjs")).toThrow(
      /ENOENT/,
    );
  });

  it("どのスクリプトも、書いたままの場所では比べない", () => {
    for (const name of readdirSync("scripts").filter((f) =>
      /(?<!\.test)\.mjs$/.test(f),
    ))
      if (name !== "is-main.mjs")
        expect([
          name,
          readFileSync(join("scripts", name), "utf8").includes(
            "process.argv[1]",
          ),
        ]).toEqual([name, false]);
  });
});
