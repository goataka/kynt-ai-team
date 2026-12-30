# 記録の一覧

このリポジトリに置く記録と、その書き方です。

## 目次

- [意思決定の記録](#意思決定の記録)
- [移す記録の一覧](#移す記録の一覧)

## 意思決定の記録

- **場所**：`docs/records/decisions/`。[決めたことの記録のひな形](decision-template.md)を写して書く。番号は kynt-ai の記録から続ける
- **承認**：足すPRには、オーナーの承認が要る。マージした記録は、後から書き換えない。変える時は、新しい記録を足して、どの記録を置き換えるかを書く
- **0001 から 0054**：kynt-ai で決めた記録。一字も変えずに写す。写しても、kynt-ai の元のファイルは残す。どちらも変えられない
- **同じことの確かめ**：[元のファイルの SHA-256 の一覧](decisions-origin.sha256)と、元のファイル、写しの3つが同じことを、PRごとに確かめる

写しと、写すことの決定（[0055](decisions/0055-governance-in-team-repo.md)）は、オーナーが 2026-12-29 22:09 に承認しました（[#8](https://github.com/goataka/kynt-ai-team/pull/8)）。

## 移す記録の一覧

リンクの先は、kynt-ai の元のファイル（写しの元にしたコミット）です。記録の中には kynt-ai のほかの文書へのリンクがあり、写しからは開けません。リンクをたどる時は、元のファイルを使います。
0047 は欠番です。労働法への準拠の指示を記録にして承認のPRを出しましたが、決裁基準に当たらないため閉じ、kynt-ai の作業記録に残しました（[#48](https://github.com/goataka/kynt-ai/pull/48)）。

<!-- 移す記録の表：始まり -->

| 番号 | 記録（元のファイル） |
| --- | --- |
| 0001 | [役割分担](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0001-roles.md) |
| 0002 | [受け入れ確認とフィードバック](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0002-acceptance.md) |
| 0003 | [本番リリースの最終判断](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0003-release-decision.md) |
| 0004 | [GitHubリポジトリの新規作成](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0004-new-repository.md) |
| 0005 | [製品の前提](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0005-product-scope.md) |
| 0006 | [費用の上限](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0006-cost-limit.md) |
| 0007 | [製品名とリポジトリ名](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0007-product-name.md) |
| 0008 | [監査のための記録](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0008-audit-records.md) |
| 0009 | [利用形態](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0009-single-company.md) |
| 0010 | [費用上限の読み方](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0010-cost-limit-interpretation.md) |
| 0011 | [利用サービスの選定とアカウント作成](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0011-service-selection.md) |
| 0012 | [PRのマージ判断の移譲](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0012-pr-merge-delegation.md) |
| 0013 | [製品名トキロクの取り消し](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0013-withdraw-product-name.md) |
| 0014 | [仮定3点を暫定として進める](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0014-provisional-assumptions.md) |
| 0015 | [内部コード名](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0015-internal-code-name.md) |
| 0016 | [構成と技術の選定](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0016-architecture.md) |
| 0017 | [認証方式](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0017-authentication.md) |
| 0018 | [構成と認証方式の選定を暫定に戻す](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0018-architecture-provisional.md) |
| 0019 | [Claudeの利用料は費用の上限に含めない](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0019-claude-fee-excluded.md) |
| 0020 | [業務要件を暫定案で進める](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0020-provisional-business-requirements.md) |
| 0021 | [画面はGitHub Pagesで運用し、DBは切り替えられるつくりにする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0021-github-pages-and-switchable-db.md) |
| 0022 | [最初に使うデータの保存と認証のサービス](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0022-first-backend-supabase.md) |
| 0023 | [GitHub Pages を使うためのリポジトリの形](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0023-pages-repository.md) |
| 0024 | [重要な判断はPRのApproveで承認を残す](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0024-approval-by-pr-review.md) |
| 0025 | [承認者の名義と承認の強制](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0025-approver-identity.md) |
| 0026 | [運用の実証として公開する](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0026-public-for-operation-demo.md) |
| 0027 | [コミット履歴のオーナーの本名は残す](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0027-keep-real-name-in-history.md) |
| 0028 | [AIの操作にマシンアカウントを使う](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0028-machine-account.md) |
| 0029 | [重要な判断の承認はPR画面のApproveで行う](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0029-approve-on-pr.md) |
| 0030 | [マシンアカウントのメールアドレスを履歴から消す](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0030-rewrite-machine-account-email.md) |
| 0031 | [GitHubサポートへ削除を依頼しない](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0031-no-support-request.md) |
| 0032 | [未決が残ったまま承認を依頼しない](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0032-no-pending-in-approval-request.md) |
| 0033 | [製品名とリポジトリ名 kynt-ai](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0033-product-name-kynt-ai.md) |
| 0034 | [当面はブラウザのLocalStorageにデータを保存する](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0034-localstorage-first.md) |
| 0035 | [承認のPRは記録だけにし、修正は承認後に行う](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0035-approval-pr-records-only.md) |
| 0036 | [オーナーの指示とAIの判断を区別して記録する](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0036-separate-owner-and-ai-decisions.md) |
| 0037 | [年末のリリースは1つのブラウザで試す実証版とする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0037-year-end-demo-release.md) |
| 0038 | [決定済みの記録は変更しない](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0038-keep-decided-records-unchanged.md) |
| 0039 | [0001〜0034 の出どころ](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0039-origins-of-records-0001-0034.md) |
| 0040 | [承認できるのはオーナーだけにし、それ以外は自由にマージする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0040-only-owner-approves.md) |
| 0041 | [オーナーの承認が要るのは意思決定の記録のフォルダだけにする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0041-owner-approval-for-decisions-folder.md) |
| 0042 | [CODEOWNERS もオーナーの承認の対象にする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0042-codeowners-under-owner-approval.md) |
| 0043 | [PRを示すときはURLをリンクする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0043-link-pr-urls.md) |
| 0044 | [意思決定の記録は必須の部分だけにし、背景は参考資料に分ける](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0044-slim-decision-records.md) |
| 0045 | [業務要件の質問への回答で、ログイン以外を暫定案のとおり確定する](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0045-business-requirements-answers.md) |
| 0046 | [オーナーの役割に製品企画を加え、このくらいの判断は仮で進める](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0046-product-planning-role.md) |
| 0048 | [決裁基準](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0048-approval-criteria.md) |
| 0049 | [年末の範囲に、点数の上位5件の追加機能を入れる](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0049-year-end-scope-added-features.md) |
| 0050 | [規定に反する決定済みの記録は、オーナーの承認で直せる](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0050-fix-decided-records-against-rules.md) |
| 0051 | [公開はオーナーが承認したリリースだけにする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0051-release-gate.md) |
| 0052 | [最初のリリースを前倒しする](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0052-first-release-ahead.md) |
| 0053 | [年末の範囲で区切らず、追加機能は点数の順に進める](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0053-no-year-end-scope.md) |
| 0054 | [公開は基準の判定で決め、オーナーの承認を待たない](https://github.com/goataka/kynt-ai/blob/bb33e56dc8aab1bb9e0e8746e92698ab01ae08ac/docs/records/decisions/0054-release-by-criteria.md) |

<!-- 移す記録の表：終わり -->
