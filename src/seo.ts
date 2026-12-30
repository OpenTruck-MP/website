// Machine-readable outputs: JSON-LD blocks, sitemap.xml, robots.txt, llms.txt and the RSS feed. Everything here
// describes what is visible on the pages (content.ts, posts) and nothing more.
import type { Config } from "./config.ts";
import type { DocPage } from "./docs.ts";
import type { Post } from "./posts.ts";
import type { Group as TeamGroup } from "./team.ts";
import { faq, facts, progress, PROGRESS_UPDATED, STATE_LABEL } from "./content.ts";
import { COMPETITORS_CHECKED } from "./competitors.ts";

const xml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export class Seo {
  constructor(private c: Config) {}

  url(path: string): string { return this.c.publicUrl + path; }

  private org() {
    return {
      "@type": "Organization",
      "@id": this.url("/#org"),
      name: "opentruck",
      url: this.url("/"),
      logo: this.url("/static/img/opentruck-logo-512.png"),
      description: "An open-source multiplayer mod for American Truck Simulator: you run the server and script it in Luau.",
      ...(this.c.sourceUrl || this.c.communityUrl ? { sameAs: [this.c.sourceUrl, this.c.communityUrl].filter(Boolean) } : {}),
    };
  }

  private person(name = this.c.author.name) {
    return { "@type": "Person", name, url: this.url("/about#who"), ...(this.c.author.url ? { sameAs: [this.c.author.url] } : {}) };
  }

  private crumbs(items: [string, string][]) {
    return {
      "@type": "BreadcrumbList",
      itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: this.url(path) })),
    };
  }

  private graph(...nodes: object[]): object {
    const site = { "@type": "WebSite", "@id": this.url("/#site"), name: "opentruck", url: this.url("/"), publisher: { "@id": this.url("/#org") } };
    return { "@context": "https://schema.org", "@graph": [this.org(), site, ...nodes] };
  }

  home(): object {
    return this.graph({
      "@type": "FAQPage",
      "@id": this.url("/#faq"),
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  blog(posts: Post[]): object {
    return this.graph(this.crumbs([["Home", "/"], ["Dev log", "/blog"]]), {
      "@type": "Blog",
      "@id": this.url("/blog#blog"),
      name: "opentruck dev log",
      url: this.url("/blog"),
      publisher: { "@id": this.url("/#org") },
      blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: this.url(`/blog/${p.slug}`), datePublished: p.date })),
    });
  }

  post(p: Post): object {
    return this.graph(this.crumbs([["Home", "/"], ["Dev log", "/blog"], [p.title, `/blog/${p.slug}`]]), {
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      url: this.url(`/blog/${p.slug}`),
      mainEntityOfPage: this.url(`/blog/${p.slug}`),
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
      wordCount: p.words,
      keywords: p.tags.join(", "),
      image: this.url("/static/img/opentruck-social-card.png"),
      author: this.person(p.author),
      publisher: { "@id": this.url("/#org") },
      isPartOf: { "@id": this.url("/blog#blog") },
    });
  }

  page(name: string, path: string, type = "WebPage", extra: object = {}): object {
    return this.graph(this.crumbs([["Home", "/"], [name, path]]), { "@type": type, name, url: this.url(path), ...extra });
  }

  doc(name: string, path: string): object {
    return this.graph(this.crumbs([["Home", "/"], ["Docs", "/docs"], [name, path]]), { "@type": "TechArticle", headline: name, url: this.url(path), publisher: { "@id": this.url("/#org") } });
  }

  team(groups: TeamGroup[]): object {
    const members = groups.flatMap((g) => g.members.map((m) => ({
      "@type": "Person",
      name: m.name,
      ...(m.role ? { description: m.role } : {}),
      ...(m.links && Object.values(m.links).some(Boolean) ? { sameAs: Object.values(m.links).filter(Boolean) } : {}),
    })));
    return this.graph(this.crumbs([["Home", "/"], ["Team", "/team"]]), {
      "@type": "WebPage", name: "Team", url: this.url("/team"),
      about: { "@id": this.url("/#org") },
    }, { "@id": this.url("/#org"), member: members });
  }

  sitemap(posts: Post[], lastBlog: string, docs: DocPage[], lists: string[]): string {
    const rows: [string, string][] = [
      ["/", [lastBlog, PROGRESS_UPDATED].sort().at(-1)!],
      ["/progress", PROGRESS_UPDATED],
      ["/blog", lastBlog],
      ["/about", PROGRESS_UPDATED],
      ["/privacy", ""],
      ["/map", ""],
      ...(this.c.clientUrl ? [["/downloads", ""] as [string, string]] : []),
      ["/why", PROGRESS_UPDATED],
      ["/competitors", COMPETITORS_CHECKED],
      ["/team", PROGRESS_UPDATED],
      ["/docs", ""],
      ["/docs/all", ""],
      ...["/docs/models", "/docs/names", ...lists].map((p): [string, string] => [p, ""]),
      ...docs.map((d): [string, string] => [d.path, ""]),
      ...posts.map((p): [string, string] => [`/blog/${p.slug}`, p.updated ?? p.date]),
    ];
    const urls = rows.map(([path, mod]) => `  <url><loc>${xml(this.url(path))}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ""}</url>`);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  }

  // Search engines and AI answer engines are welcome: the site is public on purpose.
  robots(): string {
    const bots = ["Googlebot", "Bingbot", "Google-Extended", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot",
      "Claude-User", "PerplexityBot", "Applebot", "Applebot-Extended", "DuckDuckBot"];
    return [...bots.map((b) => `User-agent: ${b}\nAllow: /\n`), "User-agent: *\nAllow: /\n", `Sitemap: ${this.url("/sitemap.xml")}\n`].join("\n");
  }

  llms(posts: Post[], docs: DocPage[]): string {
    const lines = [
      "# opentruck",
      "",
      "> opentruck is a multiplayer mod for American Truck Simulator that you host yourself (GPL-3.0). Server owners",
      "> script their server with Luau plugins (jobs, chat commands, props, rules).",
      "> Shared AI traffic, where every player sees the same cars and cars hand over between players, is in development.",
      "> It has no connection to SCS Software or TruckersMP.",
      "",
      ...facts.map((f) => `- ${f.k}: ${f.v}`),
      ...(this.c.communityUrl ? [`- Discord: ${this.c.communityUrl}`] : []),
      "",
      "## Pages",
      "",
      `- [Home](${this.url("/")}): what opentruck is and why, what works, questions`,
      `- [Progress](${this.url("/progress")}): every feature and whether it works in the game yet`,
      `- [Live map](${this.url("/map")}): the servers and players that are on right now`,
      `- [About](${this.url("/about")}): how it works and who makes it`,
      `- [Why opentruck](${this.url("/why")}): reasons to pick it over the other projects, and reasons not to yet`,
      `- [Competitors](${this.url("/competitors")}): TruckersMP, SCS Convoy and other multiplayer projects next to opentruck`,
      ...(this.c.clientUrl ? [`- [Downloads](${this.url("/downloads")}): the client and the server`] : []),
      `- [Team](${this.url("/team")}): the people who build and test it`,
      `- [Dev log](${this.url("/blog")}): development notes, newest first ([RSS](${this.url("/blog/feed.xml")}))`,
      "",
      "## Docs",
      "",
      "A * in the docs marks something planned that is not in the game yet.",
      "",
      `- [Everything in the API](${this.url("/docs/all")}): every function and event, with links`,
      `- [Models](${this.url("/docs/models")}): paths, sizes and pictures of the game's models, for props`,
      `- [Names for jobs](${this.url("/docs/names")}): short names of the game's cities, companies and cargo`,
      ...docs.map((d) => `- [${d.title}](${this.url(d.path)}): ${d.description}`),
      "",
      "## Dev log posts",
      "",
      ...posts.map((p) => `- [${p.title}](${this.url(`/blog/${p.slug}`)}): ${p.description}`),
      "",
      "## Feature status",
      "",
      ...progress.flatMap((g) => g.rows.map((r) => `- ${r.feature}: ${STATE_LABEL[r.state]} ${r.note ? ` (${r.note})` : ""}`)),
      "",
    ];
    return lines.join("\n");
  }

  feed(posts: Post[]): string {
    const items = posts.slice(0, 20).map((p) => [
      "    <item>",
      `      <title>${xml(p.title)}</title>`,
      `      <link>${xml(this.url(`/blog/${p.slug}`))}</link>`,
      `      <guid isPermaLink="true">${xml(this.url(`/blog/${p.slug}`))}</guid>`,
      `      <pubDate>${new Date(p.date + "T12:00:00Z").toUTCString()}</pubDate>`,
      `      <description>${xml(p.description)}</description>`,
      `      <content:encoded><![CDATA[${p.html.replace(/]]>/g, "]]]]><![CDATA[>")}]]></content:encoded>`,
      ...p.tags.map((t) => `      <category>${xml(t)}</category>`),
      "    </item>",
    ].join("\n"));
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>opentruck dev log</title>
    <link>${xml(this.url("/blog"))}</link>
    <atom:link href="${xml(this.url("/blog/feed.xml"))}" rel="self" type="application/rss+xml"/>
    <description>Notes from building opentruck, a multiplayer mod for American Truck Simulator.</description>
    <language>en</language>
${items.join("\n")}
  </channel>
</rss>
`;
  }
}
