# kynt-ai-team

勤怠管理システム [kynt-ai](https://github.com/goataka/kynt-ai) を作り、運用するチームの、組織と統制のリポジトリです。
誰が何を担い、どう計画し、どう振り返り、どう良くするかをここに置きます。製品と、それが正しく安全であることの証拠は kynt-ai に置きます。

オーナーの指示（2026-12-29 15:35）「組織・統制用に kynt-ai-team リポジトリを利用し、製品（kynt-ai）と分離してください。」を受けて作りました。

## 今の状態

意思決定の記録（0001 からの写しと、0055 からの記録）、[開発の手順](docs/process.md)、[役割と点検](docs/team-roles.md)、[リリースの振り返りの観点](docs/release-retrospective.md)、[開発の会話の引き継ぎ書](docs/handoff.md)と、それを確かめるスクリプトと道具があります。kynt-ai にまだ残るのは、Agent.md の統制の部分とスプリントの記録です。移すものと順番は[分ける案](https://github.com/goataka/kynt-ai/blob/main/docs/references/team-repo-split.md)にあります。

## 見る所

| 知りたいこと | 見る所 |
| --- | --- |
| 役割と、点検の時機 | [チーム内の役割と点検](docs/team-roles.md) |
| 開発の進め方、レビューの分離、スプリント | [開発の手順](docs/process.md) |
| 差し戻しを減らす案、返事を待つ工程を減らす案 | [差し戻しと再レビューの理由](docs/references/rework-causes.md)、[オーナーの返事を待つ工程](docs/references/owner-waits.md) |
| 毎日の作業、使用量、完了と未完了 | [日次レポート](https://github.com/goataka/kynt-ai/blob/reports/daily-report.md)（自動） |
| 今の状況、スプリントの目標 | [状況の要約](https://github.com/goataka/kynt-ai/blob/reports/status-digest.md)（自動） |
| 決めたこと | [意思決定の記録](docs/records/README.md)。ここに置くことは、[0055](docs/records/decisions/0055-governance-in-team-repo.md) でオーナーが承認した |
| AIが守る決まり | [Agent.md](https://github.com/goataka/kynt-ai/blob/main/Agent.md) と、このリポジトリの [Agent.md](Agent.md) |

## 守り

下の初めの3つは、[ルールセット](.github/rulesets/main.json)をオーナーが取り込んだ時から機械で止まります。頼む設定と済んだかどうかは、kynt-ai の[設定の手順](https://github.com/goataka/kynt-ai/blob/main/docs/system-setup.md)にあります。

- main への変更はPRだけ。直接の push、強制 push、削除はルールセットで止める
- 意思決定の記録のフォルダと、承認の対象を決める [CODEOWNERS](.github/CODEOWNERS) を変えるPRには、オーナーの承認が要る
- PRには、手順の記録と、作った会話とは別の会話のレビューの「問題なし」が要る。確かめは「PRの記録」
- 書式、リンク、個人情報らしい文字列、秘密の検出を、PRごとに確かめる。作業記録の前の行を変えていないことと、時刻が先でないことも見る
- 意思決定の記録を写す時は、[元のファイルの SHA-256 の一覧](docs/records/decisions-origin.sha256)と、[確かめ](scripts/check-decisions-origin.mjs)で、一字も違わないことをPRごとに確かめる
- PRごとの手順の確かめ（[scripts/](scripts/)）は、このリポジトリに置く。PRの確かめは、PRの先（main）の版で動くので、PRの中で変えても、そのPRには効かない
- kynt-ai は、ここの main に入った版を、コミットで固定して使う。固定したコミットがここの main にあることは、kynt-ai の CI が確かめる

このリポジトリは公開です。個人情報、機密情報、秘密を入れません。
