# 0055 統制の中心を kynt-ai-team に移す

- 日付：2026-12-29
- 状態：決定
- 決定者：オーナー goataka
- 決定者の役割：経営者、内部監査、システム部門
- 出どころ：オーナーの指示
- オーナーの指示：2026-12-29 15:35、組織と統制を kynt-ai-team に置き、製品（kynt-ai）と分ける。19:55、統制（PRごとの手順、レビューの分離、意思決定の記録）も kynt-ai-team に置く
- 置き換える記録：[0041](0041-owner-approval-for-decisions-folder.md) と [0042](0042-codeowners-under-owner-approval.md) の承認の対象。kynt-ai-team の同じフォルダと CODEOWNERS を加える
- 承認：要
- 承認者：オーナー goataka
- 承認日時：PRのApproveを参照
- 承認PR：このPR
- 参考資料：[分ける案](https://github.com/goataka/kynt-ai/blob/main/docs/references/team-repo-split.md)

## 決定内容

- 統制の決まりと意思決定の記録の置き場所を、kynt-ai-team にする。これからの記録は、この 0055 から kynt-ai-team に置き、番号は続ける
- 0001 から 0054 までの53件は、一字も変えずに kynt-ai-team へ写す。元と同じことを、ファイルごとの SHA-256 でPRごとに確かめる
- kynt-ai の元の記録も、変えずに残す。どちらの写しも、これからも書き換えない
- オーナーの承認が要るものは、両方のリポジトリの `docs/records/decisions/` と `.github/CODEOWNERS` とする。承認できるのは、今までどおりオーナーだけ
- 決裁基準、レビューの分離、記録の決まりの中身は変えない。変えるのは置き場所だけとする
- kynt-ai の確かめは、kynt-ai-team の main に入った版を固定して使う。固定を変えるPRには、確かめを緩めていないことのレビューが要る

## 根拠となる会話

- 2026-12-29 15:35 オーナー：「組織・統制用に kynt-ai-team リポジトリを利用し、製品（kynt-ai）と分離してください。」
- 2026-12-29 19:55 オーナー：「統制はteamに。」
