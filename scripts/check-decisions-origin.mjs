// kynt-ai から写す意思決定の記録が、元のファイルと一字も違わないことを確かめる
// 使い方：node scripts/check-decisions-origin.mjs <kynt-ai を取り出した場所>
//         node scripts/check-decisions-origin.mjs --write <kynt-ai を取り出した場所>（一覧を作る。移す前に1回だけ使う）
// 見ること：一覧（docs/records/decisions-origin.sha256）の SHA-256 が kynt-ai の元のファイルと同じで、抜けが無い。写したものがあれば、全部そろい、一覧と同じ
// わけ：オーナーの言葉（2026-12-12）「過去の決定済みの記録を変更してはダメです。」と、答え（2026-12-29 19:55）「統制はteamに。」の両方を守る
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execMaxBuffer } from "./exec-buffer.mjs";

export const decisionsDir = "docs/records/decisions";
export const originPath = "docs/records/decisions-origin.sha256";
/** 移す記録の最後の番号。0055 からは、はじめからこのリポジトリに置く */
export const lastNumber = 54;

/** フォルダの中の、移す記録の名前と SHA-256。フォルダが無ければ空 */
export function hashesIn(dir) {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(
    readdirSync(dir)
      .filter((name) => /^\d{4}-.+\.md$/.test(name))
      .filter((name) => Number(name.slice(0, 4)) <= lastNumber)
      .sort()
      .map((name) => [
        name,
        createHash("sha256")
          .update(readFileSync(join(dir, name)))
          .digest("hex"),
      ]),
  );
}

const differences = (listed, found, where) => [
  ...Object.keys(listed)
    .filter((name) => !(name in found))
    .map((name) => `${where}に ${name} がありません`),
  ...Object.keys(found)
    .filter((name) => !(name in listed))
    .map((name) => `一覧に ${name} がありません（${where}にはある）`),
  ...Object.keys(listed)
    .filter((name) => name in found && listed[name] !== found[name])
    .map((name) => `${where}の ${name} が、一覧の SHA-256 と違います`),
];

/** 一覧の文。sha256sum と同じ「SHA-256、空白2つ、名前」の行。名前を先に書くと、秘密の検出が名前の中の語で鍵と見間違える */
export const listText = (commit, hashes) =>
  [
    `# goataka/kynt-ai の ${commit} の ${decisionsDir} から作った`,
    ...Object.entries(hashes).map(([name, hash]) => `${hash}  ${name}`),
    "",
  ].join("\n");

/** 一覧の文を読む。読めない行があれば止める。黙って抜けないように */
export function parseList(text) {
  const listed = {};
  for (const line of text.split("\n")) {
    if (line === "" || line.startsWith("#")) continue;
    const [, hash, name] = /^([0-9a-f]{64}) {2}(\S+)$/.exec(line) ?? [];
    if (!hash || name in listed)
      throw new Error(`一覧に読めない行か、重なる行があります：${line}`);
    listed[name] = hash;
  }
  return listed;
}

/** listed は一覧、original は kynt-ai の元のファイル、copied はここに写したもの */
export function originProblems({ listed, original, copied }) {
  return [
    ...(Object.keys(listed).length === 0 ? ["一覧が空です"] : []),
    ...differences(listed, original, "kynt-ai の元の場所"),
    // まだ1つも写していない間は、写しは見ない。1つでもあれば、全部そろっていることを求める
    ...(Object.keys(copied).length === 0
      ? []
      : differences(listed, copied, "このリポジトリ")),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = process.argv[2] === "--write";
  const kyntAi = process.argv[write ? 3 : 2];
  if (!kyntAi) {
    console.error("使い方は、このファイルの先頭にあります");
    process.exit(2);
  }
  const original = hashesIn(join(kyntAi, decisionsDir));
  if (write) {
    const commit = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: kyntAi,
      encoding: "utf8",
      maxBuffer: execMaxBuffer,
    }).trim();
    writeFileSync(originPath, listText(commit, original));
  }
  const listed = parseList(readFileSync(originPath, "utf8"));
  const copied = hashesIn(decisionsDir);
  const problems = originProblems({ listed, original, copied });
  if (problems.length > 0) {
    console.error(
      `写した意思決定の記録の確かめで、違いが見つかりました：\n${problems.map((p) => `- ${p}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(
    `意思決定の記録 ${Object.keys(listed).length}件の一覧は、kynt-ai の元のファイルと同じ。写しは ${Object.keys(copied).length}件`,
  );
}
