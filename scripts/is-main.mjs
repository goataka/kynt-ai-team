// そのスクリプトがコマンドとして動かされたか。リンクをたどった先の場所で比べる
// kynt-ai は pnpm でこのリポジトリを入れて使い、node_modules の中はリンクになる。書いたままの場所で比べると違う場所に見えて、
// 何も確かめずに成功で終わる（2026-12-29、kynt-ai を替える前の試しで見つけた）
import { realpathSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

export function isMain(url, command = process.argv[1]) {
  if (!command) return false;
  const self = realpathSync(fileURLToPath(url));
  let target;
  try {
    target = realpathSync(command);
  } catch (error) {
    // 自分と同じ名前なのに場所を読めない時は、動かされたのかが分からない。何も確かめずに成功で終わらないよう落とす
    if (basename(command) === basename(self)) throw error;
    return false;
  }
  return target === self;
}
