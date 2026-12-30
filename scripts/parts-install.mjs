// 作業場所に部品を入れる。入れてよいと機械で確かめられた時だけ入れ、入れた後に、ロックファイルに無い部品が残っていないかも見る
// 使い方：部品を入れるリポジトリの中で、node （kynt-ai-team の場所）/scripts/parts-install.mjs [workspace-tools]
//   入れずに、残っている部品だけを見る時は、--check を付ける
// 入れてよいのは、次のどちらかの時（docs/parts-criteria.md の「足す時の手順」）
// - main で判定を済ませた部品だけの時（kynt-ai の reports ブランチの parts/state.json にあるコミットと比べる）
// - 増えた部品が、このコミットの CI の check で判定を通った時
// わけ：判定で外すと決めた部品が、外すPRの入る前の main から作業場所に入り、動いた（kynt-ai の D-088、2026-12-30）
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execMaxBuffer } from "./exec-buffer.mjs";
import { isMain } from "./is-main.mjs";
import {
  changedParts,
  ledgerPath,
  ledgerProblems,
  lockfiles,
  parseLockfile,
  readParts,
  settingProblems,
} from "./parts.mjs";

/**
 * 入れてはいけない理由。無ければ入れてよい
 * now は手元、judged は main で判定を済ませたコミットの readParts の結果。checked は、このコミットの CI の check が通ったか
 */
export function installProblems({
  now,
  judged,
  hasLedger,
  settings,
  changed,
  checked,
}) {
  if (!hasLedger)
    return [
      `台帳（${ledgerPath}）がありません。判定の前の版なので、main を取り込んでから入れます`,
    ];
  const problems = [
    ...settings,
    ...now.problems,
    ...ledgerProblems(now.ledger, [...now.direct.keys()]),
  ];
  const { added } = changedParts(judged.parts, now.parts);
  if (added.length === 0) return problems;
  const names = added.map((p) => `${p.name}@${p.version}`).join("、");
  if (changed.length > 0)
    problems.push(
      `${changed.join("、")} が、コミットと違います。push して CI の判定を通してから入れます（まだ判定の無い部品：${names}）`,
    );
  else if (!checked)
    problems.push(
      `このコミットの CI の check が通っていません。通ってから入れます（まだ判定の無い部品：${names}）`,
    );
  return problems;
}

/** node_modules/.pnpm のフォルダの名前のうち、ロックファイルに無い部品のもの */
export function leftovers(folders, parts) {
  const known = new Set(parts.map((p) => `${p.name}@${p.version}`));
  // npm の外から取る部品は、フォルダの名前が取り先になるので、名前だけで比べる
  const tarballs = new Set(parts.filter((p) => p.tarball).map((p) => p.name));
  return folders
    .map((folder) => /^(@?[^@]+)@([^_(]+)/.exec(folder))
    .filter(Boolean)
    .map(([, name, version]) => ({ name: name.replace("+", "/"), version }))
    .filter(
      ({ name, version }) =>
        !known.has(`${name}@${version}`) && !tarballs.has(name),
    )
    .map(({ name, version }) => `${name}@${version}`);
}

/**
 * 作業場所に残っている、ロックファイルに無い部品
 * judgedLock(場所) は、判定を済ませたもう1つのロックファイルの中身。版を上げるPRの初めの push では、前の版の部品がまだ作業場所にある
 */
export function installedLeftovers(
  dirs = [".", "workspace-tools"],
  judgedLock = () => "",
) {
  return dirs.flatMap((dir) => {
    const store = join(dir, "node_modules", ".pnpm");
    const lock = join(dir, "pnpm-lock.yaml");
    if (!existsSync(store) || !existsSync(lock)) return [];
    return leftovers(
      readdirSync(store),
      [readFileSync(lock, "utf8"), judgedLock(lock)]
        .filter((text) => text !== "")
        .flatMap((text) => parseLockfile(text).parts),
    );
  });
}

const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    encoding: "utf8",
    maxBuffer: execMaxBuffer,
    ...options,
  });

/** GitHub の上で、そのコミットの CI の check が通ったか。まだ push していないコミットは GitHub に無く、判定も受けていないので、通っていないと数える */
export function checkPassed(
  repo,
  commit,
  read = (path) =>
    run("gh", ["api", path], { stdio: ["ignore", "pipe", "ignore"] }),
) {
  try {
    const { check_runs: runs } = JSON.parse(
      read(
        `repos/goataka/${repo}/commits/${commit}/check-runs?check_name=check&per_page=1`,
      ),
    );
    return runs[0]?.conclusion === "success";
  } catch {
    return false;
  }
}

