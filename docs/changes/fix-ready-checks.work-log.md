# 作業記録の追記（fix/ready-checks）

## 2026-12-30

- 18:47 AI、開発：レビューを頼む前とマージの前の確かめ（check-head-checks.mjs、check-review-ready.mjs）の、スプリントの板に残っていた小さな直しをした。(1) 結果が startup_failure、stale、action_required の実行も、通っていないとする。知っている悪い名前を並べる形から、止めないと分かっている名前（success、neutral、skipped）だけを通す形に変えたので、知らない結果が増えても見落とさない。(2) 同じコミットの別の動きがまだ動いている時は、待つよう知らせる。(3) kynt-ai-team には e2e が無いので、pr:ready がいつも止まっていた。kynt-ai-team の時だけ求めないようにした。板からは、済んだ4行を消し、kynt-ai の #681 のレビューの気づきを1行足した
