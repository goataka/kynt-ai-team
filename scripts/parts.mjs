// 使ってよい部品かを、docs/parts-criteria.md の11の基準で判定する
// 使い方：node scripts/parts.mjs check [--base コミット]（基準を満たさない部品があれば落ちる。--base があれば、そこから増えたか版の変わった部品だけを判定する）
//         node scripts/parts.mjs report --base コミット | --all（判定の結果を Markdown で出す。落ちない。増えた部品が無ければ何も出さない）
// npm の公式の置き場所、npm のダウンロードの数、GitHub の公開の API を読むだけ。部品は入れず、動かさない
// 出どころ：オーナーの指示（2026-12-30 09:30）「使ってよい部品かの判断基準を明記にして判定して下さい。後日監査します。新規追加時にレポートは上がるように自動化して。」
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { execMaxBuffer } from "./exec-buffer.mjs";
import { isMain } from "./is-main.mjs";

/** 部品の一覧（固定した版）を読む場所と、直に選んだ部品の台帳 */
export const lockfiles = ["pnpm-lock.yaml", "workspace-tools/pnpm-lock.yaml"];
export const ledgerPath = "docs/parts/ledger.json";

const day = 24 * 60 * 60 * 1000;
export const minAgeDays = 7;
export const minWeeklyDownloads = 10_000;
export const maintainedYears = 2;

/** どこで使ってもよいライセンス */
export const openLicenses = [
  "MIT",
  "MIT-0",
  "ISC",
  "0BSD",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "PSF-2.0",
  "Python-2.0",
  "Unlicense",
  "CC0-1.0",
  "CC-BY-4.0",
];
/** 開発と確かめだけで使い、公開する画面に入れない時だけ使ってよいライセンス */
export const devOnlyLicenses = ["MPL-2.0", "Artistic-2.0"];

/** 自分たちのリポジトリ。npm の公式の置き場所の代わりに、main に入ったコミットを固定して使う */
const ownTarball =
  /^https:\/\/codeload\.github\.com\/goataka\/kynt-ai-team\/tar\.gz\/[0-9a-f]{40}$/;

export const criteria = [
  "配布元",
  "固定",
  "脆弱性",
  "ライセンス",
  "日数",
  "スクリプト",
  "用途",
  "本物",
  "保守",
  "送信",
  "費用",
];

const ok = (note = "") => ({ result: "満たす", note });
const ng = (note) => ({ result: "満たさない", note });
const unknown = (note) => ({ result: "確かめられない", note });

/** pnpm のロックファイルから、入る部品と、直に選んだ部品を読む。1つのファイルに、pnpm そのものの分と部品の分の2つの表がある */
export function parseLockfile(text) {
  const parts = new Map();
  const direct = new Map();
  for (const doc of text.split(/^---$/m)) {
    const section = (name) =>
      new RegExp(`^${name}:\\n((?:(?: .*)?\\n)*)`, "m").exec(`${doc}\n`)?.[1] ??
      "";
    let current;
    for (const line of section("packages").split("\n")) {
      const head = /^ {2}'?((?:@[^/']+\/)?[^@']+)@(.+?)'?:$/.exec(line);
      if (head) {
        current = { name: head[1], version: head[2] };
        parts.set(`${current.name}@${current.version}`, current);
      }
      const body = /^ {4}resolution: \{(.*)\}$/.exec(line)?.[1];
      if (body && current) {
        current.integrity = /integrity: ([^,\s}]+)/.exec(body)?.[1];
        current.tarball = /tarball: ([^,\s}]+)/.exec(body)?.[1];
      }
    }
    let kind;
    let name;
    for (const line of section("importers").split("\n")) {
      kind = /^ {4}(\w+):/.exec(line)?.[1] ?? kind;
      name = /^ {6}'?([^':]+)'?:$/.exec(line)?.[1] ?? name;
      const version = /^ {8}version: '?([^\s'(]+)/.exec(line)?.[1];
      if (version && name)
        direct.set(name, {
          version,
          shipped: kind === "dependencies",
        });
    }
  }
  return { parts: [...parts.values()], direct };
}

