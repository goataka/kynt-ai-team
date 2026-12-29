# このリポジトリの決まり

共通の決まりは [kynt-ai の Agent.md](https://github.com/goataka/kynt-ai/blob/main/Agent.md) です。ここには、このリポジトリだけのことを書きます。

- **1つの事実は1か所**：kynt-ai にあることは書き写さず、リンクする
- **置くもの**：役割、チームの動き方、引き継ぎ、振り返り、改善の案と結果。製品の仕様、試験、準拠、セキュリティ、リリースの記録は kynt-ai に置く
- **意思決定の記録**：kynt-ai の `docs/records/decisions` に続け、ここには作らない。承認が要るもの（決裁基準）も同じ。**暫定**：統制のうちどこまでを kynt-ai に残すかは、オーナーに確かめている（2026-12-29）
- **PRの本文**：[ひな形](.github/pull_request_template.md)を使う。変更の種類は「文書」「設定」「記録」のどれか。Dependabot の更新は「依存」
- **作業の記録**：PRごとに `docs/changes/（ブランチの名前の / を - に替えたもの）.work-log.md` と `.usage-log.md` を足す。書き方は [kynt-ai の決まり](https://github.com/goataka/kynt-ai/blob/main/docs/changes/README.md)と同じ。日次レポートがここの追記も読むようにする直しは、kynt-ai で行う（まだ）
- **2つのリポジトリの両方を変える時**：先にここへ入れ、その後に kynt-ai を元の場所の案内に替える
