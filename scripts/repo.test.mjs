import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { currentRepo, localScript, ownScript, repoOfUrl } from "./repo.mjs";

describe("今いるリポジトリ", () => {
  it("origin の URL の形が違っても、owner/name を読む", () => {
    for (const url of [
      "https://github.com/goataka/kynt-ai-team.git",
      "https://github.com/goataka/kynt-ai-team",
      "git@github.com:goataka/kynt-ai-team.git\n",
      "http://proxy@127.0.0.1:8080/git/goataka/kynt-ai-team/",
    ])
      expect(repoOfUrl(url)).toBe("goataka/kynt-ai-team");
  });

  it("環境で決まっていれば、それを使う", () => {
    expect(currentRepo({ GITHUB_REPOSITORY: "a/b", GH_REPO: "c/d" })).toBe(
      "a/b",
    );
  });

  it("道具と一緒に置いたスクリプトは、今いる場所によらず見つかる。無いスクリプトは undefined", () => {
    for (const name of [
      "build-pr-body",
      "check-pr-body",
      "check-append-only",
      "check-record-times",
    ])
      expect(existsSync(ownScript(name))).toBe(true);
    expect(localScript("無い")).toBeUndefined();
  });
});
