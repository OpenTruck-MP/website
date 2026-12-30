// The docs at /docs: docs/<slug>.md, rendered once at load (every request in dev). README "Writing docs".
// Planned things carry a trailing " *" in the Markdown ("### `ot.http.get(url)` *" or "`ot.http` *" in text) and get the
// * that links to /docs/planned. A ```luau planned block says it doesn't run yet. `bun run check-docs` holds the pages against the real API.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Marked, type Tokens } from "marked";
import { bandwidthFigure } from "./bandwidth.ts";
import { highlight } from "./highlight.ts";
import { escapeHtml, frontMatter, slugify } from "./posts.ts";

export interface DocHeading { id: string; html: string; planned: boolean; level: number }
export interface DocPage {
  slug: string;
  path: string;
  title: string;
  nav: string;           // short name for the menu
  description: string;
  group: string;
  html: string;
  headings: DocHeading[];
}
export interface DocGroup { title: string; planned: boolean; pages: DocPage[] }

const GROUPS: { title: string; planned?: boolean; pages: string[] }[] = [
  { title: "Play", pages: ["playing"] },
  { title: "Host", pages: ["host", "domain", "server-options", "admin", "bundled-plugins"] },
  { title: "Write plugins", pages: ["first-plugin", "plugin-files", "client-plugins"] },
  { title: "API", pages: ["server-api", "player", "jobs", "world", "props", "storage", "client-api", "web-api"] },
  { title: "Planned", planned: true, pages: ["planned"] },
];

const STAR = '<a class="star" href="/docs/planned" aria-label="planned, not in the game yet">*</a>';

// "`ot.jobs.post(job)`" -> "ot-jobs-post" and "`--port <n>`" -> "option-port": arguments can change without breaking links
const headingId = (text: string): string => {
  const plain = text.replace(/<[^>]+>/g, "").replace(/&#39;/g, "");
  return plain.startsWith("--") ? `option-${slugify(plain.split(" ")[0])}` : slugify(plain.replace(/\(.*$/s, ""));
};

function render(md: string, file: string): { html: string; headings: DocHeading[] } {
  const headings: DocHeading[] = [];
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading): string {
        const raw = this.parser.parseInline(tokens);
        const planned = / \*$/.test(raw);
        const text = raw.replace(/ \*$/, "");
        const id = headingId(text);
        if (!id || headings.some((h) => h.id === id)) throw new Error(`docs/${file}: heading "${text}" has no id of its own`);
        headings.push({ id, html: text.replace(/\(.*\)(<\/code>)/s, "$1"), planned, level: depth });
        const api = /^<code>/.test(text) ? ' class="sig"' : "";
        return `<h${depth} id="${id}"${api}><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${text}${planned ? STAR : ""}</h${depth}>\n`;
      },
      link({ href, tokens }: Tokens.Link): string {
        const ext = /^https?:\/\//.test(href);
        return `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>${this.parser.parseInline(tokens)}</a>`;
      },
      // ```luau server/main.luau   -> the rest of the info string is the caption
      code({ text, lang }: Tokens.Code): string {
        if (lang === "bandwidth") return bandwidthFigure();
        const [language, ...rest] = (lang ?? "").split(" ");
        const caption = rest.join(" ");
        const cap = caption ? `<figcaption>${caption === "planned" ? "* Planned, this doesn't run yet" : escapeHtml(caption)}</figcaption>` : "";
        return `<figure class="code">${cap}<pre tabindex="0"><code>${language === "luau" ? highlight(text) : escapeHtml(text)}</code></pre></figure>\n`;
      },
    },
  });
  const html = (marked.parse(md, { async: false }) as string)
    .replace(/<\/code> \*(?=[\s<.,)])/g, `</code>${STAR}`)
    .replace(/<table>/g, '<div class="table-scroll" tabindex="0"><table>').replace(/<\/table>/g, "</table></div>");
  return { html, headings };
}

export class Docs {
  groups: DocGroup[] = [];
  pages: DocPage[] = [];
  constructor(private dir: string, private dev: boolean) {}

  async load(): Promise<this> {
    this.groups = await Promise.all(GROUPS.map(async (g) => ({
      title: g.title, planned: g.planned ?? false,
      pages: await Promise.all(g.pages.map(async (slug): Promise<DocPage> => {
        const { meta, body } = frontMatter(await readFile(join(this.dir, `${slug}.md`), "utf8"), `docs/${slug}.md`);
        for (const k of ["title", "nav", "description"]) if (!meta[k]) throw new Error(`docs/${slug}.md: front matter needs "${k}"`);
        const { html, headings } = render(body, `${slug}.md`);
        return {
          slug, path: `/docs/${slug}`, title: meta.title, nav: meta.nav, description: meta.description, group: g.title, html, headings,
        };
      })),
    })));
    this.pages = this.groups.flatMap((g) => g.pages);
    return this;
  }

  async all(): Promise<this> { return this.dev ? this.load() : this; }

  get(slug: string): { page: DocPage; prev?: DocPage; next?: DocPage } | undefined {
    const i = this.pages.findIndex((p) => p.slug === slug);
    return i < 0 ? undefined : { page: this.pages[i], prev: this.pages[i - 1], next: this.pages[i + 1] };
  }

  // Every heading that is a function, event or setting, by page: the A to Z list at /docs/all.
  functions(): { page: DocPage; items: DocHeading[] }[] {
    return this.pages.map((page) => ({ page, items: page.headings.filter((h) => /^<code>/.test(h.html)) })).filter((p) => p.items.length > 0);
  }
}
