import { describe, expect, it } from "vitest";
import {
  aheadTextLines,
  blameTimes,
  futureUsageLogLines,
  futureWorkLogLines,
  jstToEpoch,
  missingHeadingLines,
  timesAheadInText,
} from "./check-record-times.mjs";

const now = jstToEpoch("2026-12-16", "12:44");
const work = "# 作業記録\n\n## 2026-12-16\n\n- 12:05 AI、開発：前からある行\n";
const usage =
  "| 日付 | 始め | 終わり | 作業 |\n|---|---|---|---|\n| 2026-12-16 | 11:45 | 12:10 | 前からある行 |\n";

describe("D-012 記録の時刻が書いた時より先になっていないか", () => {
  it("D-012 作業記録で足した行の時刻が、コミットより2分を超えて先なら見つける", () => {
    const after = `${work}- 12:40 AI、開発：今の行\n- 13:25 AI、開発：先の行\n`;
    expect(futureWorkLogLines(work, after, now).map((p) => p.text)).toEqual([
      "- 13:25 AI、開発：先の行",
    ]);
  });

  it("D-012 2分以内の差と、元からある行は見逃す", () => {
    const after = `${work}- 12:46 AI、開発：時計の小さな差\n`;
    expect(futureWorkLogLines(work, after, now)).toEqual([]);
    const later = jstToEpoch("2026-12-16", "11:00");
    expect(futureWorkLogLines(work, work, later)).toEqual([]);
  });

  it("D-012 使用量の記録は終わりの時刻で見て、日をまたいだ行は次の日とみる", () => {
    const after = `${usage}| 2026-12-16 | 12:35 | 12:55 | 先の行 |\n| 2026-12-15 | 23:56 | 00:15 | 日をまたいだ行 |\n`;
    expect(futureUsageLogLines(usage, after, now).map((p) => p.text)).toEqual([
      "| 2026-12-16 | 12:35 | 12:55 | 先の行 |",
    ]);
  });

  it("D-012 main を取り込んで新しい日の節に入った前の日の行も見つける", () => {
    const nextMorning = jstToEpoch("2026-12-16", "08:28");
    expect(
      futureWorkLogLines(
        work,
        `${work}- 23:33 AI、開発：前の夜の作業\n`,
        nextMorning,
      ).map((p) => p.text),
    ).toEqual(["- 23:33 AI、開発：前の夜の作業"]);
  });

  it("RT-09 3分先の行は見つける（05:04 と書いて 05:00 にコミットした誤り）", () => {
    const after = `${work}- 12:47 AI、開発：3分先の行\n`;
    expect(futureWorkLogLines(work, after, now).map((p) => p.text)).toEqual([
      "- 12:47 AI、開発：3分先の行",
    ]);
  });

  it("RT-09 行ごとに、その行を足したコミットの時刻と比べる。後のコミットの時刻で見逃さない", () => {
    const after = `${work}- 12:40 AI、開発：先に足した行\n- 13:30 AI、開発：後で足した行\n`;
    const lineTimes = (line) =>
      line === 6 ? now : jstToEpoch("2026-12-16", "13:30");
    expect(futureWorkLogLines(work, after, lineTimes)).toEqual([]);
    const tooLate = `${work}- 13:00 AI、開発：先に足した、先の時刻の行\n- 13:30 AI、開発：後で足した行\n`;
    expect(
      futureWorkLogLines(work, tooLate, lineTimes).map((p) => p.text),
    ).toEqual(["- 13:00 AI、開発：先に足した、先の時刻の行"]);
  });

  it("RT-09 git blame の出力から、行ごとのコミットの時刻を読む", () => {
    const a = "a".repeat(40);
    const b = "b".repeat(40);
    const porcelain = [
      `${a} 1 1 1`,
      "committer-time 100",
      "\tline1",
      `${b} 1 2 1`,
      "committer-time 200",
      "\tline2",
      `${a} 2 3`,
      "\tline3",
    ].join("\n");
    const times = blameTimes(porcelain);
    expect([times[1], times[2], times[3]]).toEqual([100000, 200000, 100000]);
  });

  it("D-056 日付が変わった後の行を、その日の見出しを足さずに前の日の節に書くと見つける", () => {
    const committed = jstToEpoch("2026-12-17", "05:01");
    const after = `${work}- 23:50 AI、開発：前の夜の行\n- 05:00 AI、開発：次の日の朝の行\n`;
    expect(
      missingHeadingLines(work, after, committed).map((p) => p.text),
    ).toEqual(["- 05:00 AI、開発：次の日の朝の行"]);
  });

  it("D-056 その日の見出しの下に書いた行は見逃す", () => {
    const committed = jstToEpoch("2026-12-17", "05:01");
    const after = `${work}- 23:50 AI、開発：前の夜の行\n\n## 2026-12-17\n\n- 05:00 AI、開発：次の日の朝の行\n`;
    expect(missingHeadingLines(work, after, committed)).toEqual([]);
  });
});

describe("文の中の時刻が、その行の時刻より先になっていないか（kynt-ai の #687）", () => {
  it.each([
    ["19:02 の push で、試験が落ちていた", "18:56", ["19:02"]],
    ["守り（#28）は 19:09 にマージした", "19:00", ["19:09"]],
    // 同じ時刻、前の時刻、時計の小さな差
    [
      "18:56 の push（58a99e6）で落ちた。10:55 にも同じことがあった",
      "18:56",
      [],
    ],
    ["18:58 にマージした", "18:56", []],
    // ほかの日の時刻。日付の後に続く時刻も同じ日とみる
    ["12/29 23:36 の知らせと、12-23 23:29 の指示", "07:12", []],
    ["2026-12-15 15:09、15:19、23:27 の実行を読んだ", "09:00", []],
    ["12月29日 15:01 に再開した", "13:59", []],
    // 日付は、文が変わると続かない
    ["12/29 の分を見た。19:09 に直した", "19:00", ["19:09"]],
    // その行と同じ日の日付は、ほかの日と見ない（#30 のレビュー）
    ["2026-12-30 19:02 の push で落ちた", "18:56", ["19:02"]],
    [
      "12/30 19:02、12-30 19:03、12月30日 19:04",
      "18:56",
      ["19:02", "19:03", "19:04"],
    ],
    ["12/29 23:36 の知らせを、12/30 19:02 に見た", "18:56", ["19:02"]],
    // 「」の中の「。」では、文を切らない
    [
      "オーナーの指示（12-23 23:29）「来ています。見て。」で、9件（23:28）を読んだ",
      "00:52",
      [],
    ],
    // 4桁の年の付いた日付は、後ろの文字によらず日付と見る
    ["2026-12-29（23:36）と、2026-12-29から23:40 まで", "18:56", []],
    ["2026-12-30（23:36）", "18:56", ["23:36"]],
    // これからのこと、時間の長さ、訂正
    ["次の区切りは 22:00 の予定", "19:00", []],
    ["実労働 166:30 と 24:00 を足した", "09:00", []],
    ["AI、開発：訂正。前の 13:25 の行は誤り", "12:54", []],
  ])("%s（%s の行）", (text, time, expected) => {
    expect(timesAheadInText(text, time, "2026-12-30")).toEqual(expected);
  });

  it("足した行だけを見て、行の番号と時刻を返す", () => {
    const old = "- 12:10 AI、開発：13:00 に直した（前からある行）\n";
    const after = `${work}${old}- 12:20 AI、開発：12:40 に入れた\n`;
    expect(aheadTextLines(`${work}${old}`, after)).toEqual([
      expect.objectContaining({ line: 7, times: ["12:40"] }),
    ]);
  });
});
