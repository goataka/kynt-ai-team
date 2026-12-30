import { describe, expect, it } from "vitest";
import { failingChecks } from "./check-head-checks.mjs";

const run = (name, conclusion, started_at, status = "completed") => ({
  name,
  conclusion,
  started_at,
  status,
});
const passing = [
  run("check", "success", "1"),
  run("e2e", "success", "1"),
  run("gitleaks", "success", "1"),
];

describe("PR の先頭の確かめの最新の実行", () => {
  it("D-075 「PRの記録」の最新の実行が落ちていれば、前に飛ばされた実行があっても通っていないとする", () => {
    expect(
      failingChecks([
        ...passing,
        run("PRの記録", "skipped", "1"),
        run("PRの記録", "failure", "2"),
      ]),
    ).toEqual(["PRの記録：最新の実行が failure です"]);
  });

  it("D-081 飛ばされた実行が後に始まっていても、中身を確かめた最新の実行で決める", () => {
    const skippedLast = run("PRの記録", "skipped", "3");
    expect(
      failingChecks([...passing, run("PRの記録", "success", "2"), skippedLast]),
    ).toEqual([]);
    expect(
      failingChecks([...passing, run("PRの記録", "failure", "2"), skippedLast]),
    ).toEqual(["PRの記録：最新の実行が failure です"]);
  });

  it("D-085 最新の実行が通っていても、同じコミットの別の動きが取り消されたままなら、流し直すよう知らせる", () => {
    const at = (id, r) => ({ ...r, check_suite: { id } });
    const head = [
      at(1, run("check", "success", "3")),
      at(1, run("e2e", "success", "3")),
      at(1, run("gitleaks", "success", "3")),
      at(1, run("PRの記録", "success", "3")),
    ];
    const pushed = at(2, run("check", "cancelled", "1"));
    expect(failingChecks([...head, pushed])).toEqual([
      expect.stringMatching(/^check：同じコミットの別の動きが cancelled/),
    ]);
    // 別の動きを流し直して通れば、知らせない。飛ばされた動きは止めない
    expect(
      failingChecks([
        ...head,
        pushed,
        at(2, run("check", "success", "4")),
        at(3, run("e2e", "skipped", "4")),
      ]),
    ).toEqual([]);
    // 選んだ動きの中の古い取り消しは、流し直しで済んでいるので知らせない
    expect(
      failingChecks([...head, at(1, run("check", "cancelled", "2"))]),
    ).toEqual([]);
  });

  it("同じコミットの別の動きがまだ動いている時は、終わるまで待つよう知らせる", () => {
    const at = (id, r) => ({ ...r, check_suite: { id } });
    const head = [...passing, run("PRの記録", "success", "3")].map((r) =>
      at(1, r),
    );
    expect(
      failingChecks([...head, at(2, run("e2e", null, "4", "in_progress"))]),
    ).toEqual(["e2e：まだ終わっていません（in_progress）"]);
    expect(
      failingChecks([
        ...head,
        at(1, run("e2e", "success", "5")),
        at(2, run("e2e", null, "4", "in_progress")),
      ]),
    ).toEqual([
      expect.stringMatching(/^e2e：同じコミットの別の動きが、まだ終わって/),
    ]);
  });

  it.each(["startup_failure", "stale", "action_required"])(
    "結果が %s の時も、通っていないとする。neutral は止めない",
    (conclusion) => {
      const record = run("PRの記録", "success", "1");
      expect(
        failingChecks([...passing, record, run("CodeQL", conclusion, "1")]),
      ).toEqual([`CodeQL：最新の実行が ${conclusion} です`]);
      expect(
        failingChecks([...passing, record, run("CodeQL", "neutral", "1")]),
      ).toEqual([]);
      const at = (id, r) => ({ ...r, check_suite: { id } });
      expect(
        failingChecks([
          ...[...passing, record].map((r) => at(1, r)),
          at(2, run("check", conclusion, "0")),
        ]),
      ).toEqual([expect.stringContaining(`別の動きが ${conclusion} のまま`)]);
    },
  );

  it("必ず要る確かめが飛ばされただけなら、通っていないとする", () => {
    expect(
      failingChecks([...passing, run("PRの記録", "skipped", "1")]),
    ).toEqual(["PRの記録：最新の実行が skipped です"]);
  });

  it("最新の実行がすべて通っていれば、何も返さない。ほかの確かめの skipped は問わない", () => {
    expect(
      failingChecks([
        ...passing,
        run("PRの記録", "failure", "1"),
        run("PRの記録", "success", "2"),
        run("preview-site", "skipped", "1"),
      ]),
    ).toEqual([]);
  });

  it("ほかの確かめが落ちていれば知らせ、必ず要る確かめが無ければ無いと出す", () => {
    expect(
      failingChecks([
        run("check", "success", "1"),
        run("gitleaks", "success", "1"),
        run("PRの記録", "success", "1"),
        run("target", "failure", "1"),
      ]),
    ).toEqual(["e2e：実行がありません", "target：最新の実行が failure です"]);
  });
});
