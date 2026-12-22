import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env";
import { getDatabase } from "../app/lib/mongodb.js";
import { readFileSync } from "node:fs";

const brandFontFallbacks = JSON.parse(readFileSync(new URL("../app/lib/brand-font-fallbacks.json", import.meta.url), "utf8"));

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const directory = path.join(process.cwd(), "public", "brand-fonts");
const manifestPath = path.join(directory, "manifest.json");
const cssPath = path.join(directory, "fonts.css");
const userAgent = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const hash = (value) => createHash("sha256").update(value).digest("hex").slice(0, 24);
const aliases = new Map([["geist sans", "Geist"]]);
const cssString = (value) => '"' + value.replace(/[\\"\n\r\f]/g, (char) =>
  "\\" + char.codePointAt(0).toString(16) + " ") + '"';

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, "utf8"));
  } catch {
    return {};
  }
}

async function validFont(filename) {
  if (!/^[a-f0-9]{24}\.woff2$/.test(filename ?? "")) return false;
  try {
    return (await readFile(path.join(directory, filename))).subarray(0, 4).toString() === "wOF2";
  } catch {
    return false;
  }
}

async function request(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent },
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

async function downloadFace(face, source) {
  let url;
  if (source) {
    url = new URL(typeof source === "string" ? source : source.url);
    if (url.protocol !== "https:") throw new Error("licensed font URL must use HTTPS");
  } else {
    const family = aliases.get(face.family.toLowerCase()) ?? face.family;
    const cssUrl = new URL("https://fonts.googleapis.com/css2");
    cssUrl.searchParams.set("family", face.style === "italic"
      ? `${family}:ital,wght@1,${face.weight}`
      : `${family}:wght@${face.weight}`);
    const css = await (await request(cssUrl)).text();
    const latin = css.match(/\/\* latin \*\/\s*(@font-face\s*\{[^}]+\})/)?.[1];
    const fontUrl = latin?.match(/url\((https:\/\/[^)]+)\)/)?.[1];
    if (!fontUrl) throw new Error("Google Fonts returned no Latin WOFF2 face");
    url = new URL(fontUrl);
    if (url.hostname !== "fonts.gstatic.com") throw new Error("unexpected font host");
  }
  const response = await request(url);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > 5_000_000) throw new Error("font exceeds 5 MB");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 5_000_000 || bytes.subarray(0, 4).toString() !== "wOF2") {
    throw new Error("expected a WOFF2 file under 5 MB");
  }
  const file = `${hash(bytes)}.woff2`;
  await writeFile(path.join(directory, file), bytes);
  return file;
}

async function main() {
  await mkdir(directory, { recursive: true });
  const previous = await readManifest();
  let sources;
  try {
    sources = new Map(Object.entries(JSON.parse(process.env.BRAND_FONT_SOURCES ?? "{}"))
      .map(([family, source]) => [family.toLowerCase(), source]));
  } catch {
    throw new Error("BRAND_FONT_SOURCES must be a JSON object");
  }
  const db = await getDatabase();
  const documents = await db.collection("syntaxes").find({}, {
    projection: { "brandInfo.typography": 1 },
  }).toArray();
  const faces = new Map();
  for (const document of documents) {
    const typography = document.brandInfo?.typography;
    const family = typeof typography?.fontFamily === "string" ? typography.fontFamily.trim() : "";
    if (!family) continue;
    const weight = Number.isInteger(typography.fontWeight) && typography.fontWeight >= 1 && typography.fontWeight <= 1000
      ? typography.fontWeight : 400;
    const style = typography.fontStyle === "italic" ? "italic" : "normal";
    const source = sources.get(family.toLowerCase());
    const key = hash(JSON.stringify([family, weight, style, source ?? null]));
    faces.set(key, { family, weight, style, source });
  }
  const manifest = {};
  const rules = new Map();
  let missing = 0;
  let fallbackCount = 0;
  async function ensureFace(face, source) {
    const key = hash(JSON.stringify([face.family, face.weight, face.style, source ?? null]));
    const file = manifest[key]?.file ?? (await validFont(previous[key]?.file)
      ? previous[key].file : await downloadFace(face, source));
    manifest[key] = { file };
    rules.set(key, `@font-face{font-family:${cssString(face.family)};src:url("/brand-fonts/${file}") format("woff2");font-style:${face.style};font-weight:${face.weight};font-display:swap;}`);
  }
  for (const face of faces.values()) {
    try {
      await ensureFace(face, face.source);
    } catch (error) {
      const fallback = brandFontFallbacks[face.family.toLowerCase()];
      if (fallback) {
        try {
          await ensureFace({ ...face, family: fallback }, undefined);
          fallbackCount++;
          console.warn(`[brand-fonts] ${face.family} unavailable, using ${fallback}.`);
          continue;
        } catch (fallbackError) {
          console.warn(`[brand-fonts] ${fallback} fallback failed: ${fallbackError.message}.`);
        }
      }
      missing++;
      console.warn(`[brand-fonts] ${face.family} ${face.weight} ${face.style}: ${error.message}. Provide a licensed WOFF2 via BRAND_FONT_SOURCES if needed.`);
    }
  }
  await writeFile(cssPath, [...rules.values()].join("\n") + "\n");
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`[brand-fonts] ${rules.size} faces ready, ${fallbackCount} fallbacks, ${missing} unavailable.`);
}

try {
  await main();
} finally {
  const client = await globalThis.syntaxlyMongoClientPromise?.catch(() => null);
  await client?.close();
}
