import { readWebsite, siteContext, type MediaResult } from "./sikk";

export type ConnectorId = "google" | "pinterest" | "spotify" | "tiktok" | "youtube";
export type ConnectorConfig = { enabled: boolean; key: string; cx: string };
export type Connectors = Record<ConnectorId, ConnectorConfig>;
export const DEFAULT_CONNECTORS: Connectors = {
  google: { enabled: true, key: "", cx: "" },
  pinterest: { enabled: true, key: "", cx: "" },
  spotify: { enabled: true, key: "", cx: "" },
  tiktok: { enabled: true, key: "", cx: "" },
  youtube: { enabled: true, key: "", cx: "" },
};

const cleanQuery = (text: string) => text
  .replace(/https?:\/\/\S+/g, " ")
  .replace(/\b(me )?(manda|mande|mostra|mostre|busca|busque|procura|procure|pesquisa|pesquise|crie|cria|use|usando|no|na|do|da|um|uma|vídeo|video|imagem|imagens|foto|fotos|site|sobre)\b/gi, " ")
  .replace(/\s+/g, " ").trim().slice(0, 180) || text.slice(0, 180);

export function isMediaUrl(url: string) {
  return /(?:youtube\.com\/(?:watch|shorts)|youtu\.be\/|tiktok\.com\/.+\/video\/)/i.test(url);
}

export function wantsMedia(text: string) {
  return /\b(vídeo|video|música|musica|músicas|musicas|spotify|youtube|tiktok|pinterest)\b/i.test(text) || /https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|tiktok\.com)/i.test(text);
}

export function wantsImagesForSite(text: string) {
  return /\b(site|landing page|página|pagina|portfólio|portfolio|loja|blog)\b/i.test(text) && !/\b(sem imagens|sem fotos|só texto|so texto)\b/i.test(text);
}

async function jsonFetch(url: string, signal: AbortSignal, headers?: Record<string, string>) {
  const response = await fetch(url, { signal, ...(headers ? { headers } : {}) });
  if (!response.ok) throw new Error(`O conector respondeu ${response.status}. Confira a credencial e os limites da API.`);
  return await response.json() as unknown;
}

export function parseYouTubeResponse(value: unknown): MediaResult[] {
  const items = (value as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw): MediaResult[] => {
    const item = raw as { id?: { videoId?: string }; snippet?: { title?: string; description?: string; thumbnails?: { high?: { url?: string }; medium?: { url?: string } } } };
    const id = item.id?.videoId;
    if (!id) return [];
    return [{ source: "YouTube", title: item.snippet?.title || "Vídeo do YouTube", url: `https://www.youtube.com/watch?v=${id}`, image: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, description: item.snippet?.description }];
  });
}

export function parseGoogleImages(value: unknown): MediaResult[] {
  const items = (value as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw): MediaResult[] => {
    const item = raw as { title?: string; link?: string; image?: { contextLink?: string } };
    if (!item.link || !/^https:\/\//.test(item.link)) return [];
    return [{ source: "Google Imagens", title: item.title || "Imagem encontrada", url: item.image?.contextLink || item.link, image: item.link }];
  });
}

export function parsePinterest(value: unknown): MediaResult[] {
  const items = (value as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw): MediaResult[] => {
    const item = raw as { title?: string; description?: string; link?: string; id?: string; media?: { images?: Record<string, { url?: string }> } };
    const images = Object.values(item.media?.images ?? {});
    const image = images.find((entry) => entry.url?.startsWith("https://"))?.url;
    const url = item.link || (item.id ? `https://www.pinterest.com/pin/${item.id}/` : "");
    if (!url) return [];
    return [{ source: "Pinterest", title: item.title || "Pin encontrado", url, image, description: item.description }];
  });
}

export function parseSpotify(value: unknown): MediaResult[] {
  const root = value as { tracks?: { items?: unknown }; episodes?: { items?: unknown }; shows?: { items?: unknown } };
  const groups = [root.tracks?.items, root.episodes?.items, root.shows?.items];
  return groups.flatMap((items) => Array.isArray(items) ? items.flatMap((raw): MediaResult[] => {
    const item = raw as { name?: string; external_urls?: { spotify?: string }; album?: { images?: { url?: string }[] }; images?: { url?: string }[]; artists?: { name?: string }[]; description?: string };
    if (!item.external_urls?.spotify) return [];
    return [{ source: "Spotify", title: item.name || "Faixa do Spotify", url: item.external_urls.spotify, image: item.album?.images?.[0]?.url || item.images?.[0]?.url, description: item.artists?.map((artist) => artist.name).join(", ") || item.description }];
  }) : []).slice(0, 4);
}