/** 公開する画面に入る部品の名前。dependencies と、その先の依存 */
export function shippedNames(text) {
  const { direct } = parseLockfile(text);
  const snapshots = text.slice(text.lastIndexOf("\nsnapshots:"));
  const deps = new Map();
  let name;
  let inDeps = false;
  for (const line of snapshots.split("\n")) {
    const head = /^ {2}'?((?:@[^/']+\/)?[^@']+)@[^']*'?:/.exec(line);
    if (head) name = head[1];
    if (/^ {4}\S/.test(line))
      inDeps = /^ {4}(dependencies|optionalDependencies):/.test(line);
    const dep = inDeps && /^ {6}'?([^':]+)'?: /.exec(line)?.[1];
    if (name && dep) deps.set(name, [...(deps.get(name) ?? []), dep]);
  }
  const found = new Set();
  const visit = (n) => {
    if (found.has(n)) return;
    found.add(n);
    for (const d of deps.get(n) ?? []) visit(d);
  };
  for (const [n, d] of direct) if (d.shipped) visit(n);
  return found;
}

/** ライセンスの書き方（「(MIT OR Apache-2.0)」や昔の { type } の形）を読んで、使ってよいか */
export function licenseAllowed(license, shipped) {
  const text = Array.isArray(license)
    ? license.map((l) => l.type ?? l).join(" OR ")
    : (license?.type ?? license);
  if (typeof text !== "string") return false;
  const allowed = shipped
    ? openLicenses
    : [...openLicenses, ...devOnlyLicenses];
  return text
    .replaceAll(/[()]/g, "")
    .split(/ OR /)
    .some((choice) =>
      choice.split(/ AND /).every((l) => allowed.includes(l.trim())),
    );
}

/** リポジトリの URL を「owner/name」（小文字）にそろえる。GitHub でなければ undefined */
export const githubRepo = (url) =>
  /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#].*)?$/i
    .exec(url ?? "")?.[1]
    .toLowerCase();

const daysSince = (time, now) => Math.floor((now - Date.parse(time)) / day);

/** 推移的な依存も含めて、すべての部品に当てる基準（1から6） */
export function judgeAny(part, info, { shipped, allowsScripts, now }) {
  const own = part.tarball && ownTarball.test(part.tarball);
  if (own)
    return {
      配布元: ok("kynt-ai-team の main のコミット"),
      固定: part.integrity ? ok() : ng("改ざんを見つける値が無い"),
      脆弱性: ok("自分たちのもの"),
      ライセンス: ok("自分たちのもの"),
      日数: ok("レビューを通ったものだけを固定する"),
      スクリプト: allowsScripts ? ng("動かす設定になっている") : ok(),
    };
  const meta = info.versions?.[part.version];
  const judged = {
    配布元: part.tarball ? ng(`npm の外：${part.tarball}`) : ok("npm"),
    固定: /^sha512-/.test(part.integrity ?? "")
      ? ok()
      : ng("改ざんを見つける値（sha512）が無い"),
    スクリプト: allowsScripts ? ng("動かす設定になっている") : ok(),
  };
  const advisories = info.advisories;
  judged.脆弱性 = !advisories
    ? unknown("npm の脆弱性の一覧を読めない")
    : advisories.length > 0
      ? ng(advisories.map((a) => `${a.severity}：${a.title}`).join("、"))
      : ok();
  if (!meta) {
    judged.ライセンス = unknown("npm の記録を読めない");
    judged.日数 = unknown("npm の記録を読めない");
    return judged;
  }
  const license = meta.license ?? meta.licenses;
  judged.ライセンス = licenseAllowed(license, shipped)
    ? ok(typeof license === "string" ? license : "")
    : ng(`${JSON.stringify(license) ?? "書いていない"}`);
  const age = daysSince(info.time?.[part.version], now);
  judged.日数 = Number.isNaN(age)
    ? unknown("公開した日が分からない")
    : age >= minAgeDays
      ? ok(`${age}日`)
      : ng(`公開から${age}日`);
  return judged;
}

/** 台帳に人が読む根拠として書く欄。空なら満たさない */
const written = (value) =>
  typeof value === "string" && value.trim().length >= 5
    ? ok(value.trim())
    : ng("台帳に書いていない");

