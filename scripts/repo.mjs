// 今いるリポジトリの名前（owner/name）。同じ道具を、kynt-ai と kynt-ai-team の両方で使うため
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execMaxBuffer } from "./exec-buffer.mjs";

/** git の origin の URL から owner/name を読む */
export const repoOfUrl = (url) =>
  /([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url.trim())?.[1];

/** GitHub Actions や環境で決まっていればそれを、無ければ origin から */
export const currentRepo = (env = process.env) =>
  env.GITHUB_REPOSITORY ??
  env.GH_REPO ??
  repoOfUrl(
    execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      maxBuffer: execMaxBuffer,
    }),
  );

/** この道具と一緒に置いたスクリプトの場所。node_modules から動かしても、今いるリポジトリの scripts/ を探さない */
export const ownScript = (name) =>
  fileURLToPath(new URL(`./${name}.mjs`, import.meta.url));

/** 今いるリポジトリだけにあるスクリプト。無ければ undefined */
export const localScript = (name) => {
  const path = join("scripts", `${name}.mjs`);
  return existsSync(path) ? path : undefined;
};
