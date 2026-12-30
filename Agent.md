# このリポジトリの決まり

作業の前に、[統制の決まり](docs/governance.md)と [kynt-ai の Agent.md](https://github.com/goataka/kynt-ai/blob/main/Agent.md) を読みます。ここには、このリポジトリだけのことを書きます。

- **1つの事実は1か所**：kynt-ai にあることは書き写さず、リンクする
- **置くもの**：統制の決まりとそれを確かめるスクリプト、役割、チームの動き方、スプリントの板、引き継ぎ、振り返り、改善の案と結果。製品の仕様、試験、準拠、セキュリティ、リリースの記録は kynt-ai に置く
- **スクリプトを変える時**：kynt-ai も同じものを使う。`pnpm run lint` と `pnpm test` を通し、確かめを緩めていないことのレビューを受ける。kynt-ai には、main に入った後に、固定したコミットを変えるPRで入れる
- **開発の手順**：[docs/process.md](docs/process.md)。kynt-ai も同じものに従う
- **意思決定の記録**：0055 からここの `docs/records/decisions/` に置く（[0055](docs/records/decisions/0055-governance-in-team-repo.md)）。書き方は[記録の一覧](docs/records/README.md)。記録だけのPRを出し、オーナーの Approve を受ける。出す前に[承認のPRの出し方](https://github.com/goataka/kynt-ai/blob/main/.claude/rules/approval-pr.md)を読む。承認が要るものは[統制の決まり](docs/governance.md#承認とマージ)
- **PRの本文**：[ひな形](.github/pull_request_template.md)を使う。変更の種類は「文書」「設定」「記録」のどれか。意思決定の記録だけのPRは「承認」。Dependabot の更新は「依存」
- **作業の記録**：PRごとに `docs/changes/（ブランチの名前の / を - に替えたもの）.work-log.md` と `.usage-log.md` を足す。書き方は [kynt-ai の決まり](https://github.com/goataka/kynt-ai/blob/main/docs/changes/README.md)と同じ。kynt-ai の日次レポートが、ここの追記も読む
- **2つのリポジトリの両方を変える時**：先にここへ入れ、その後に kynt-ai を元の場所の案内に替える