/** 直に選んだ部品だけに当てる基準（7から11） */
export function judgeDirect(part, info, entry, now) {
  if (!entry)
    return Object.fromEntries(
      criteria.slice(6).map((name) => [name, ng("台帳に無い")]),
    );
  const judged = {
    用途: written(entry.purpose),
    送信: written(entry.sends),
    費用: written(entry.cost),
  };
  if (part.tarball && ownTarball.test(part.tarball))
    return {
      ...judged,
      本物: ok("自分たちのもの"),
      保守: ok("自分たちのもの"),
    };
  const source = githubRepo(entry.source);
  const meta = info.versions?.[part.version];
  const listed = githubRepo(meta?.repository?.url ?? meta?.repository);
  const firstAge = daysSince(info.time?.created, now);
  if (!meta) judged.本物 = unknown("npm の記録を読めない");
  else if (!source) judged.本物 = ng("台帳に公式のリポジトリが無い");
  else if (listed !== source)
    judged.本物 = ng(
      `npm に書いてあるリポジトリ（${listed ?? "無い"}）が、台帳と違う`,
    );
  else if (info.builtFrom)
    judged.本物 =
      info.builtFrom === source
        ? ok("公式のリポジトリで作られた証明がある")
        : ng(`証明のリポジトリ（${info.builtFrom}）が、台帳と違う`);
  else if (info.downloads === undefined)
    judged.本物 = unknown("証明が無く、ダウンロードの数を読めない");
  else
    judged.本物 =
      info.downloads >= minWeeklyDownloads && firstAge >= 365
        ? ok(
            `週${info.downloads.toLocaleString("en-US")}回、初めの公開から${Math.floor(firstAge / 365)}年`,
          )
        : ng(
            `証明が無く、週${info.downloads.toLocaleString("en-US")}回、初めの公開から${firstAge}日`,
          );
  judged.保守 = maintenance(
    { deprecated: meta?.deprecated, publishedAt: latestTime(info) },
    info.repository,
    now,
  );
  return judged;
}

const latestTime = (info) => info.time?.[info["dist-tags"]?.latest];

function maintenance({ deprecated, publishedAt }, repository, now) {
  if (deprecated) return ng(`使わないよう案内されている：${deprecated}`);
  if (repository?.archived) return ng("リポジトリの開発が終わっている");
  const last = [publishedAt, repository?.pushed_at]
    .filter(Boolean)
    .sort()
    .at(-1);
  if (!last || !repository) return unknown("リポジトリの様子を読めない");
  return now - Date.parse(last) <= maintainedYears * 365 * day
    ? ok(`最後の動き ${last.slice(0, 10)}`)
    : ng(`最後の動きが ${last.slice(0, 10)}`);
}

/** npm の外の道具（公式のリポジトリのリリースから取る、1つのファイル）。台帳の binaries に、版、URL、sha256 と一緒に書く */
export function judgeBinary(entry, info, now) {
  const source = githubRepo(entry.source);
  const official = `https://github.com/${source}/releases/download/`;
  const license = info.repository?.license?.spdx_id;
  const age = daysSince(info.release?.published_at, now);
  return {
    配布元:
      source && entry.url?.toLowerCase().startsWith(official)
        ? ok("公式のリポジトリのリリース")
        : ng("公式のリポジトリのリリースではない"),
    固定: /^[0-9a-f]{64}$/.test(entry.sha256 ?? "")
      ? ok("sha256")
      : ng("sha256 が無い"),
    脆弱性: !info.advisories
      ? unknown("GitHub の脆弱性の一覧を読めない")
      : info.advisories.length > 0
        ? ng(info.advisories.map((a) => a.summary).join("、"))
        : ok(),
    ライセンス: !license
      ? unknown("リポジトリのライセンスを読めない")
      : licenseAllowed(license, false)
        ? ok(license)
        : ng(license),
    日数: Number.isNaN(age)
      ? unknown("公開した日が分からない")
      : age >= minAgeDays
        ? ok(`${age}日`)
        : ng(`公開から${age}日`),
    スクリプト: ok("入れる時に動くものは無い"),
    用途: written(entry.purpose),
    本物: source
      ? ok("公式のリポジトリのリリース")
      : ng("公式のリポジトリが無い"),
    保守: maintenance(
      { publishedAt: info.release?.published_at },
      info.repository,
      now,
    ),
    送信: written(entry.sends),
    費用: written(entry.cost),
  };
}

