import { describe, expect, it } from "vitest";
import {
  addUsageRow,
  branchPlan,
  hasRecord,
  addWorkLogRow,
  japanNow,
  landProblems,
  lastRecordRun,
  needsScriptTests,
  noteProblems,
  open,
  pullsToTake,
  setupFilesIn,
  withGuard,
  withReviewStep,
  startInputs,
  startNumberProblem,
} from "./pr.mjs";

describe("出す前に動かす試験", () => {
  it("文書だけの変更でない時は、scripts の試験を全部動かす（RT-46）", () => {
    expect(
      needsScriptTests(["docs/a.md", "scripts/release-criteria.mjs"]),
    ).toBe(true);
    expect(needsScriptTests(["package.json"])).toBe(true);
    // 画面のコードを見る試験もある（kynt-ai の #706）
    expect(needsScriptTests(["docs/a.md", "src/ui/App.tsx"])).toBe(true);
    expect(needsScriptTests(["docs/scripts.md", ""])).toBe(false);
  });
});

const base = { branch: "chore/x", date: "2026-12-29", time: "20:10" };
const work = { ...base, role: "開発", record: "道具を作った" };
const usage = {
  ...base,
  role: "開発",
  work: "道具を作る",
  calls: "9",
  start: "19:50:00",
};

const review = (result, commit = "abcdef1", over = {}) => ({
  id: 7,
  author_association: "COLLABORATOR",
  state: "COMMENTED",
  body: `## レビューの記録\n\n- 役割：レビュー\n- レビューしたセッション：session_b\n- 見たコミット：${commit}\n- 結果：${result}`,
  ...over,
});
const pull = {
  state: "open",
  base: { ref: "main" },
  head: { sha: "abcdef1234567890" },
};

