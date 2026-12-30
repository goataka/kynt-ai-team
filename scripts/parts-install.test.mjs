import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkPassed,
  installedLeftovers,
  installProblems,
  leftovers,
  oldPartsUsable,
  stopNpxFetch,
} from "./parts-install.mjs";

const part = (name, version = "1.0.0", more = {}) => ({
  name,
  version,
  integrity: `sha512-${name}${version}`,
  ...more,
});
const lock = (...parts) => ({
  parts,
  direct: new Map(parts.map((p) => [p.name, new Set([p.version])])),
  problems: [],
  ledger: { parts: parts.map(({ name }) => ({ name })), binaries: [] },
});
const problems = (more) =>
  installProblems({
    now: lock(part("a")),
    judged: lock(part("a")),
    hasLedger: true,
    settings: [],
    changed: [],
    checked: false,
    ...more,
  });

describe("作業場所に入れる前の確かめ", () => {
  it("main で判定を済ませた部品だけなら、CI を待たずに入れてよい", () => {
    expect(problems({})).toEqual([]);
    expect(problems({ judged: lock(part("a"), part("b")) })).toEqual([]);
  });

  it("台帳の無い、判定の前の版からは入れない（kynt-ai の D-088）", () => {
    const now = lock(part("a"), part("@tktco/node-actionlint"));
    expect(
      problems({ now, judged: now, hasLedger: false, checked: true })[0],
    ).toContain("台帳");
  });

  it("まだ判定の無い部品は、そのコミットの CI が通ってから入れる", () => {
    const now = lock(part("a"), part("b"));
    expect(problems({ now })[0]).toContain("b@1.0.0");
    expect(problems({ now, checked: true })).toEqual([]);
    // 版は同じまま、中身を差し替えたもの
    const swapped = lock(part("a", "1.0.0", { integrity: "sha512-x" }));
    expect(problems({ now: swapped })[0]).toContain("a@1.0.0");
  });

  it("CI が見たものと手元が違う時は、CI が通っていても入れない", () => {
    expect(
      problems({
        now: lock(part("a"), part("b")),
        checked: true,
        changed: ["pnpm-lock.yaml"],
      })[0],
    ).toContain("コミットと違います");
  });

  it("台帳に無い部品と、認めていない設定があれば入れない", () => {
    const now = lock(part("a"), part("b"));
    now.ledger.parts.pop();
    expect(problems({ now, checked: true })).toEqual([
      expect.stringContaining("b が台帳"),
    ]);
    expect(problems({ settings: ["設定の誤り"] })).toEqual(["設定の誤り"]);
  });
});

it("ロックファイルに無い部品が、部品の置き場所に残っているのを見つける", () => {
  const parts = [
    part("@types/node", "26.6.12"),
    part("vite", "8.4.5"),
    part("kynt-ai-team", "https://codeload.github.com/x", {
      tarball: "https://codeload.github.com/x",
    }),
  ];
  expect(
    leftovers(
      [
        "@types+node@26.6.12",
        "vite@8.4.5_@types+node@26.6.12_yaml@2.9.1_",
        "kynt-ai-team@https+++codeload.github.com+goataka+x",
        "node_modules",
        "lock.yaml",
        "@tktco+node-actionlint@1.6.0",
        "vite@8.4.4",
      ],
      parts,
    ),
  ).toEqual(["@tktco/node-actionlint@1.6.0", "vite@8.4.4"]);
});

it("CI の結果は、通った時だけ通ったと数え、push していないコミットや読めない時は通っていないと数える", () => {
  const passed = (read) => checkPassed("kynt-ai", "a".repeat(40), read);
  const runs = (...conclusions) =>
    JSON.stringify({ check_runs: conclusions.map((c) => ({ conclusion: c })) });
  expect(passed(() => runs("success"))).toBe(true);
  expect(passed(() => runs("failure"))).toBe(false);
  expect(passed(() => runs(null))).toBe(false);
  expect(passed(() => runs())).toBe(false);
  expect(
    passed(() => {
      throw new Error("No commit found for SHA (HTTP 422)");
    }),
  ).toBe(false);
});

it("版を上げるPRの初めの push では、判定を済ませた前の版だけを、残り物と数えない", () => {
  const lockOf = (id) =>
    `lockfileVersion: '9.0'\n\npackages:\n\n  ${id}:\n    resolution: {integrity: sha512-x==}\n`;
  const dir = mkdtempSync(join(tmpdir(), "parts-"));
  try {
    writeFileSync(join(dir, "pnpm-lock.yaml"), lockOf("a@2.0.0"));
    const store = join(dir, "node_modules", ".pnpm");
    mkdirSync(join(store, "a@1.0.0"), { recursive: true });
    const judged = () => lockOf("a@1.0.0");
    expect(installedLeftovers([dir])).toEqual(["a@1.0.0"]);
    expect(installedLeftovers([dir], judged)).toEqual([]);
    // 判定を済ませた版にも無い部品（kynt-ai の D-088）は、今までどおり見つける
    mkdirSync(join(store, "bad@1.0.0"));
    expect(installedLeftovers([dir], judged)).toEqual(["bad@1.0.0"]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

describe("前の版の部品のまま、版を上げるPRを出してよいか", () => {
  const old = lock(part("a"), part("b"));
  const may = (now, judged = old) => oldPartsUsable({ now, judged }).usable;

  it("新しい版がある時だけ使える", () => {
    expect(may(lock(part("a", "2.0.0"), part("b")))).toBe(true);
    expect(may(old)).toBe(false);
  });

  it("部品を外すPRでは使えず、残っていれば今までどおり止まる（kynt-ai の D-088）", () => {
    expect(may(lock(part("a")))).toBe(false);
    // 版を上げるのと一緒に外す時も同じ
    expect(may(lock(part("a", "2.0.0")))).toBe(false);
  });

  it("上げた部品が使わなくなった部品は、名前を出す", () => {
    const judged = { ...old, direct: new Map([["a", new Set(["1.0.0"])]]) };
    const now = lock(part("a", "2.0.0"));
    expect(oldPartsUsable({ now, judged })).toEqual({
      usable: true,
      gone: ["b"],
    });
  });
});

describe("npx が、判定していない部品を取ってくるのを止める", () => {
  it("作業場所の npm の設定を、取ってこない形に変え、前に取ってきた部品も消す。ほかの設定と、npm のほかの置き場は残す", () => {
    const home = mkdtempSync(join(tmpdir(), "npx-"));
    const env = {
      PATH: process.env.PATH,
      HOME: home,
      npm_config_userconfig: join(home, ".npmrc"),
      npm_config_cache: join(home, "cache"),
    };
    writeFileSync(join(home, ".npmrc"), "fund=false\n");
    for (const name of ["_npx", "_cacache"])
      mkdirSync(join(home, "cache", name, "a"), { recursive: true });
    // npx は、この設定が false なら、足りない部品を取らずに「no YES option」で終わる（npm の libnpmexec）
    const setting = () =>
      execFileSync("npm", ["config", "get", "yes"], {
        cwd: home,
        env,
        encoding: "utf8",
      }).trim();
    try {
      expect(setting()).not.toBe("false");
      stopNpxFetch(env);
      stopNpxFetch(env);
      expect(setting()).toBe("false");
      expect(readFileSync(join(home, ".npmrc"), "utf8")).toContain(
        "fund=false",
      );
      expect(existsSync(join(home, "cache", "_npx"))).toBe(false);
      expect(existsSync(join(home, "cache", "_cacache", "a"))).toBe(true);
    } finally {
      rmSync(home, { recursive: true });
    }
  });
});
