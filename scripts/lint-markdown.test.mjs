import { describe, expect, it } from "vitest";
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
