// PRごとに1ファイルで書く、作業記録と使用量の記録の追記（docs/changes/）の読み方。kynt-ai とこのリポジトリの両方が使う
// 同じファイルの同じ所に行を足すと、1件マージするたびに残りのPRが衝突するため、PRごとのファイルに分けている（kynt-ai の #510、#515）
// リリースノートの追記と、追記を集める道具は kynt-ai の scripts/changes.mjs にある
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const changesDir = "docs/changes";
export const workLogPath = "docs/records/work-log.md";
export const usageLogPath = "docs/records/usage-log.md";

/** 追記のファイルの種類。名前の終わりで分ける */
export function kindOfChangeFile(path) {
  if (!path.startsWith(`${changesDir}/`) || !path.endsWith(".md")) return;
  const name = path.slice(changesDir.length + 1);
  if (name.includes("/") || name === "README.md") return;
  if (name.endsWith(".work-log.md")) return "work-log";
  if (name.endsWith(".usage-log.md")) return "usage-log";
  return "release";
}

/** 作業記録と使用量の記録の追記。記録だけのファイルとして扱い、レビューのやり直しを求めない */
export const isRecordOnlyChangeFile = (path) =>
  ["work-log", "usage-log"].includes(kindOfChangeFile(path));

/** 作業記録の追記を、日付ごとの行にする */
export function workLogEntries(text) {
  const entries = [];
  let date;
  for (const line of text.split(/\r?\n/)) {
    const heading = /^## (\d{4}-\d{2}-\d{2})/.exec(line);
    if (heading) [, date] = heading;
    else if (date && /^- \d{1,2}:\d{2} /.test(line))
      entries.push({ date, line });
  }
  return entries;
}

/** PRごとの追記の、ブランチを表す印。集める時と日次レポートで、PR の番号を引くのに使う */
export const branchMark = "ブランチ ";

/** 追記のファイル名から、ブランチの名前（/ を - にしたもの）を返す */
export const branchOfChangeFile = (path) =>
  path.replace(/^.*\//, "").replace(/\.usage-log\.md$/, "");

/** PR の欄が空の行に、ブランチの印を入れる */
export function markBranch(row, branch) {
  const cells = row.split("|");
  if (cells.length > 9 && ["", "-"].includes(cells[8].trim()))
    cells[8] = ` ${branchMark}${branch} `;
  return cells.join("|");
}

export const usageRows = (text) =>
  text.split(/\r?\n/).filter((l) => /^\| \d{4}-\d{2}-\d{2} \|/.test(l));

/** 集めない行：1行目の見出し、空行、表の見出しと区切り */
const isFrameLine = (line, index) =>
  line.trim() === "" ||
  (index === 0 && line.startsWith("# ")) ||
  /^\| 日付 \|/.test(line) ||
  /^\|( ?-+ ?\|)+\s*$/.test(line);

/** 作業記録と使用量の記録の追記で、集める時に読めず消えてしまう行を探す */
export function logChangeProblems(kind, text) {
  const lines = text.split(/\r?\n/);
  const problems = [];
  if (kind === "work-log") {
    let date;
    lines.forEach((line, index) => {
      if (isFrameLine(line, index)) return;
      const heading = /^## \d{4}-\d{2}-\d{2}$/.test(line);
      if (heading) date = line;
      else if (!date || !/^- \d{1,2}:\d{2} /.test(line))
        problems.push(
          `${index + 1} 行目が読めません。「## 年-月-日」の見出しと、その後の「- 時:分 」で始まる行だけにしてください：${line.slice(0, 60)}`,
        );
    });
    if (workLogEntries(text).length === 0)
      problems.push(
        "読める行がありません。「## 年-月-日」の見出しの後に「- 時:分 …」の行を書いてください",
      );
  } else if (kind === "usage-log") {
    lines.forEach((line, index) => {
      if (isFrameLine(line, index)) return;
      if (usageRows(line).length === 0)
        problems.push(
          `${index + 1} 行目が読めません。「| 年-月-日 | 開始 | …」の表の行だけにしてください：${line.slice(0, 60)}`,
        );
    });
    if (usageRows(text).length === 0)
      problems.push(
        "読める行がありません。「| 年-月-日 | 開始 | …」の表の行を書いてください",
      );
  }
  return problems;
}

/** 追記のうち、集めた後に元のファイルに残るはずの行（見出しと表の見出しを除くすべて） */
export const collectedLines = (kind, text) =>
  text
    .split(/\r?\n/)
    .filter((line, index) => !isFrameLine(line, index))
    .filter((line) => kind !== "work-log" || !/^## /.test(line));

/** 追記のファイルの一覧（名前の順） */
export function changeFiles(dir = changesDir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((name) => join(dir, name).replace(/\\/g, "/"))
    .filter((path) => kindOfChangeFile(path))
    .sort();
}