const failed = (judged) =>
  Object.entries(judged).filter(([, j]) => j.result !== "満たす");

const listed = (names) =>
  `${names.slice(0, 12).join("、")}${names.length > 12 ? ` ほか${names.length - 12}件` : ""}`;

/** 判定の結果を Markdown にする。direct と others は { id, judged }。others は推移的な依存 */
export function reportText({
  title,
  direct,
  others,
  fresh = [],
  removed = [],
}) {
  const bad = [...direct, ...others].filter((p) => failed(p.judged).length > 0);
  const cell = (j) =>
    !j
      ? "-"
      : `${j.result}${j.note ? `（${j.note.replaceAll("|", "／")}）` : ""}`;
  return [
    `## ${title}`,
    "",
    `- **結果**：${bad.length === 0 ? "すべて満たす" : `${bad.length}件が満たさないか、確かめられない`}`,
    ...(fresh.length > 0
      ? [`- **新しく加わった部品**：${fresh.length}件（${listed(fresh)}）`]
      : ["- **新しく加わった部品**：無い（版の更新だけ）"]),
    `- **判定したうち、直に選んだ部品**：${direct.length}件${direct.length > 0 ? `（${direct.map((p) => p.id).join("、")}）` : ""}`,
    `- **判定したうち、それが使う部品**：${others.length}件`,
    ...(removed.length > 0
      ? [`- **無くなった部品**：${removed.length}件（${listed(removed)}）`]
      : []),
    ...(bad.length > 0
      ? [
          "",
          "### 満たさないか、確かめられないもの",
          "",
          ...bad.flatMap((p) =>
            failed(p.judged).map(
              ([name, j]) => `- ${p.id}：${name}を${j.result}。${j.note}`,
            ),
          ),
        ]
      : []),
    ...direct.flatMap((p) => [
      "",
      `### ${p.id}`,
      "",
      "| 基準 | 結果と根拠 |",
      "| --- | --- |",
      ...criteria.map(
        (name, i) => `| ${i + 1} ${name} | ${cell(p.judged[name])} |`,
      ),
    ]),
    ...(others.length > 0
      ? [
          "",
          "### それが使う部品（基準1から6）",
          "",
          "| 部品 | ライセンス | 公開からの日数 | 結果 |",
          "| --- | --- | --- | --- |",
          ...others.map(
            (p) =>
              `| ${p.id} | ${p.judged.ライセンス.note || p.judged.ライセンス.result} | ${p.judged.日数.note || p.judged.日数.result} | ${failed(p.judged).length === 0 ? "すべて満たす" : "上のとおり"} |`,
          ),
        ]
      : []),
    "",
  ].join("\n");
}

/** Slack で読むための短い形。判定の結果と、直に選んだ部品ごとの1行だけ */
export function shortReport(text, url) {
  const [head] = text.split(/^### (?!満たさない)/m);
  return `${head.trimEnd()}\n\n[部品ごとの判定と根拠](${url})\n`;
}

/** 前と今の部品の差。added は判定するもの（新しく加わったものと、版の変わったもの）、fresh は新しく加わった名前 */
export function changedParts(before, now) {
  const ids = (parts) => new Set(parts.map((p) => `${p.name}@${p.version}`));
  const old = ids(before);
  const next = new Set(now.map((p) => p.name));
  const names = new Set(before.map((p) => p.name));
  // 自分たちのリポジトリの固定を替えただけの時は、増えた部品に数えない（替えるPRには、確かめを緩めていないかのレビューが要る）
  const repinned = (p) => ownTarball.test(p.tarball ?? "") && names.has(p.name);
  return {
    added: now.filter(
      (p) => !old.has(`${p.name}@${p.version}`) && !repinned(p),
    ),
    fresh: [...next].filter((name) => !names.has(name)),
    removed: [...names].filter((name) => !next.has(name)),
  };
}

/** 台帳と、直に選んだ部品の過不足 */
export function ledgerProblems(ledger, directNames) {
  const names = ledger.parts.map((p) => p.name);
  return [
    ...directNames
      .filter((n) => !names.includes(n))
      .map((n) => `${n} が台帳（${ledgerPath}）にありません`),
    ...names
      .filter((n) => !directNames.includes(n))
      .map((n) => `台帳の ${n} は、使っていません。外します`),
    ...names
      .filter((n, i) => names.indexOf(n) !== i)
      .map((n) => `台帳に ${n} が2つあります`),
  ];
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** 読めない時は間を空けて3回まで試し、だめなら undefined（確かめられない、になる） */
async function read(url, options) {
  for (let i = 0; i < 3; i += 1) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return await response.json();
      if (response.status === 404) return undefined;
    } catch {
      // 下で間を空けて試し直す
    }
    if (i < 2) await pause(2000 * (i + 1));
  }
  return undefined;
}