describe("記録の行を足す", () => {
  it("日本の日付と時刻にする", () => {
    expect(japanNow(Date.parse("2026-12-29T15:05:00Z"))).toEqual({
      date: "2026-12-30",
      time: "00:05",
    });
  });

  it("見出しと行を足し、同じ文は2行にせず、日が変われば見出しを足す", () => {
    const first = addWorkLogRow("", work);
    expect(first).toBe(
      "# 作業記録の追記（chore/x）\n\n## 2026-12-29\n\n- 20:10 AI、開発：道具を作った\n",
    );
    expect(addWorkLogRow(first, { ...work, time: "20:20" })).toBe(first);
    const next = addWorkLogRow(first, {
      ...work,
      date: "2026-12-30",
      record: "直した",
    });
    expect(next.startsWith(first)).toBe(true);
    expect(next).toContain("\n## 2026-12-30\n\n- 20:10 AI、開発：直した\n");
  });

  it("使用量の始まりはメモの時刻で、前の行の終わりでは埋めない。終わりより後にはしない", () => {
    const first = addUsageRow("", usage);
    expect(first).toContain(
      "| 2026-12-29 | 19:50 | 20:10 | 道具を作る | 開発 |",
    );
    const second = addUsageRow(first, {
      ...usage,
      time: "23:30",
      start: "23:20",
    });
    expect(second.startsWith(first)).toBe(true);
    expect(second).toContain("| 2026-12-29 | 23:20 | 23:30 | 道具を作る |");
    expect(addUsageRow("", { ...usage, start: "21:00" })).toContain(
      "| 20:10 | 20:10 |",
    );
  });

  it("2回目からは、今回の始まりと、前と違う記録の文が要る", () => {
    const fields = new Map(
      ["題名", "種類", "セッション", "作業", "着手"].map((k) => [k, "x"]),
    )
      .set("記録", "道具を作った")
      .set("回数", "3");
    expect(noteProblems(fields)).toEqual([]);
    const logs = {
      work: addWorkLogRow("", work),
      usage: addUsageRow("", usage),
    };
    expect(noteProblems(fields, logs).join()).toMatch(/開始.*前と同じ/);
    fields.set("開始", "23:20").set("記録", "指摘を直した");
    expect(noteProblems(fields, logs)).toEqual([]);
  });

  it("今より先の時刻を、記録の文と、始めた時刻に書いていれば止める（kynt-ai の #687）", () => {
    const today = { date: "2026-12-30" };
    const fields = new Map(
      ["題名", "種類", "セッション", "作業"].map((k) => [k, "x"]),
    )
      .set("回数", "3")
      .set("記録", "19:02 の push で落ちた")
      .set("開始", "19:05");
    expect(noteProblems(fields, { ...today, time: "18:56" })).toEqual([
      expect.stringContaining("今（18:56）より先の時刻があります（19:02）"),
      expect.stringContaining("「開始：19:05」が、今（18:56）より先です"),
    ]);
    fields.set("記録", "18:56 の push で落ちた").set("開始", "18:50");
    expect(noteProblems(fields, { ...today, time: "18:56" })).toEqual([]);
    // 形の違う時刻は、使用量の記録で今の時刻に置き換わるので、止める
    for (const start of ["9:05", "約19:05", "2026-12-30 19:05"])
      expect(
        noteProblems(new Map(fields).set("開始", start), {
          ...today,
          time: "19:21",
        }),
      ).toEqual([expect.stringContaining("2桁ずつの時刻")]);
    // 日をまたいだ作業
    fields.set("記録", "指摘を直した").set("開始", "23:50");
    expect(noteProblems(fields, { ...today, time: "00:10" })).toEqual([]);
  });

  it("メモに足りない欄と、数字でない回数を挙げる", () => {
    const fields = new Map([
      ["題名", "a"],
      ["種類", "設定"],
      ["セッション", "s"],
      ["記録", "b"],
      ["回数", "約5"],
    ]);
    expect(noteProblems(fields)).toEqual([
      "メモに「作業：」がありません",
      "メモの「回数：」は数字だけにします",
      "メモに「着手：」か「開始：」がありません",
    ]);
  });

  it("着手の知らせが要るPRは、S13 が無ければコミットの前に止める", () => {
    const fields = new Map([
      ["題名", "a"],
      ["種類", "文書"],
      ["セッション", "s"],
      ["記録", "b"],
      ["作業", "c"],
      ["回数", "5"],
      ["開始", "23:37"],
    ]);
    const page = { files: ["docs/a.md", "public/about/index.html"] };
    expect(noteProblems(fields, page)).toEqual([
      expect.stringContaining("pr:start"),
    ]);
    // 「着手：」は作業を始めた時刻で、知らせた印ではない
    const timed = new Map(fields).set("着手", "23:30");
    expect(noteProblems(timed, page)).toHaveLength(1);
    expect(noteProblems(fields, { files: ["docs/a.md"] })).toEqual([]);
    expect(noteProblems(new Map(fields).set("種類", "不具合"))).toHaveLength(1);
    fields.set("S13", "2026-12-29 23:33 に Slack へ知らせた");
    expect(noteProblems(fields, page)).toEqual([]);
  });

  it("S13 が書いてあっても、通らない中身なら、コミットの前に止める（kynt-ai の D-088）", () => {
    const at = "2026-12-30T01:46:00Z";
    const run = (sentAt) => ({
      path: ".github/workflows/notice.yml",
      event: "workflow_dispatch",
      head_branch: "main",
      conclusion: "success",
      sentAt,
    });
    const runs = {
      1: run("2026-12-30T01:40:00Z"),
      2: run("2026-12-30T01:47:45Z"),
    };
    const problems = (s13) =>
      noteProblems(
        new Map([
          ["題名", "a"],
          ["種類", "不具合、設定"],
          ["セッション", "s"],
          ["記録", "b"],
          ["作業", "c"],
          ["回数", "5"],
          ["開始", "10:40"],
          ["S13", s13],
        ]),
        { files: [], firstCommitAt: at, startRunOf: (id) => runs[id] },
      );
    const url = (id) => `https://github.com/goataka/kynt-ai/actions/runs/${id}`;
    expect(problems(url(1))).toEqual([]);
    expect(problems("対象外（src/ を変えない）")[0]).toContain(
      "対象外にできません",
    );
    expect(problems(url(2))[0]).toContain("より後です");
    expect(problems(url(3))[0]).toContain("読めません");
    // 漏れは、決まった形で書いてあれば出せる。通すかはレビューの役が見る
    expect(problems("漏れ：忘れた")[0]).toContain("書いてありません");
    expect(
      problems(
        "漏れ：理由は依頼の作業だから。10:46 に気づき、10:47 に知らせた。再発防止は機械の確かめ。例外とする",
      ),
    ).toEqual([]);
  });
});

