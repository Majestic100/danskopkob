import { useEffect } from "react";
import { SITE_URL, type PageMeta } from "@/data/seo";

function setAttr(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value);
}

/** Opdatér titel, beskrivelse og canonical ved sideskift i browseren. */
export function usePageMeta(meta: PageMeta | undefined) {
  const { path, title, description } = meta ?? {};
  useEffect(() => {
    if (!path || !title || !description) return;
    const url = `${SITE_URL}${path}`;
    document.title = title;
    setAttr('meta[name="description"]', "content", description);
    setAttr('link[rel="canonical"]', "href", url);
    setAttr('meta[property="og:title"]', "content", title);
    setAttr('meta[property="og:description"]', "content", description);
    setAttr('meta[property="og:url"]', "content", url);
  }, [path, title, description]);
}