const registry = "https://registry.npmjs.org";
const github = (path) =>
  read(`https://api.github.com/${path}`, {
    headers: process.env.GH_TOKEN
      ? { authorization: `Bearer ${process.env.GH_TOKEN}` }
      : {},
  });

/** npm の証明（provenance）に書いてある、作られた元のリポジトリ。無ければ undefined */
async function builtFrom(name, version) {
  const found = await read(
    `${registry}/-/npm/v1/attestations/${name.replace("/", "%2f")}@${version}`,
  );
  for (const { bundle } of found?.attestations ?? []) {
    const payload = JSON.parse(
      Buffer.from(bundle.dsseEnvelope.payload, "base64").toString(),
    );
    const repository =
      payload.predicate?.buildDefinition?.externalParameters?.workflow
        ?.repository;
    if (repository) return githubRepo(repository);
  }
  return undefined;
}

/** 20件ずつ並べて動かす */
async function eachOf(items, work) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 20 }, async () => {
      for (let item = queue.pop(); item; item = queue.pop()) await work(item);
    }),
  );
}

/** 深刻度が高い（high、critical）、その版に当たる脆弱性。読めなければ undefined */
async function advisoriesOf(parts) {
  const body = {};
  for (const { name, version } of parts) (body[name] ??= []).push(version);
  const found = await read(`${registry}/-/npm/v1/security/advisories/bulk`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (
    found &&
    ((name) =>
      (found[name] ?? []).filter((a) =>
        ["high", "critical"].includes(a.severity),
      ))
  );
}

const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: execMaxBuffer,
    stdio: ["ignore", "pipe", "ignore"],
  });

/** コミットの中のファイル。無ければ空 */
function at(commit, path) {
  if (!commit) return existsSync(path) ? readFileSync(path, "utf8") : "";
  try {
    return git("show", `${commit}:${path}`);
  } catch {
    // コミットそのものが無い時は、増えた部品を「全部」と取り違えないよう止める
    git("cat-file", "-e", `${commit}^{commit}`);
    return "";
  }
}

/** そのコミット（無ければ手元）の、全部の部品、直に選んだ部品、画面に入る部品、台帳 */
export function readParts(commit) {
  const all = new Map();
  const direct = new Map();
  const shipped = new Set();
  for (const path of lockfiles) {
    const text = at(commit, path);
    if (!text) continue;
    const lock = parseLockfile(text);
    for (const p of lock.parts) all.set(`${p.name}@${p.version}`, p);
    for (const [name, { version }] of lock.direct)
      direct.set(name, (direct.get(name) ?? new Set()).add(version));
    for (const name of shippedNames(text)) shipped.add(name);
  }
  const ledger = JSON.parse(at(commit, ledgerPath) || '{"parts":[]}');
  return {
    parts: [...all.values()],
    direct,
    shipped,
    ledger: { binaries: [], ...ledger },
  };
}

/** 入れる時のスクリプトを動かす設定があるか。pnpm は、名前を書いた部品だけを動かす */
export const allowsScripts = (workspace, manifest) =>
  /^(onlyBuiltDependencies|allowBuilds|dangerouslyAllowAllBuilds):/m.test(
    workspace,
  ) || Boolean(manifest.pnpm?.onlyBuiltDependencies?.length);

