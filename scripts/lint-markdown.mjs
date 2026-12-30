// 文書（Markdown）の書式を調べる。決まりは markdownlint、設定は .markdownlint.jsonc
// 使い方：node scripts/lint-markdown.mjs（リポジトリの文書すべて）
//         node scripts/lint-markdown.mjs --fix ファイル…（自動で直せる所を直し、残りを出す）
// markdownlint-cli を使わないわけ：調べるファイルを選ぶだけのために、20個の部品が付いてきて、その1つに脆弱性が知らされた（GHSA-p9q2-3w37-w9wr）。選ぶのは git に任せる
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { isMain } from "./is-main.mjs";

/** Agent.md への入口だけの1行のファイル */
const ignored = new Set(["CLAUDE.md"]);

/** 調べるファイル。名前が無ければ、git が知っているか、これから足す文書のすべて（node_modules や dist は .gitignore で外れる） */
export function markdownFiles(names, listed) {
  return (names.length > 0 ? names : listed).filter(
    (file) => file.endsWith(".md") && !ignored.has(basename(file)),
  );
}

/** 設定を読む。書いてよい注釈は、1行まるごとの「//」だけ。ほかの形は JSON として読めずに止まる */
export const parseSettings = (text) =>
  JSON.parse(
    text.replaceAll(/^\s*\/\/.*$/gm, "").replaceAll(/,(\s*[}\]])/g, "$1"),
  );

/** 1ファイルを調べ、直せる所を直した中身と、残った誤りを返す */
export function lintText({ lint, applyFixes }, { text, config, fix }) {
  const errorsOf = (content) => lint({ strings: { content }, config }).content;
  if (!fix) return { text, errors: errorsOf(text) };
  const fixed = applyFixes(text, errorsOf(text));
  return { text: fixed, errors: errorsOf(fixed) };
}

export const lineOf = (file, error) =>
  `${file}:${error.lineNumber} ${error.ruleNames[0]} ${error.ruleDescription}${error.errorDetail ? `（${error.errorDetail}）` : ""}`;

/** markdownlint は、使う側のリポジトリに入っているものを使う。このスクリプトは kynt-ai の node_modules の中からも動く */
export async function loadMarkdownlint(directory = process.cwd()) {
  const { resolve } = createRequire(join(directory, "package.json"));
  const from = (name) => import(pathToFileURL(resolve(name)).href);
  const { applyFixes } = await from("markdownlint");
  const { lint } = await from("markdownlint/sync");
  return { applyFixes, lint };
}

async function main() {
  const args = process.argv.slice(2);
  const fix = args.includes("--fix");
  const listed = execFileSync(
    "git",
    ["ls-files", "-co", "--exclude-standard", "-z", "*.md"],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter(Boolean);
  const files = markdownFiles(
    args.filter((arg) => arg !== "--fix"),
    listed,
  );
  // 場所や探し方を誤って1つも調べなかった時に、成功に見せない。コミットの前の確かめは、CLAUDE.md だけを渡すことがある
  if (files.length === 0 && !fix) {
    console.error("調べる文書がありません");
    process.exitCode = 1;
    return;
  }
  const library = await loadMarkdownlint();
  const config = parseSettings(readFileSync(".markdownlint.jsonc", "utf8"));
  let failed = 0;
  for (const file of files) {
    const before = readFileSync(file, "utf8");
    const { text, errors } = lintText(library, { text: before, config, fix });
    if (text !== before) writeFileSync(file, text);
    for (const error of errors) console.error(lineOf(file, error));
    failed += errors.length;
  }
  console.log(`文書の書式の誤りは ${failed}件です（${files.length} ファイル）`);
  if (failed > 0) process.exitCode = 1;
}

if (isMain(import.meta.url)) await main();
