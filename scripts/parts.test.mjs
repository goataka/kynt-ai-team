import {
  allowsScripts,
  changedEntries,
  changedParts,
  criteria,
  githubRepo,
  judgeAny,
  judgeBinary,
  judgeDirect,
  ledgerProblems,
  licenseAllowed,
  parseLockfile,
  reportText,
  settingProblems,
  shippedNames,
  shortReport,
  unknownDirect,
} from "./parts.mjs";

const lock = `---
lockfileVersion: '9.0'

importers:

  .:
    configDependencies: {}
    packageManagerDependencies:
      pnpm:
        specifier: 12.27.0
        version: 12.27.0

packages:

  pnpm@12.27.0:
    resolution: {integrity: sha512-aaa==}

snapshots:

  pnpm@12.27.0: {}

---
lockfileVersion: '9.0'

importers:

  .:
    dependencies:
      react-dom:
        specifier: ^19.3.1
        version: 19.3.1(react@19.3.1)
    devDependencies:
      '@types/react':
        specifier: ^19.3.4
        version: 19.3.4
      kynt-ai-team:
        specifier: github:goataka/kynt-ai-team#${"a".repeat(40)}
        version: https://codeload.github.com/goataka/kynt-ai-team/tar.gz/${"a".repeat(40)}

packages:

  '@types/react@19.3.4':
    resolution: {integrity: sha512-bbb==}

  kynt-ai-team@https://codeload.github.com/goataka/kynt-ai-team/tar.gz/${"a".repeat(40)}:
    resolution: {gitHosted: true, integrity: sha512-ccc==, tarball: https://codeload.github.com/goataka/kynt-ai-team/tar.gz/${"a".repeat(40)}}
    version: 0.1.0

  react-dom@19.3.1:
    resolution: {integrity: sha512-ddd==}
    peerDependencies:
      react: ^19.3.1

  scheduler@0.30.0:
    resolution: {integrity: sha512-eee==}

snapshots:

  '@types/react@19.3.4': {}

  react-dom@19.3.1(react@19.3.1):
    dependencies:
      scheduler: 0.30.0

  scheduler@0.30.0: {}
`;
const now = Date.parse("2026-12-30T00:00:00Z");
const info = (over = {}) => ({
  "dist-tags": { latest: "1.0.0" },
  time: { created: "2020-01-01T00:00:00Z", "1.0.0": "2026-12-01T00:00:00Z" },
  versions: {
    "1.0.0": {
      license: "MIT",
      repository: { url: "git+https://github.com/Owner/part.git" },
      dist: { integrity: "sha512-x==" },
      ...over.meta,
    },
  },
  advisories: [],
  repository: { archived: false, pushed_at: "2026-12-01T00:00:00Z" },
  downloads: 50_000,
  ...over,
});
const part = { name: "part", version: "1.0.0", integrity: "sha512-x==" };
const entry = {
  name: "part",
  source: "https://github.com/owner/part",
  purpose: "試験を動かすために使う",
  sends: "無し。1.0.0 で確かめた",
  cost: "無料。契約は要らない",
};
const any = (p, i, over) =>
  judgeAny(p, i, { shipped: false, allowsScripts: false, now, ...over });
const results = (judged) =>
  Object.fromEntries(
    Object.entries(judged)
      .filter(([, j]) => j.result !== "満たす")
      .map(([name, j]) => [name, j.result]),
  );

describe("ロックファイルを読む", () => {
  it("pnpm そのものの表と部品の表の両方から、部品、直に選んだもの、取り先を読む", () => {
    const { parts, direct } = parseLockfile(lock);
    expect(parts.map((p) => p.name)).toEqual([
      "pnpm",
      "@types/react",
      "kynt-ai-team",
      "react-dom",
      "scheduler",
    ]);
    expect(parts.every((p) => p.integrity?.startsWith("sha512-"))).toBe(true);
    expect([...direct.keys()]).toEqual([
      "pnpm",
      "react-dom",
      "@types/react",
      "kynt-ai-team",
    ]);
    expect(direct.get("react-dom")).toEqual({
      version: "19.3.1",
      shipped: true,
    });
  });

  it("画面に入る部品は、dependencies からたどれるものだけ", () => {
    expect([...shippedNames(lock)]).toEqual(["react-dom", "scheduler"]);
  });

  it("画面に入る部品が別名で使うものは、元の名前でたどる", () => {
    const aliased = lock.replace(
      "      scheduler: 0.30.0",
      "      sch: scheduler@0.30.0",
    );
    expect([...shippedNames(aliased)]).toEqual(["react-dom", "scheduler"]);
  });

  it("別名や手元のフォルダで直に選んだものを見つける", () => {
    expect(unknownDirect(parseLockfile(lock))).toEqual([]);
    const swap = (version) =>
      unknownDirect(
        parseLockfile(
          lock.replace(
            "        version: 19.3.4",
            `        version: ${version}`,
          ),
        ),
      );
    expect(swap("evil@1.0.0")[0]).toContain(
      "@types/react が、別名か手元のもの",
    );
    expect(swap("link:../evil")).toHaveLength(1);
  });
});