async function judge(now, targets, binaries) {
  const scripts = allowsScripts(
    [
      at(undefined, "pnpm-workspace.yaml"),
      at(undefined, "workspace-tools/pnpm-workspace.yaml"),
    ].join("\n"),
    JSON.parse(at(undefined, "package.json") || "{}"),
  );
  const isDirect = (p) =>
    now.direct.has(p.name) &&
    (now.direct.get(p.name).has(p.version) || Boolean(p.tarball));
  const npm = targets.filter((p) => !p.tarball);
  const advisories = npm.length > 0 ? await advisoriesOf(npm) : () => [];
  const at_ = Date.now();
  const direct = [];
  const others = [];
  await eachOf(targets, async (part) => {
    const info = part.tarball
      ? {}
      : ((await read(`${registry}/${part.name.replace("/", "%2f")}`)) ?? {});
    info.advisories = advisories?.(part.name);
    const id = part.tarball ? part.name : `${part.name}@${part.version}`;
    const judged = judgeAny(part, info, {
      shipped: now.shipped.has(part.name),
      allowsScripts: scripts,
      now: at_,
    });
    if (!isDirect(part)) {
      others.push({ id, judged });
      return;
    }
    const entry = now.ledger.parts.find((p) => p.name === part.name);
    if (!part.tarball && entry) {
      info.builtFrom = await builtFrom(part.name, part.version);
      if (!info.builtFrom)
        info.downloads = (
          await read(
            `https://api.npmjs.org/downloads/point/last-week/${part.name}`,
          )
        )?.downloads;
      const source = githubRepo(entry.source);
      if (source) info.repository = await github(`repos/${source}`);
    }
    direct.push({
      id,
      judged: { ...judged, ...judgeDirect(part, info, entry, at_) },
    });
  });
  for (const entry of binaries) {
    const source = githubRepo(entry.source);
    const tag = /\/releases\/download\/([^/]+)\//.exec(entry.url ?? "")?.[1];
    const info = {
      repository: await github(`repos/${source}`),
      release: await github(`repos/${source}/releases/tags/${tag}`),
      advisories: await github(
        `advisories?affects=${encodeURIComponent(`github.com/${source}@${entry.version}`)}&severity=high`,
      ),
    };
    direct.push({
      id: `${entry.name}@${entry.version}`,
      judged: judgeBinary(entry, info, at_),
    });
  }
  const byId = (a, b) => a.id.localeCompare(b.id);
  return { direct: direct.sort(byId), others: others.sort(byId) };
}

if (isMain(import.meta.url)) {
  const [, , command, ...args] = process.argv;
  const base = args[args.indexOf("--base") + 1];
  const fromBase = args.includes("--base");
  if (!["check", "report"].includes(command) || (fromBase && !base)) {
    console.error("使い方は scripts/parts.mjs の頭にあります");
    process.exit(2);
  }
  const now = readParts();
  const problems = ledgerProblems(now.ledger, [...now.direct.keys()]);
  const old = fromBase
    ? readParts(base)
    : { parts: [], ledger: { parts: [], binaries: [] } };
  const { added, fresh, removed } = changedParts(old.parts, now.parts);
  const same = (a, b) => a.sha256 === b.sha256 && a.url === b.url;
  const binaries = now.ledger.binaries.filter(
    (b) => !old.ledger.binaries.some((o) => same(o, b)),
  );
  if (added.length + removed.length + binaries.length === 0) {
    if (command === "check") console.log("増えた部品はありません");
  } else {
    const judged = await judge(now, added, binaries);
    const text = reportText({
      title: args.includes("--title")
        ? args[args.indexOf("--title") + 1]
        : `部品の判定：${fromBase ? "増えたか版の変わった部品" : "すべての部品"}`,
      ...judged,
      fresh: [...fresh, ...binaries.map((b) => b.name)],
      removed,
    });
    console.log(text);
    if (
      [...judged.direct, ...judged.others].some(
        (p) => failed(p.judged).length > 0,
      )
    )
      problems.push("基準を満たさないか、確かめられない部品があります");
  }
  if (command === "check" && problems.length > 0) {
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
}
