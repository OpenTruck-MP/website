// Colours for Luau samples, done on the server so the pages stay free of JavaScript. A tokenizer, not a parser: it only
// has to get the samples in docs/ right.
import { escapeHtml } from "./posts.ts";

const TOKEN = /(--[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(\d+(?:\.\d+)?)\b|\b(and|break|continue|do|else|elseif|end|export|false|for|function|if|in|local|nil|not|or|repeat|return|then|true|type|until|while)\b|\b(ot(?:\.\w+)+)/g;
const CLASS = ["c", "s", "n", "k", "a"];

export function highlight(code: string): string {
  let out = "", at = 0;
  for (const m of code.matchAll(TOKEN)) {
    out += escapeHtml(code.slice(at, m.index));
    out += `<span class="t-${CLASS[m.slice(1).findIndex((g) => g !== undefined)]}">${escapeHtml(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + escapeHtml(code.slice(at));
}