describe("すべての部品の基準", () => {
  it("満たすものは、6つとも満たす", () => {
    const judged = any(part, info());
    expect(Object.keys(judged).sort()).toEqual(
      [...criteria.slice(0, 6)].sort(),
    );
    expect(results(judged)).toEqual({});
  });

  it.each([
    [
      "npm の外",
      { ...part, tarball: "https://example.com/a.tgz" },
      info(),
      "配布元",
    ],
    [
      "ほかの人の GitHub",
      {
        ...part,
        tarball: `https://codeload.github.com/evil/kynt-ai-team/tar.gz/${"a".repeat(40)}`,
      },
      info(),
      "配布元",
    ],
    [
      "改ざんを見つける値が無い",
      { ...part, integrity: undefined },
      info(),
      "固定",
    ],
    ["弱い値", { ...part, integrity: "sha1-x" }, info(), "固定"],
    [
      "脆弱性",
      part,
      info({ advisories: [{ severity: "high", title: "穴" }] }),
      "脆弱性",
    ],
    [
      "ライセンスが無い",
      part,
      info({ meta: { license: undefined } }),
      "ライセンス",
    ],
    [
      "使えないライセンス",
      part,
      info({ meta: { license: "GPL-3.0" } }),
      "ライセンス",
    ],
    [
      "公開から6日",
      part,
      info({ time: { "1.0.0": "2026-12-24T00:00:00Z" } }),
      "日数",
    ],
  ])("%s は満たさない", (_, p, i, name) => {
    expect(results(any(p, i))).toEqual({ [name]: "満たさない" });
  });

  it("ロックファイルの値が、npm の記録の値と違えば、満たさない", () => {
    const swapped = { ...part, integrity: "sha512-AAAA" };
    expect(results(any(swapped, info()))).toEqual({ 固定: "満たさない" });
  });

  it("公開からちょうど7日は満たす", () => {
    const judged = any(
      part,
      info({ time: { "1.0.0": "2026-12-23T00:00:00Z" } }),
    );
    expect(results(judged)).toEqual({});
  });

  it("スクリプトを動かす設定があれば、満たさない", () => {
    expect(results(any(part, info(), { allowsScripts: true }))).toEqual({
      スクリプト: "満たさない",
    });
  });

  it("読めない時は、満たすにしない", () => {
    expect(results(any(part, {}))).toEqual({
      固定: "確かめられない",
      脆弱性: "確かめられない",
      ライセンス: "確かめられない",
      日数: "確かめられない",
    });
  });
});

describe("licenseAllowed", () => {
  it("どれかを選べる時は1つ、両方が要る時は全部が使えること", () => {
    expect(licenseAllowed("(GPL-3.0 OR MIT)", true)).toBe(true);
    expect(licenseAllowed("(MIT AND GPL-3.0)", true)).toBe(false);
    expect(licenseAllowed({ type: "MIT" }, true)).toBe(true);
    expect(licenseAllowed([{ type: "MIT" }], true)).toBe(true);
    expect(licenseAllowed("SEE LICENSE IN LICENSE", false)).toBe(false);
  });

  it("OR と AND の混ざる形は、読み違えないよう通さない", () => {
    expect(licenseAllowed("GPL-2.0 AND (MIT OR Apache-2.0)", false)).toBe(
      false,
    );
    expect(licenseAllowed("GPL-2.0 AND MIT OR Apache-2.0", false)).toBe(false);
    expect(licenseAllowed("(MIT OR GPL-2.0) AND (MIT)", false)).toBe(false);
  });

  it("MPL-2.0 は、画面に入れない時だけ", () => {
    expect(licenseAllowed("MPL-2.0", false)).toBe(true);
    expect(licenseAllowed("MPL-2.0", true)).toBe(false);
  });
});

