import { codeToHtml } from "shiki";

const MAX_CACHE = 1500;
const htmlCache = new Map();

async function highlightOne(code, language) {
  const lang = language || "tsx";
  const key = `${lang}\0${code}`;
  const cached = htmlCache.get(key);
  if (cached !== undefined) return cached;

  const html = await codeToHtml(code, {
    lang,
    theme: "github-light-high-contrast",
  });

  if (htmlCache.size >= MAX_CACHE) {
    const oldest = htmlCache.keys().next().value;
    if (oldest !== undefined) htmlCache.delete(oldest);
  }
  htmlCache.set(key, html);

  return html;
}

export async function POST(req) {
  const body = await req.json();

  if (Array.isArray(body?.items)) {
    const results = await Promise.all(
      body.items.map(async (item) => ({
        key: item.key,
        html: await highlightOne(item.code ?? "", item.language),
      })),
    );
    return Response.json({ results });
  }

  const html = await highlightOne(body?.code ?? "", body?.language);
  return Response.json({ html });
}
