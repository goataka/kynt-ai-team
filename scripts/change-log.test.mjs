import { describe, expect, it } from "vitest";
import {
  collectedLines,
  isRecordOnlyChangeFile,
  kindOfChangeFile,
  logChangeProblems,
  usageRows,
} from "./change-log.mjs";
import { isRecordOnlyFile, missingRecordFiles } from "./check-pr-record.mjs";

describe("PRごとの追記（docs/changes/）", () => {
  it("名前の終わりで、リリース、作業記録、使用量の記録を分け、README と下のフォルダは追記に数えない", () => {
    expect(kindOfChangeFile("docs/changes/feat-a.md")).toBe("release");
    expect(kindOfChangeFile("docs/changes/feat-a.work-log.md")).toBe(
      "work-log",
    );
    expect(kindOfChangeFile("docs/changes/feat-a.usage-log.md")).toBe(
      "usage-log",
    );
    expect(kindOfChangeFile("docs/changes/README.md")).toBeUndefined();
    expect(kindOfChangeFile("docs/changes/x/a.md")).toBeUndefined();
    expect(kindOfChangeFile("docs/release-notes.md")).toBeUndefined();
    expect(isRecordOnlyChangeFile("docs/changes/feat-a.work-log.md")).toBe(
      true,
    );
    expect(isRecordOnlyChangeFile("docs/changes/feat-a.md")).toBe(false);
  });

  it("使用量の記録の追記から、表の行だけを読む", () => {
    expect(
      usageRows(
        "| 日 | 始め |\n| --- | --- |\n| 2026-12-25 | 14:00 | 14:10 | 作業 |\n",
      ),
    ).toEqual(["| 2026-12-25 | 14:00 | 14:10 | 作業 |"]);
  });

  it("作業記録と使用量の記録は、元のファイルか追記のどちらかに行があればよく、追記は記録だけのファイルに数える", () => {
    expect(
      missingRecordFiles([
        "docs/changes/feat-a.work-log.md",
        "docs/changes/feat-a.usage-log.md",
      ]),
    ).toEqual([]);
    expect(missingRecordFiles(["docs/records/work-log.md"])).toEqual([
      "docs/records/usage-log.md",
    ]);
    expect(isRecordOnlyFile("docs/changes/feat-a.usage-log.md")).toBe(true);
    expect(isRecordOnlyFile("docs/changes/feat-a.md")).toBe(false);
  });
  describe("作業記録と使用量の記録の追記の形", () => {
    const usageHead =
      "# 使用量\n\n| 日付 | 開始 | 終了 |\n| --- | --- | --- |\n";

    it("見出しと時刻の行だけの作業記録の追記と、表の行だけの使用量の追記は通る", () => {
      expect(
        logChangeProblems(
          "work-log",
          "# 追記\n\n## 2026-12-25\n\n- 14:28 AI、開発：した\n",
        ),
      ).toEqual([]);
      expect(
        logChangeProblems(
          "usage-log",
          `${usageHead}| 2026-12-25 | 14:25 | 14:28 |\n`,
        ),
      ).toEqual([]);
    });

    it("日付の見出しの無い作業記録の追記を落とす", () => {
      const problems = logChangeProblems(
        "work-log",
        "# 追記\n\n- 14:28 AI、開発：した\n",
      );
      expect(problems[0]).toMatch(/3 行目が読めません/);
      expect(problems.at(-1)).toMatch(/読める行がありません/);
    });

    it("時刻の形が違う行を落とす", () => {
      for (const line of ["-  14:28 した", "- 1428 した", "14:28 した"])
        expect(
          logChangeProblems(
            "work-log",
            `## 2026-12-25\n\n- 09:00 前\n${line}\n`,
          ),
        ).toEqual([expect.stringMatching(/4 行目が読めません/)]);
    });

    it("読めない使用量の行と、読める行が無い追記を落とす", () => {
      expect(
        logChangeProblems(
          "usage-log",
          `${usageHead}| 2026/12/25 | 14:25 | 14:28 |\n`,
        ),
      ).toEqual([
        expect.stringMatching(/5 行目が読めません/),
        expect.stringMatching(/読める行がありません/),
      ]);
      expect(logChangeProblems("usage-log", usageHead)).toEqual([
        expect.stringMatching(/読める行がありません/),
      ]);
    });

    it("消した追記の確かめには、見出しと表の見出しを除くすべての行を使う", () => {
      expect(
        collectedLines(
          "work-log",
          "# 追記\n\n## 2026-12-25\n\n- 14:28 した\n- 1428 形違い\n",
        ),
      ).toEqual(["- 14:28 した", "- 1428 形違い"]);
      expect(
        collectedLines("usage-log", `${usageHead}| 2026/12/25 | 14:25 |\n`),
      ).toEqual(["| 2026/12/25 | 14:25 |"]);
    });
  });
});