describe("直に選ぶ部品の基準", () => {
  it("満たすものは、5つとも満たす", () => {
    const judged = judgeDirect(part, info(), entry, now);
    expect(Object.keys(judged).sort()).toEqual([...criteria.slice(6)].sort());
    expect(results(judged)).toEqual({});
  });

  it("台帳に無ければ、5つとも満たさない", () => {
    expect(
      Object.keys(results(judgeDirect(part, info(), undefined, now))),
    ).toHaveLength(5);
  });

  it.each([
    [
      "npm にリポジトリが無い",
      info({ meta: { repository: undefined } }),
      "満たさない",
    ],
    [
      "別のリポジトリ",
      info({ meta: { repository: "github.com/evil/part" } }),
      "満たさない",
    ],
    ["証明が別のリポジトリ", info({ builtFrom: "evil/part" }), "満たさない"],
    ["あまり使われていない", info({ downloads: 9_999 }), "満たさない"],
    [
      "新しすぎる",
      info({
        time: {
          created: "2026-06-01T00:00:00Z",
          "1.0.0": "2026-12-01T00:00:00Z",
        },
      }),
      "満たさない",
    ],
    ["数を読めない", info({ downloads: undefined }), "確かめられない"],
  ])("本物：%s", (_, i, result) => {
    expect(results(judgeDirect(part, i, entry, now))).toEqual({ 本物: result });
  });

  it("本物：証明を読めない時は、使われる数で通さない", () => {
    const judgeWith = (i) => results(judgeDirect(part, i, entry, now));
    expect(judgeWith(info({ builtFrom: null }))).toEqual({
      本物: "確かめられない",
    });
    const dist = { integrity: "sha512-x==", attestations: { url: "u" } };
    expect(judgeWith(info({ meta: { dist } }))).toEqual({
      本物: "確かめられない",
    });
  });

  it("本物：証明があれば、使われる数は見ない", () => {
    const i = info({ builtFrom: "owner/part", downloads: undefined });
    expect(results(judgeDirect(part, i, entry, now))).toEqual({});
  });

  it.each([
    [
      "使わない案内",
      info({ meta: { deprecated: "別のものへ" } }),
      "満たさない",
    ],
    [
      "開発が終わった",
      info({
        repository: { archived: true, pushed_at: "2026-12-01T00:00:00Z" },
      }),
      "満たさない",
    ],
    ["リポジトリを読めない", info({ repository: undefined }), "確かめられない"],
    [
      "2年より前",
      info({
        time: {
          created: "2020-01-01T00:00:00Z",
          "1.0.0": "2024-01-01T00:00:00Z",
        },
        repository: { pushed_at: "2024-06-01T00:00:00Z" },
      }),
      "満たさない",
    ],
  ])("保守：%s", (_, i, result) => {
    expect(results(judgeDirect(part, i, entry, now))).toEqual({ 保守: result });
  });

  it.each(["purpose", "sends", "cost"])(
    "台帳の %s が空なら、満たさない",
    (key) => {
      const judged = judgeDirect(part, info(), { ...entry, [key]: " " }, now);
      expect(Object.values(results(judged))).toEqual(["満たさない"]);
    },
  );
});