async function oEmbed(url: string, source: "YouTube" | "TikTok", signal: AbortSignal): Promise<MediaResult> {
  const endpoint = source === "YouTube" ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}` : `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
  const value = await jsonFetch(endpoint, signal) as { title?: string; thumbnail_url?: string; author_name?: string };
  return { source, title: value.title || `Conteúdo do ${source}`, url, image: value.thumbnail_url, description: value.author_name };
}

function markdownLinks(markdown: string, pattern: RegExp) {
  const found: { title: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const match of markdown.matchAll(/\[([^\]]+)]\((https?:\/\/[^)]+)\)/g)) {
    const title = (match[1] || "").trim(); const url = (match[2] || "").replace(/&amp;/g, "&");
    if (pattern.test(url) && !seen.has(url)) { seen.add(url); found.push({ title, url }); }
    if (found.length >= 4) break;
  }
  return found;
}

/** Keyless public search: reads a results page and keeps only links of the wanted site. */
async function publicLinks(query: string, site: string, pattern: RegExp, signal: AbortSignal) {
  const markdown = await readWebsite(`https://www.google.com/search?q=${encodeURIComponent(`${query} site:${site}`)}`, signal);
  return markdownLinks(markdown, pattern);
}

async function pinterestPublic(query: string, signal: AbortSignal): Promise<MediaResult[]> {
  const links = await publicLinks(query, "pinterest.com/pin", /pinterest\.[a-z.]+\/pin\//i, signal);
  return links.map((link) => ({ source: "Pinterest", title: link.title || query, url: link.url }));
}

async function spotifyPublic(query: string, signal: AbortSignal): Promise<MediaResult[]> {
  const links = await publicLinks(query, "open.spotify.com", /open\.spotify\.com\/(?:track|episode|show|album|playlist)\//i, signal);
  return await Promise.all(links.map(async (link) => {
    try {
      const value = await jsonFetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(link.url)}`, signal) as { title?: string; thumbnail_url?: string };
      return { source: "Spotify", title: value.title || link.title, url: link.url, image: value.thumbnail_url };
    } catch { return { source: "Spotify", title: link.title || query, url: link.url }; }
  }));
}

async function readerSearch(query: string, site: "youtube.com" | "tiktok.com", signal: AbortSignal) {
  const url = `https://www.google.com/search?q=${encodeURIComponent(`${query} site:${site}`)}`;
  const markdown = await readWebsite(url, signal);
  const pattern = site === "youtube.com" ? /(?:youtube\.com\/watch\?v=|youtube\.com\/shorts\/)/i : /tiktok\.com\/.+\/video\//i;
  const links = markdownLinks(markdown, pattern);
  return await Promise.all(links.slice(0, 4).map(async (link) => {
    try { return await oEmbed(link.url, site === "youtube.com" ? "YouTube" : "TikTok", signal); }
    catch {
      const videoId = /[?&]v=([\w-]+)/.exec(link.url)?.[1];
      return { source: site === "youtube.com" ? "YouTube" : "TikTok", title: link.title || query, url: link.url, ...(videoId ? { image: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` } : {}) };
    }
  }));
}

async function youtubeSearch(query: string, config: ConnectorConfig, signal: AbortSignal) {
  if (config.key) {
    const value = await jsonFetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=4&q=${encodeURIComponent(query)}&key=${encodeURIComponent(config.key)}`, signal);
    return parseYouTubeResponse(value);
  }
  return readerSearch(query, "youtube.com", signal);
}

async function googleImages(query: string, config: ConnectorConfig, signal: AbortSignal) {
  if (!config.key || !config.cx) return wikimediaImages(query, signal);
  const value = await jsonFetch(`https://www.googleapis.com/customsearch/v1?searchType=img&num=6&q=${encodeURIComponent(query)}&key=${encodeURIComponent(config.key)}&cx=${encodeURIComponent(config.cx)}`, signal);
  return parseGoogleImages(value);
}

async function pinterestSearch(query: string, config: ConnectorConfig, signal: AbortSignal) {
  if (!config.key) return pinterestPublic(query, signal);
  const value = await jsonFetch(`https://api.pinterest.com/v5/search/pins?query=${encodeURIComponent(query)}&page_size=6`, signal, { Authorization: `Bearer ${config.key}` });
  return parsePinterest(value);
}

async function spotifySearch(query: string, config: ConnectorConfig, signal: AbortSignal) {
  if (!config.key) return spotifyPublic(query, signal);
  const value = await jsonFetch(`https://api.spotify.com/v1/search?type=track,episode,show&limit=4&q=${encodeURIComponent(query)}`, signal, { Authorization: `Bearer ${config.key}` });
  return parseSpotify(value);
}

async function wikimediaImages(query: string, signal: AbortSignal): Promise<MediaResult[]> {
  const value = await jsonFetch(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`filetype:bitmap ${query}`)}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json&origin=*`, signal) as { query?: { pages?: Record<string, { title?: string; imageinfo?: { thumburl?: string; url?: string; descriptionurl?: string }[] }> } };
  return Object.values(value.query?.pages ?? {}).flatMap((page): MediaResult[] => {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl && !info?.url) return [];
    return [{ source: "Wikimedia Commons", title: page.title?.replace(/^File:/, "") || query, url: info.descriptionurl || info.url || "", image: info.thumburl || info.url }];
  });
}

export type MediaCollection = { results: MediaResult[]; context: string; errors: string[] };

/** Calls official provider APIs directly in the browser; credentials never leave local storage except for that provider. */
export async function collectMedia(text: string, connectors: Connectors, signal: AbortSignal, forSite = false): Promise<MediaCollection> {
  const query = cleanQuery(text);
  const jobs: Promise<MediaResult[]>[] = [];
  const errors: string[] = [];
  const run = (name: string, job: Promise<MediaResult[]>) => jobs.push(job.catch((error) => { errors.push(`${name}: ${error instanceof Error ? error.message : "falha na busca"}`); return []; }));
  const urls = text.match(/https?:\/\/[^\s<>"')\]]+/g) ?? [];
  for (const raw of urls) {
    const url = raw.replace(/[.,;:!?]+$/, "");
    if (/youtube\.com|youtu\.be\//i.test(url) && connectors.youtube.enabled) run("YouTube", oEmbed(url, "YouTube", signal).then((item) => [item]));
    if (/tiktok\.com\/.+\/video\//i.test(url) && connectors.tiktok.enabled) run("TikTok", oEmbed(url, "TikTok", signal).then((item) => [item]));
  }
  if (!forSite) {
    if (connectors.youtube.enabled && (!/tiktok/i.test(text) || /youtube/i.test(text))) run("YouTube", youtubeSearch(query, connectors.youtube, signal));
    if (/tiktok/i.test(text) && connectors.tiktok.enabled && !urls.some(isMediaUrl)) run("TikTok", readerSearch(query, "tiktok.com", signal));
    if (connectors.spotify.enabled && /spotify|música|musica|álbum|album|faixa|podcast/i.test(text)) run("Spotify", spotifySearch(query, connectors.spotify, signal));
    if (connectors.pinterest.enabled && /pinterest/i.test(text)) run("Pinterest", pinterestSearch(query, connectors.pinterest, signal));
    if (connectors.google.enabled && /google|imagem|foto/i.test(text)) run("Google Imagens", googleImages(query, connectors.google, signal));
  } else {
    if (connectors.google.enabled) run("Google Imagens", googleImages(query, connectors.google, signal));
    if (connectors.pinterest.enabled && connectors.pinterest.key) run("Pinterest", pinterestSearch(query, connectors.pinterest, signal));
    if (!connectors.google.enabled) run("Wikimedia Commons", wikimediaImages(query, signal));
  }
  const groups = await Promise.all(jobs);
  const results = [...new Map(groups.flat().filter((item) => item.url).map((item) => [item.url, item])).values()].slice(0, forSite ? 8 : 6);
  const context = results.length ? `\n\n<mídias_encontradas>\n${results.map((item) => `- Fonte: ${item.source}\n  Título: ${item.title}\n  Link: ${item.url}\n  Capa/imagem: ${item.image || "não disponível"}`).join("\n")}\n</mídias_encontradas>\nUse somente estas URLs reais. Para pedidos de mídia, apresente título e link; para sites, use as imagens relevantes com alt descritivo.` : "";
  return { results, context, errors };
}

export async function searchWeb(query: string, signal: AbortSignal) {
  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  return siteContext(url, await readWebsite(url, signal));
}