it("同じ文の記録があるかを見る。本文だけを直した時に、記録の行を足すかを決める", () => {
  const log = "## 2026-12-29\n\n- 21:00 AI、開発：直した\n";
  expect(hasRecord(log, "直した")).toBe(true);
  expect(hasRecord(log, "本文の誤りを直した")).toBe(false);
  expect(hasRecord("", "直した")).toBe(false);
});

describe("部品がロックファイルと違う時に止まる守り", () => {
  it("手で外す設定を付けて動かしても、環境から消す", () => {
    expect(
      withGuard({
        PATH: "/bin",
        pnpm_config_verify_deps_before_run: "false",
        npm_config_verify_deps_before_run: "false",
        PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN: "warn",
        npm_config_user_agent: "pnpm",
      }),
    ).toEqual({ PATH: "/bin", npm_config_user_agent: "pnpm" });
  });

  it("PRを出す時は、ほかの何よりも先に消す", () => {
    expect(open.toString()).toMatch(
      /^function open\(noteFile\) \{\s*withGuard\(process\.env\);/,
    );
  });
});

describe("着手の知らせの引数", () => {
  it("番号だけか、3つの文だけを送る", () => {
    expect(startInputs(["新-97"])).toEqual({
      problems: [],
      inputs: { number: "新-97" },
    });
    expect(startInputs(["表を直す", "人事の担当", "読めない"])).toEqual({
      problems: [],
      inputs: { title: "表を直す", who: "人事の担当", reason: "読めない" },
    });
  });

  it.each([
    [["表を直す", "人事の担当", "読めない", "--help"]],
    [["新-97", "--help"]],
    [["--help"]],
    [["新-97", "人事の担当", "読めない"]],
    [["表を直す", "人事の担当"]],
    [["表を直す", "", "読めない"]],
    [["表を直す", "人事の担当", "読めない", "もう1つ"]],
    [[]],
  ])("送る前に止める：%j", (args) => {
    expect(startInputs(args)).toEqual({
      problems: [expect.stringContaining("送っていません")],
    });
  });
});

describe("番号だけの着手の知らせ", () => {
  const priorities = [
    "| 要件 | 内容 | 点数 |",
    "| --- | --- | --- |",
    "| 新-9 | 表を見る | 12 |",
    "| 新-97 | 新-88 の続き | 10 |",
  ].join("\n");

  it("main の候補の表にある番号は送れる。番号の無い知らせは、表を見ない", () => {
    expect(startNumberProblem("新-97", priorities)).toBeUndefined();
    expect(startNumberProblem(undefined, "")).toBeUndefined();
  });

  it("表に行の無い番号は、送る前に止めて、代わりの出し方を言う（kynt-ai の D-100）", () => {
    // 文の中に出てくるだけの番号や、頭が同じ別の番号では通さない
    for (const number of ["新-88", "新-95"]) {
      const problem = startNumberProblem(number, priorities);
      expect(problem).toContain(`${number} の行は、まだ main`);
      expect(problem).toContain("3つで知らせます");
    }
    expect(startNumberProblem("新-9", priorities)).toBeUndefined();
    expect(
      startNumberProblem("新-9", priorities.replace("| 新-9 |", "| 新-90 |")),
    ).toBeTruthy();
  });

  it("いちばん後ろの行が「内容」の列の無い表にある番号は、知らせを作れないので止める（kynt-ai の D-100）", () => {
    const more = [
      priorities,
      "",
      "| 要件 | 法令の根拠 | 利用者像と課題 |",
      "| --- | --- | --- |",
      "| K-08 | 労働基準法第109条 | 複数の人で同じデータを使う |",
      "| 新-9 | なし | 人事・労務 |",
    ].join("\n");
    for (const number of ["K-08", "新-9"])
      expect(startNumberProblem(number, more)).toContain("「内容」の列");
    expect(startNumberProblem("新-97", more)).toBeUndefined();
    expect(
      startNumberProblem("新-97", priorities.replace("新-88 の続き", " ")),
    ).toBeTruthy();
  });
});

describe("メモの「枝」", () => {
  it("書いた枝でない所にいる時は、新しいブランチを作る。変更が残っていれば止まる", () => {
    const plan = (current, dirty = false) =>
      branchPlan({ wanted: "chore/a", current, dirty });
    expect(plan("")).toEqual({ make: true });
    expect(plan("docs/old")).toEqual({ make: true });
    expect(plan("docs/old", true).problem).toContain("docs/old");
    expect(plan("chore/a", true)).toEqual({ make: false });
    expect(branchPlan({ current: "docs/old", dirty: true })).toEqual({
      make: false,
    });
  });
});

describe("マージの前の確かめ", () => {
  it("最後のレビューが、今の先頭を見た「問題なし」の時だけ進む", () => {
    expect(landProblems({ pull, reviews: [review("問題なし")] })).toEqual([]);
  });

  it.each([
    ["レビューが無い", [], "レビューの記録がありません"],
    [
      "後から差し戻された",
      [review("問題なし"), review("直してほしい")],
      "直してほしい",
    ],
    ["前のコミットを見た", [review("問題なし", "1234567")], "違います"],
    [
      "取り消されたレビュー",
      [review("問題なし", "abcdef1", { state: "DISMISSED" })],
      "ありません",
    ],
    [
      "外の人のレビュー",
      [review("問題なし", "abcdef1", { author_association: "NONE" })],
      "ありません",
    ],
  ])("%s時は止まる", (_, reviews, message) => {
    expect(landProblems({ pull, reviews }).join()).toContain(message);
  });

  it("確かめの仕組みを変えたPRは、レビューの記録にその行が無ければ、下書きを外す前に止まる", () => {
    const files = [
      { filename: "scripts/check-limits.mjs", patch: "+a" },
      { filename: "docs/a.md", patch: "+a" },
    ];
    const setupChanged = setupFilesIn("goataka/kynt-ai", files);
    expect(setupChanged).toEqual(["scripts/check-limits.mjs"]);
    const ok = review("問題なし");
    const found = (body) =>
      landProblems({ pull, reviews: [{ ...ok, body }], setupChanged }).join();
    expect(found(ok.body)).toContain("- 確かめの変更：緩んでいない");
    // 前の記録にだけ行があっても、最後の記録に無ければ止まる
    const withLine = `${ok.body}\n- 確かめの変更：緩んでいない`;
    expect(found(withLine)).toBe("");
    expect(
      landProblems({
        pull,
        reviews: [{ ...ok, body: withLine }, ok],
        setupChanged,
      }).join(),
    ).toContain("- 確かめの変更：緩んでいない");
    // 変えていないPRには求めない
    expect(landProblems({ pull, reviews: [ok] })).toEqual([]);
  });

  it("main と重なっている時は、確かめを待たずに止まる", () => {
    const at = (mergeable_state) =>
      landProblems({
        pull: { ...pull, mergeable_state },
        reviews: [review("問題なし")],
      }).join();
    expect(at("dirty")).toContain("main と重なっています");
    // 確かめの途中（blocked）と計算の前（unknown）は、今までどおり待つ
    expect(at("blocked")).toBe("");
    expect(at("unknown")).toBe("");
  });

  const words = (state, association, login, at) => ({
    id: 9,
    user: { login },
    author_association: association,
    state,
    body: "これは入れないで",
    submitted_at: at,
  });
  const ok = {
    ...review("問題なし"),
    user: { login: "goabot" },
    submitted_at: "2026-12-29T10:00:00Z",
  };
  const later = "2026-12-29T11:00:00Z";
  const earlier = "2026-12-29T09:00:00Z";

  it.each([
    ["オーナーの変更の求め", ["CHANGES_REQUESTED", "OWNER", "goataka", later]],
    [
      "前に付いた変更の求め",
      ["CHANGES_REQUESTED", "OWNER", "goataka", earlier],
    ],
    [
      "共同作業者の変更の求め",
      ["CHANGES_REQUESTED", "COLLABORATOR", "x", later],
    ],
    ["記録の後のオーナーのコメント", ["COMMENTED", "OWNER", "goataka", later]],
  ])("%sがあれば止まり、本文を出す", (_, args) => {
    const added = words(...args);
    const reviews = [ok, added].sort((a, b) =>
      a.submitted_at.localeCompare(b.submitted_at),
    );
    expect(landProblems({ pull, reviews }).join()).toContain(
      "これは入れないで",
    );
  });

  it("記録の後にオーナーが会話の欄に書いた時も止まる。前のものと、ほかの人のものでは止まらない", () => {
    const comment = (author_association, created_at) => ({
      id: 3,
      author_association,
      created_at,
      body: "入れないで",
    });
    const found = (c) =>
      landProblems({ pull, reviews: [ok], comments: [c] }).join();
    expect(found(comment("OWNER", later))).toContain("入れないで");
    expect(found(comment("OWNER", earlier))).toBe("");
    expect(found(comment("COLLABORATOR", later))).toBe("");
  });

  it("取り消された求め、後で承認に変えた求め、外の人の求め、記録の前のコメントでは止まらない", () => {
    const passes = [
      [words("DISMISSED", "OWNER", "goataka", later)],
      [
        words("CHANGES_REQUESTED", "OWNER", "goataka", earlier),
        words("APPROVED", "OWNER", "goataka", later),
      ],
      [words("CHANGES_REQUESTED", "NONE", "y", later)],
      [words("COMMENTED", "OWNER", "goataka", earlier)],
    ];
    for (const added of passes) {
      const reviews = [ok, ...added].sort((a, b) =>
        a.submitted_at.localeCompare(b.submitted_at),
      );
      expect(landProblems({ pull, reviews })).toEqual([]);
    }
  });

  it("リリースPRと、閉じたPRは入れない", () => {
    const found = landProblems({
      pull: { ...pull, state: "closed", base: { ref: "release" } },
      reviews: [review("問題なし")],
    });
    expect(found).toHaveLength(2);
  });

  it("S10 を番号の順の所に入れ、やり直しても1行だけにする", () => {
    const body = "- [x] S7 a：b\r\n- [x] S13 c：d\r\n\r\n作ったセッション：x";
    const step = { id: 7, session: "session_b", commit: "abcdef1234" };
    const once = withReviewStep(body, step);
    expect(once.split("\n").map((l) => l.slice(6, 9))).toEqual([
      "S7 ",
      "S10",
      "S13",
      "",
      "ョン：",
    ]);
    expect(withReviewStep(once, step)).toBe(once);
    expect(withReviewStep("- [x] S7 a：b\n\n終わり", step)).toMatch(
      /^- \[x\] S7 a：b\n- \[x\] S10 .*\n\n終わり$/,
    );
  });

  it("下書きの間の飛ばされた実行と、下書きを外す前の実行は見ない", () => {
    const run = (run_number, created_at, conclusion) => ({
      name: "PRの記録",
      run_number,
      created_at,
      conclusion,
    });
    const since = "2026-12-29T10:00:00Z";
    const old = run(1, "2026-12-29T09:00:00Z", "success");
    const skipped = run(3, "2026-12-29T10:00:02Z", "skipped");
    expect(lastRecordRun([old, skipped], since)).toBeUndefined();
    const real = run(2, "2026-12-29T10:00:01Z", null);
    expect(lastRecordRun([old, skipped, real], since)).toBe(real);
  });
});

it("「取り込む」のPRの番号は、決まった形だけを読む", () => {
  expect(pullsToTake("#587")).toEqual([587]);
  expect(pullsToTake("#1、#22")).toEqual([1, 22]);
  expect(pullsToTake("写真")).toBeUndefined();
  expect(pullsToTake("#1 --force")).toBeUndefined();
});
