import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  lineOf,
  lintText,
  loadMarkdownlint,
  markdownFiles,
  parseSettings,
} from "./lint-markdown.mjs";

const library = await loadMarkdownlint();
const config = parseSettings(`{
  "default": true,
  // 行の長さは制限しない
  "MD013": false,
}`);

describe("文書の書式の確かめ", () => {
  it("設定の注釈と、終わりのコンマを読める", () => {
    expect(config).toEqual({ default: true, MD013: false });
    expect(() => parseSettings('{ "MD013": /* 途中 */ false }')).toThrow();
  });

  it("誤りの場所と決まりを出す。設定で外した決まりは出さない", () => {
    const text = `# 題名\n\n${"長".repeat(200)}\n## 節\n`;
    const { errors } = lintText(library, { text, config });
    expect(errors.map((error) => lineOf("a.md", error))).toEqual([
      expect.stringMatching(/^a\.md:4 MD022 /),
    ]);
  });

  it("直せる所を直し、直せない所は残して出す", () => {
    const { text, errors } = lintText(library, {
      text: "# 題名\n\n\n\n文\n\n# 題名\n",
      config,
      fix: true,
    });
    expect(text).toBe("# 題名\n\n文\n\n# 題名\n");
    expect(errors.map((error) => error.ruleNames[0])).toEqual([
      "MD024",
      "MD025",
    ]);
  });

  it("名前が無ければすべての文書を調べ、CLAUDE.md は除く", () => {
    const listed = ["CLAUDE.md", "docs/a.md", ".github/b.md"];
    expect(markdownFiles([], listed)).toEqual(["docs/a.md", ".github/b.md"]);
    expect(markdownFiles(["docs/a.md", "x/CLAUDE.md"], listed)).toEqual([
      "docs/a.md",
    ]);
  });
});

describe("コマンドとして動かす", () => {
  const here = fileURLToPath(new URL("..", import.meta.url));
  const made = [];
  afterEach(() => {
    for (const directory of made.splice(0))
      rmSync(directory, { recursive: true });
  });
  /** 文書を置いた git のフォルダで動かし、終了コードと出た文を返す */
  const runIn = (files, { track = [], args = [] } = {}) => {
    const directory = mkdtempSync(join(tmpdir(), "lint-markdown-"));
    made.push(directory);
    execFileSync("git", ["init", "-q"], { cwd: directory });
    symlinkSync(join(here, "node_modules"), join(directory, "node_modules"));
    writeFileSync(join(directory, ".gitignore"), "node_modules\n");
    writeFileSync(
      join(directory, ".markdownlint.jsonc"),
      '{ "default": true }',
    );
    writeFileSync(join(directory, "package.json"), "{}");
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(join(directory, name, ".."), { recursive: true });
      writeFileSync(join(directory, name), text);
    }
    if (track.length > 0)
      execFileSync("git", ["add", ...track], { cwd: directory });
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(here, "scripts/lint-markdown.mjs"), ...args],
      { cwd: directory, encoding: "utf8" },
    );
    return { status, text: `${stdout}${stderr}` };
  };
  const good = "# 題名\n";
  const bad = "# 題名\n文\n";

  it("誤りがあれば落ちる。git に入れた文書も、まだ入れていない文書も、どのフォルダでも調べる", () => {
    for (const name of ["README.md", "docs/a.md", ".github/日本 語.md"]) {
      expect(runIn({ [name]: bad }).status, name).toBe(1);
      const tracked = runIn({ [name]: bad }, { track: [name] });
      expect(tracked.status, name).toBe(1);
      expect(tracked.text).toContain(`${name}:1 MD022`);
    }
  });

  it("誤りが無ければ通り、調べる文書が1つも無ければ落ちる", () => {
    expect(runIn({ "a.md": good }).status).toBe(0);
    expect(runIn({ "a.txt": bad }).status).toBe(1);
    expect(runIn({ "CLAUDE.md": bad }).status).toBe(1);
  });
});