/** main で部品の判定を済ませた、いちばん新しいコミット。手元に無ければ取ってくる */
export function judgedCommit(repo) {
  const state = JSON.parse(
    run("gh", [
      "api",
      "repos/goataka/kynt-ai/contents/parts/state.json?ref=reports",
      "-H",
      "Accept: application/vnd.github.raw+json",
    ]),
  );
  const commit = state[repo];
  try {
    run("git", ["cat-file", "-e", `${commit}^{commit}`], { stdio: "ignore" });
  } catch {
    run("git", ["fetch", "-q", "origin", commit]);
  }
  return commit;
}

/**
 * 版を上げるPRの初めの push で、判定を済ませた前の版の部品のまま確かめてよいか
 * 使えるのは、まだ入れられない新しい版がある時だけ。外すだけのPRは、CI を待たずに入れ直せるので、残っていれば止める
 * 直に選んだ部品を外すPRにも使わない。基準を満たさないので外す部品が、動いたままになる（kynt-ai の D-088）。「報告を済ませた」は「すべて満たした」ではない
 * gone は、版が替わるのでなく、名前ごと無くなる部品
 */
export function oldPartsUsable({ now, judged }) {
  const { added, removed } = changedParts(judged.parts, now.parts);
  const dropped = [...judged.direct.keys()].filter((n) => !now.direct.has(n));
  return { usable: added.length > 0 && dropped.length === 0, gone: removed };
}

/**
 * npx が、作業場所に無い部品を npm から自分で取ってきて動かすのを止める。取ってくる版はロックファイルと関わらず、判定も通らない
 * 根拠：2026-12-30 18:36、部品を入れる前の場所で npx vitest を動かし、判定していない版の部品が6つ、置かれて動いた
 * リポジトリの .npmrc は部品の確かめ（parts.mjs）で禁じているので、作業場所の npm の設定に書く
 */
export function stopNpxFetch(env = process.env) {
  const npm = (...args) =>
    execFileSync("npm", ["config", ...args], {
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
      maxBuffer: execMaxBuffer,
    }).trim();
  npm("set", "yes=false", "--location=user");
  // 前に取ってきた部品が置き場に残っていると、設定の後も、それを動かす。npx が自分で作る場所で、ほかには使わない
  rmSync(join(npm("get", "cache"), "_npx"), { recursive: true, force: true });
}

function problemsHere() {
  const git = (...args) => run("git", args).trim();
  const repo = /goataka\/(kynt-ai(?:-team)?)(?:\.git)?$/.exec(
    git("remote", "get-url", "origin"),
  )?.[1];
  if (!repo) return ["kynt-ai か kynt-ai-team の中で動かします"];
  const commit = judgedCommit(repo);
  const files = [...lockfiles, ledgerPath].filter((f) => existsSync(f));
  return installProblems({
    now: readParts(),
    judged: readParts(commit),
    hasLedger: existsSync(ledgerPath),
    settings: settingProblems(
      // 追跡していない .npmrc なども効くので、git に入れていないものも見る
      git("ls-files", "-co", "--exclude-standard").split("\n").filter(Boolean),
      (path) => readFileSync(path, "utf8"),
    ),
    changed: git("diff", "--name-only", "HEAD", "--", ...files)
      .split("\n")
      .filter(Boolean),
    checked: checkPassed(repo, git("rev-parse", "HEAD")),
  });
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const stop = (problems) => {
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  };
  const dir = args.find((a) => !a.startsWith("--")) ?? ".";
  if (![".", "workspace-tools"].includes(dir))
    stop(["場所は、何も書かないか workspace-tools のどちらかです"]);
  if (!args.includes("--check")) {
    // 部品を入れられずに止まる時も効くよう、先に行う
    stopNpxFetch();
    const problems = problemsHere();
    if (problems.length > 0)
      stop([
        ...problems,
        "main に入れたばかりの部品なのに「まだ判定の無い部品」と出る時は、判定済みの記録が古い（kynt-ai-team は3時間ごと）。kynt-ai のワークフロー「部品の報告」を手で動かしてから、もう一度動かします。守りの設定を手で外して進めません",
      ]);
    const install = () =>
      run(
        "pnpm",
        ["--dir", dir, "install", "--frozen-lockfile", "--ignore-scripts"],
        { stdio: "inherit" },
      );
    install();
    // pnpm は、使わなくなった部品をしばらく残す。残っていたら、部品の置き場所を作り直す
    if (installedLeftovers([dir]).length > 0) {
      rmSync(join(dir, "node_modules"), { recursive: true });
      install();
    }
  }
  const left = installedLeftovers();
  if (left.length > 0)
    stop([`ロックファイルに無い部品が残っています：${left.join("、")}`]);
  console.log("作業場所の部品は、どれもロックファイルにあります");
}
