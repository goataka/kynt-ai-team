# スプリントの板

今の区切りで何を目指し、次に何を良くするかを、1枚で見るための入口です。スプリントの進め方は[開発の手順](process.md#スプリント)にあります。
断りの無い `scripts/` と `#番号` は [kynt-ai](https://github.com/goataka/kynt-ai) のものです。

- [透明性：今どうなっているか](#透明性今どうなっているか)
- [検査：できたかをどう確かめるか](#検査できたかをどう確かめるか)
- [適応：次に何を良くするか](#適応次に何を良くするか)

## 透明性：今どうなっているか

| 知りたいこと | 見る所 | 更新 |
| --- | --- | --- |
| 今の区切りの目標、前の区切りの振り返り、書き漏れ | [状況の要約の「スプリント」](https://github.com/goataka/kynt-ai/blob/reports/status-digest.md#スプリント) | 自動。毎日 6:30 と 16:30 |
| きのう、だれが何をして、済んだか | [日次レポート](https://github.com/goataka/kynt-ai/blob/reports/daily-report.md) | 自動。毎日 6:30 |
| 今作っているもの | [kynt-ai の開いているPR](https://github.com/goataka/kynt-ai/pulls)、[kynt-ai-team の開いているPR](https://github.com/goataka/kynt-ai-team/pulls) | その場で |

- **目標と振り返りの元**：kynt-ai の作業記録に、区切りごとに1行ずつ書く。ここには書き写さない。書き写すと、2か所が食い違い、記録のためだけのPRも要るため

## 検査：できたかをどう確かめるか

- **完成の定義**：[品質の定義と守り方](https://github.com/goataka/kynt-ai/blob/main/docs/quality/README.md)
- **PRごと**：[通す手順](process.md#変更の種類ごとに必ず通す手順)と、[別の会話のレビュー](process.md#レビューの分離)
- **版ごと**：[公開の基準14項目](https://github.com/goataka/kynt-ai/blob/main/docs/release-decision/README.md)と、[振り返り](https://github.com/goataka/kynt-ai/blob/main/docs/records/retrospectives/README.md)

## 適応：次に何を良くするか

| 良くするもの | 順番を決める所 |
| --- | --- |
| 製品の機能と使いやすさ | [機能の優先順位](https://github.com/goataka/kynt-ai/blob/main/docs/requirements/feature-priority.md)の点の高い順 |
| 版の振り返りで決めたタスク | [いちばん新しい振り返り](https://github.com/goataka/kynt-ai/blob/main/docs/records/retrospectives/README.md)の「続ける」 |
| 差し戻しと、返事を待つ時間 | [差し戻しと再レビューの理由](references/rework-causes.md)、[オーナーの返事を待つ工程](references/owner-waits.md) |
| 小さな直しと仕組みの改善 | [下の一覧](#小さな直しと改善) |

### 小さな直しと改善

レビューで「マージは止めない」とした気づきと、仕組みの小さな改善です。関わる所を次に触る時に、[まとめる基準](process.md#小さな直しをまとめる基準)に沿って直します。直したPRで、その行を消します。経緯は git の履歴に残ります。

- 日次レポートのレビューの件数は、更新の新しい50件のPRだけを数えるので、多い日に少なく出る（#628）
- `isMain` は、場所を読めない時に、何もせず成功になる（kynt-ai-team の #6）。落ちる形にする
- 「確かめの仕組みのファイル」の抜けを見る試験に、`check-security.mjs` と `security-audit-report.mjs` を足す。`.github/actions/` を、actionlint と SEC-05 が見ていない（#641）
- ルールセットの例外（Bypass list）は goabot から読めないことを、設定の手順に足す（#642）
- 夜勤の出勤の打刻修正が承認待ちの間に、退勤の打刻修正を入れると、次の日と見立てない。承認待ちだと出るだけなので、次の日を自分で選ぶことを知らせる（#634）
- 要約に出す「送れなかった知らせ」は、落ちた実行だけで、時間切れと取り消しを拾わない（#644）
- 頼む前の確かめは、同じコミットの別の動きがまだ動いている時と、`startup_failure`、`stale` を見ていない（kynt-ai-team の #13）
- `release-version.mjs` は、要約に前の版へのリンクがあると、同じリンクを2つ書く
- 状況の要約は、送れなかった知らせを、直した後も1日出し続ける。隠さずに、その後の同じ知らせが届いたかを添え、直し済みだと分かるようにする（2026-12-30 の朝に、#655 で直した分がもう一度「動く理由」になった）
- `check-compliance-tests.mjs` の AC-C23、AC-C24 の理由が「年末の範囲の外」のまま古い。作り直した AC-C38 の試験が同じ中身を確かめていると書く（2026-12-30 の品質の点検）
- 部品の報告は、npm や GitHub を読めず「確かめられない」になった部品も、報告済みとして先へ進む。判定し直すのは毎月1日。読めなかった時だけ進めない形にし、同じ知らせを3時間ごとに出さない工夫も要る（#660）
- 部品の報告の、前に落ちた「reports に置く」を後の報告の後でやり直すと、状態が古いコミットに戻り、同じ部品がもう一度報告される（#660）
- 部品を外しただけの時、報告に「無い（版の更新だけ）」と出る（`parts.mjs`、#660）
- reports ブランチは、消せない設定（force push と削除の禁止）の対象に入っていない。監査で使う部品の判定の記録を置いたので、次にシステム部門へ設定を頼む時に入れる（#660）