describe("npm の外の道具", () => {
  const binary = {
    ...entry,
    version: "1.2.3",
    url: "https://github.com/owner/part/releases/download/v1.2.3/part.tar.gz",
    sha256: "0".repeat(64),
  };
  const found = {
    repository: {
      pushed_at: "2026-12-01T00:00:00Z",
      license: { spdx_id: "MIT" },
    },
    release: {
      published_at: "2026-11-01T00:00:00Z",
      assets: [
        {
          browser_download_url: binary.url,
          digest: `sha256:${binary.sha256}`,
        },
      ],
    },
    advisories: [],
  };

  it("公式のリリース、sha256、ライセンス、日数がそろえば満たす", () => {
    const judged = judgeBinary(binary, found, now);
    expect(Object.keys(judged)).toEqual(criteria);
    expect(results(judged)).toEqual({});
  });

  it("別のリポジトリのリリースと、sha256 の無いものは、満たさない", () => {
    const url =
      "https://github.com/evil/part/releases/download/v1.2.3/part.tar.gz";
    expect(
      results(judgeBinary({ ...binary, url, sha256: "" }, found, now)),
    ).toEqual({
      配布元: "満たさない",
      固定: "満たさない",
    });
  });

  it("公式のリリースの sha256 と違えば、満たさない", () => {
    expect(
      results(judgeBinary({ ...binary, sha256: "1".repeat(64) }, found, now)),
    ).toEqual({ 固定: "満たさない" });
  });

  it("GitHub を読めなければ、満たすにしない", () => {
    expect(results(judgeBinary(binary, {}, now))).toEqual({
      固定: "確かめられない",
      脆弱性: "確かめられない",
      ライセンス: "確かめられない",
      日数: "確かめられない",
      保守: "確かめられない",
    });
  });
});

describe("差と台帳", () => {
  const own = (c) => ({
    name: "kynt-ai-team",
    version: c,
    tarball: `https://codeload.github.com/goataka/kynt-ai-team/tar.gz/${c.repeat(40)}`,
  });

  it("加わったものと版の変わったものを判定し、新しい名前を分けて出す", () => {
    const before = [part, own("a"), { name: "old", version: "1.0.0" }];
    const after = [
      { ...part, version: "1.1.0" },
      own("b"),
      { name: "new", version: "1.0.0" },
    ];
    const { added, fresh, removed } = changedParts(before, after);
    expect(added.map((p) => `${p.name}@${p.version}`)).toEqual([
      "part@1.1.0",
      "new@1.0.0",
    ]);
    expect(fresh).toEqual(["new"]);
    expect(removed).toEqual(["old"]);
  });

  it("同じ版のまま、中身の値か取り先を替えたものも判定する", () => {
    const locked = { ...part, integrity: "sha512-x==" };
    for (const swapped of [
      { ...locked, integrity: "sha512-AAAA" },
      { ...locked, tarball: "https://evil.example/p.tgz" },
    ])
      expect(changedParts([locked], [swapped]).added).toEqual([swapped]);
    expect(changedParts([locked], [locked]).added).toEqual([]);
  });

  it("台帳の行が変わった部品を見つける", () => {
    const before = [entry, { ...entry, name: "other" }];
    expect(changedEntries(before, before)).toEqual([]);
    expect(
      changedEntries(before, [{ ...entry, sends: "" }, before[1]]),
    ).toEqual(["part"]);
    expect(
      changedEntries(before, [
        { ...entry, source: "https://github.com/evil/part" },
        before[1],
      ]),
    ).toEqual(["part"]);
  });

  it("自分たちのリポジトリも、初めて加わる時は判定する", () => {
    expect(changedParts([], [own("a")]).added).toHaveLength(1);
  });

  it("台帳に無い部品、使っていない部品、二重の行を見つける", () => {
    const ledger = { parts: [{ name: "a" }, { name: "b" }, { name: "b" }] };
    expect(ledgerProblems(ledger, ["a", "c"])).toHaveLength(4);
    expect(ledgerProblems({ parts: [{ name: "a" }] }, ["a"])).toEqual([]);
  });

  it("スクリプトを動かす設定を見つける", () => {
    expect(allowsScripts("minimumReleaseAge: 10080\n", {})).toBe(false);
    expect(allowsScripts("onlyBuiltDependencies:\n  - a\n", {})).toBe(true);
    expect(allowsScripts("", { pnpm: { onlyBuiltDependencies: ["a"] } })).toBe(
      true,
    );
  });

  it("リポジトリの書き方をそろえる", () => {
    for (const url of [
      "git+https://github.com/A/b.git",
      "git://github.com/a/b.git",
      "https://github.com/a/b/tree/main/x",
      "git@github.com:a/b.git",
    ])
      expect(githubRepo(url)).toBe("a/b");
    expect(githubRepo("https://gitlab.com/a/b")).toBeUndefined();
    expect(githubRepo(undefined)).toBeUndefined();
  });
});

