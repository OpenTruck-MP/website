// Dev log posts: posts/<slug>.md with a small front matter block (README "Writing a post"). Rendered once at load;
// in dev mode the folder is re-read on every request so edits show up on refresh.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Marked, type Tokens } from "marked";

export interface Heading { id: string; text: string }

export interface Post {
  slug: string;
  title: string;
  description: string;   // meta description + card summary; one or two plain sentences
  date: string;          // YYYY-MM-DD
  updated?: string;
  tags: string[];
  author?: string;
  draft: boolean;
  html: string;
  excerpt: string;       // the first paragraph, for the home page
  headings: Heading[];   // the h2s, for the "On this page" list
  words: number;
  minutes: number;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const slugify = (s: string): string =>
  s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function frontMatter(src: string, file: string): { meta: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) throw new Error(`${file}: missing front matter (--- ... ---)`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const i = line.indexOf(":");
    if (i < 0) throw new Error(`${file}: bad front matter line "${line}"`);
    meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return { meta, body: src.slice(m[0].length) };
}

function render(md: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      // h2/h3 get ids (linkable, and the h2s make the table of contents); a post's own "# title" is the page h1, so
      // a stray h1 in the body is demoted to keep one h1 per page.
      heading({ tokens, depth }: Tokens.Heading): string {
        const text = this.parser.parseInline(tokens);
        const level = Math.max(2, depth);
        const id = slugify(text);
        if (level === 2) headings.push({ id, text: text.replace(/<[^>]+>/g, "") });
        return `<h${level} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${text}</h${level}>\n`;
      },
      link({ href, title, tokens }: Tokens.Link): string {
        const text = this.parser.parseInline(tokens);
        const ext = /^https?:\/\//.test(href);  // other sites open in a new tab
        const t = title ? ` title="${title}"` : "";
        return `<a href="${href}"${t}${ext ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
      },
    },
  });
  const html = (marked.parse(md, { async: false }) as string)
    // tables scroll sideways on phones instead of widening the page
    .replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, "</table></div>");
  return { html, headings };
}

async function loadOne(dir: string, file: string): Promise<Post> {
  const slug = file.replace(/\.md$/, "");
  if (!SLUG.test(slug)) throw new Error(`${file}: file name must be lowercase-words-with-dashes`);
  const { meta, body } = frontMatter(await readFile(join(dir, file), "utf8"), file);
  for (const k of ["title", "description", "date"]) if (!meta[k]) throw new Error(`${file}: front matter needs "${k}"`);
  for (const k of ["date", "updated"]) if (meta[k] && !DATE.test(meta[k])) throw new Error(`${file}: ${k} must be YYYY-MM-DD`);
  const { html, headings } = render(body);
  const words = body.replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: meta.title,
    description: meta.description,
    date: meta.date,
    updated: meta.updated && meta.updated !== meta.date ? meta.updated : undefined,
    tags: (meta.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    author: meta.author,
    draft: /^(true|yes|1)$/i.test(meta.draft ?? ""),
    html,
    excerpt: /<p>[\s\S]*?<\/p>/.exec(html)?.[0] ?? "",
    headings,
    words,
    minutes: Math.max(1, Math.round(words / 220)),
  };
}

export class Posts {
  private all: Post[] = [];
  constructor(private dir: string, private dev: boolean) {}

  async load(): Promise<this> {
    const files = (await readdir(this.dir)).filter((f) => f.endsWith(".md")).sort();
    const posts = await Promise.all(files.map((f) => loadOne(this.dir, f)));
    // drafts are visible in dev only, so they can be previewed at their real URL
    this.all = posts.filter((p) => this.dev || !p.draft).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
    return this;
  }

  async list(): Promise<Post[]> {
    if (this.dev) await this.load();
    return this.all;
  }

  async get(slug: string): Promise<{ post: Post; newer?: Post; older?: Post } | undefined> {
    const all = await this.list();
    const i = all.findIndex((p) => p.slug === slug);
    if (i < 0) return undefined;
    return { post: all[i], newer: all[i - 1], older: all[i + 1] };
  }

  // newest change of anything on the blog, for the sitemap and feed
  lastModified(): string {
    return this.all.map((p) => p.updated ?? p.date).sort().at(-1) ?? "";
  }
}
