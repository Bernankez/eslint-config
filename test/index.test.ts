import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import defaultExport, { bernankez, createDefaultOptions } from "../src";

describe("index", () => {
  it("should export bernankez", () => {
    expect(bernankez).toBeDefined();
  });

  it("should export bernankez as default", () => {
    expect(defaultExport).toBe(bernankez);
  });

  it("should export createDefaultOptions", () => {
    expect(createDefaultOptions).toBeDefined();
  });

  it("enables antislop and keeps the existing newline defaults", async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: await bernankez() });
    const { rules } = await eslint.calculateConfigForFile("src/example.ts");
    expect(rules["slop/no-em-dash"][0]).toBe(2);
    expect(rules["sonarjs/cognitive-complexity"]).toEqual([2, 15]);
    expect(rules["antfu/reasonable-newline"]).toBeUndefined();
    expect(rules["antfu/consistent-list-newline"]).toEqual([2, { IfStatement: false }]);
  });

  it("reports each em dash once across host files and embedded code", async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: await bernankez({ vue: true, astro: true, formatters: { css: true, html: true } }),
    });
    const files = {
      "notes.md": "```json\n{\"title\": \"a \u2014 b\"}\n```\n",
      "App.vue": "<template><div /></template>\n<style>\n/* \u2014 */\n</style>\n",
      "Page.astro": "<div />\n<script>\nconsole.log('\u2014')\n</script>\n",
    };
    for (const [filePath, code] of Object.entries(files)) {
      const [result] = await eslint.lintText(code, { filePath });
      expect(result.fatalErrorCount, filePath).toBe(0);
      expect(result.messages.filter(m => m.ruleId === "slop/no-em-dash"), filePath).toHaveLength(1);
    }
    const template = await eslint.calculateConfigForFile("app.component.ts/0.html");
    expect(template.rules["slop/no-em-dash"]).toBeUndefined();
  });

  it("lets users disable antislop", async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: await bernankez({ antislop: false }) });
    const { rules } = await eslint.calculateConfigForFile("src/example.ts");
    expect(rules["slop/no-em-dash"]).toBeUndefined();
    expect(rules["sonarjs/cognitive-complexity"]).toBeUndefined();
  });
});