describe("部品の取り方の設定", () => {
  const age = "minimumReleaseAge: 10080\nverifyDepsBeforeRun: error\n";
  const problems = (files) =>
    settingProblems(Object.keys(files), (path) => files[path]);
  const manifest = JSON.stringify({ devDependencies: { a: "1" } });

  it("今の形は通る", () => {
    expect(
      problems({
        "package.json": manifest,
        "pnpm-lock.yaml": "",
        "pnpm-workspace.yaml": `# 説明\n${age}\noverrides:\n  katex: ^0.18.2\n`,
        "workspace-tools/package.json": manifest,
        "workspace-tools/pnpm-lock.yaml": "",
      }),
    ).toEqual([]);
  });

  it.each([
    [
      "スクリプトを動かす",
      { "pnpm-workspace.yaml": `${age}allowBuilds:\n  a: true\n` },
    ],
    [
      "取り先を替える",
      {
        "pnpm-workspace.yaml": `${age}registries:\n  default: https://evil.example\n`,
      },
    ],
    [
      "引用符で囲んだ設定",
      { "pnpm-workspace.yaml": `${age}"allowBuilds":\n  a: true\n` },
    ],
    [
      "待つ日数を外す",
      {
        "pnpm-workspace.yaml":
          "verifyDepsBeforeRun: error\noverrides:\n  a: 1\n",
      },
    ],
    [
      "待つ日数を短くする",
      {
        "pnpm-workspace.yaml":
          "minimumReleaseAge: 60\nverifyDepsBeforeRun: error\n",
      },
    ],
    [
      "足りない部品を、動かす時に黙って入れる",
      { "pnpm-workspace.yaml": "minimumReleaseAge: 10080\n" },
    ],
    [
      "足りない部品を、動かす時に入れる設定",
      {
        "pnpm-workspace.yaml":
          "minimumReleaseAge: 10080\nverifyDepsBeforeRun: install\n",
      },
    ],
    ["npm の設定のファイル", { ".npmrc": "" }],
    ["入れ方を書き換えるファイル", { ".pnpmfile.cjs": "" }],
    ["package.json の pnpm の設定", { "package.json": '{"pnpm":{}}' }],
    ["別のフォルダのロックファイル", { "tools/pnpm-lock.yaml": "" }],
    ["npm のロックファイル", { "package-lock.json": "" }],
    ["yarn のロックファイル", { "tools/yarn.lock": "" }],
    ["ロックファイルの無い部品", { "tools/package.json": manifest }],
  ])("%s と、部品が増えなくても見つける", (_, files) => {
    expect(problems(files)).toHaveLength(1);
  });
});

describe("報告", () => {
  const good = {
    id: "part@1.0.0",
    judged: { ...any(part, info()), ...judgeDirect(part, info(), entry, now) },
  };
  const bad = {
    id: "bad@1.0.0",
    judged: any(part, info({ meta: { license: "GPL-3.0" } })),
  };

  it("すべて満たす時と、満たさない時で、結果の行が変わる", () => {
    const text = reportText({
      title: "題",
      direct: [good],
      others: [],
      fresh: ["part"],
    });
    expect(text).toContain("**結果**：すべて満たす");
    expect(text).toContain("**新しく加わった部品**：1件（part）");
    // 部品を外しただけの時は、版の更新と書かない
    const removal = reportText({
      title: "題",
      direct: [],
      others: [],
      removed: ["old"],
    });
    expect(removal).toContain("**新しく加わった部品**：無い\n");
    expect(removal).toContain("**無くなった部品**：1件（old）");
    const failing = reportText({ title: "題", direct: [good], others: [bad] });
    expect(failing).toContain("**結果**：1件が満たさないか、確かめられない");
    expect(failing).toContain('- bad@1.0.0：ライセンスを満たさない。"GPL-3.0"');
  });

  it("Slack の短い形は、結果と満たさないものまでを残し、部品ごとの表はリンクにする", () => {
    const text = reportText({ title: "題", direct: [good], others: [bad] });
    const short = shortReport(text, "https://github.com/goataka/kynt-ai");
    expect(short).toContain("bad@1.0.0：ライセンス");
    expect(short).not.toContain("| 基準 |");
    expect(short).toContain("](https://github.com/goataka/kynt-ai)");
  });
});
