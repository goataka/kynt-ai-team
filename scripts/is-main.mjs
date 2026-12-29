// そのスクリプトがコマンドとして動かされたか。リンクをたどった先の場所で比べる
// kynt-ai は pnpm でこのリポジトリを入れて使い、node_modules の中はリンクになる。書いたままの場所で比べると違う場所に見えて、
// 何も確かめずに成功で終わる（2026-12-29、kynt-ai を替える前の試しで見つけた）
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function isMain(url, command = process.argv[1]) {
  if (!command) return false;
  try {
    return realpathSync(command) === realpathSync(fileURLToPath(url));
  } catch {
    return false;
  }
}
