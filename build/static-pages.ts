// Vite-plugin: én HTML-fil pr. side, plus sitemap.xml.
//
// GitHub Pages svarer 404 på enhver adresse, der ikke findes som fil. Siden
// virkede alligevel, fordi 404.html indeholder hele appen, men statuskoden var
// 404, og så indekserer Google den ikke, og annoncer kan blive afvist. Med en
// rigtig fil pr. adresse er svaret 200, og hver side får sin egen titel og
// beskrivelse i den HTML, som Google og delinger på sociale medier læser.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { missingCompanyInfo } from "../src/data/company";
import { PAGES, SITE_URL, postMeta, type PageMeta } from "../src/data/seo";
import { parseFrontmatter } from "../src/lib/frontmatter";

const POSTS_DIR = "src/content/posts";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Erstat præcis ét sted, og fejl højlydt, hvis index.html er ændret. */
function replaceOnce(html: string, pattern: RegExp, value: string): string {
  if (!pattern.test(html)) throw new Error(`index.html mangler ${pattern}`);
  // Funktion frem for streng, så "$" i en titel ikke tolkes som en gruppe.
  return html.replace(pattern, () => value);
}

export function renderPage(template: string, page: PageMeta): string {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const url = `${SITE_URL}${page.path}`;
  let html = replaceOnce(template, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = replaceOnce(html, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${description}" />`);
  html = replaceOnce(html, /<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  html = replaceOnce(html, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${title}" />`);
  html = replaceOnce(html, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${description}" />`);
  html = replaceOnce(html, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  return html;
}

function readPosts(root: string) {
  return readdirSync(join(root, POSTS_DIR))
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { meta } = parseFrontmatter(readFileSync(join(root, POSTS_DIR, f), "utf8"));
      return {
        page: postMeta(slug, meta.title ?? slug, meta.description ?? ""),
        date: meta.date,
      };
    });
}

export function staticPages(): Plugin {
  let root = "";
  let outDir = "";
  return {
    name: "static-pages",
    apply: "build",
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(join(outDir, "index.html"), "utf8");
      const posts = readPosts(root);
      const entries = [...PAGES.map((page) => ({ page, date: undefined })), ...posts];

      const write = (file: string, content: string) => {
        const target = join(outDir, file);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, content);
      };

      for (const { page } of entries) {
        const html = renderPage(template, page);
        if (page.path === "/") {
          write("index.html", html);
          continue;
        }
        write(`${page.path.slice(1)}.html`, html);
        // Også som mappe, så adressen med skråstreg til sidst svarer 200.
        write(`${page.path.slice(1)}/index.html`, html);
      }

      const urls = entries
        .map(({ page, date }) =>
          `  <url><loc>${SITE_URL}${page.path}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`)
        .join("\n");
      write(
        "sitemap.xml",
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );

      const missing = missingCompanyInfo();
      if (missing.length > 0) {
        this.warn(`Mangler i src/data/company.ts før lancering: ${missing.join(", ")}`);
      }
    },
  };
}
