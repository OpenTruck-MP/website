// Handlebars helpers. Handlebars passes its options object as the last argument, so variadic helpers drop it.
import Handlebars from "handlebars";
import { STATE_LABEL, type State } from "./content.ts";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const helpers = {
  // "2026-10-18" -> "October 18, 2026" (dates are calendar days; no time zone involved)
  longDate(v: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? ""));
    return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : "";
  },
  shortDate(v: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? ""));
    return m ? `${MONTHS[Number(m[2]) - 1].slice(0, 3)} ${Number(m[3])}` : "";
  },
  stateLabel: (s: State): string => STATE_LABEL[s] ?? s,
  // "https://client.opentruck.xyz/" -> "client.opentruck.xyz", for link text
  host(v: string): string { try { return new URL(v).host; } catch { return String(v ?? ""); } },
  // JSON-LD inside <script>: escape "<" so a value can never close the tag
  jsonld: (v: unknown): Handlebars.SafeString =>
    new Handlebars.SafeString(`<script type="application/ld+json">${JSON.stringify(v).replace(/</g, "\\u003c")}</script>`),
  eq: (a: unknown, b: unknown): boolean => a === b,
  or: (a: unknown, b: unknown): boolean => Boolean(a || b),
  // {{> (concat "icon-" name)}}: build a partial name
  concat: (...args: unknown[]): string => args.slice(0, -1).join(""),
  year: (): number => new Date().getFullYear(),
};
