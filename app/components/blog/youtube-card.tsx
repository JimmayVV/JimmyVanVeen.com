/**
 * Renders a ```youtube fenced block as a link card: the video's thumbnail, a
 * play mark and its title, all linking out to YouTube.
 *
 * A post body is plain markdown with raw HTML stripped (see coverage-grid.tsx),
 * so a fence is the only way a post can ask for a video. The card is a link,
 * not a player: nothing from YouTube loads until the reader taps it, and a
 * plain youtube.com watch link opens the YouTube app on phones that have it.
 *
 *     ```youtube
 *     url: https://www.youtube.com/watch?v=ZpDQJnI4OhU
 *     title: Mary J. Blige & U2, "One"
 *     ```
 *
 * `url` takes a watch, youtu.be, shorts or embed link, or a bare video id.
 * `title` is optional and falls back to "Watch on YouTube".
 */

export type YouTubeSpec = {
  id: string;
  title: string;
};

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const FALLBACK_TITLE = "Watch on YouTube";

/** The 11-character video id in a YouTube link or bare id, or null. */
export function videoId(input: string): string | null {
  const value = input.trim();
  if (VIDEO_ID.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = url.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, first, second] = url.pathname.split("/");
    candidate =
      first === "watch"
        ? url.searchParams.get("v")
        : first === "shorts" || first === "embed" || first === "live"
          ? (second ?? null)
          : null;
  }
  // `/embed/videoseries?list=…` is a playlist, and "videoseries" happens to be
  // 11 id-shaped characters, so it has to be refused by name.
  if (candidate === "videoseries") return null;
  return candidate !== null && VIDEO_ID.test(candidate) ? candidate : null;
}

/**
 * `key: value` per line, like the coverage fence; a single bare line is read as
 * the url. Returns null when no valid video id is found.
 */
export function parseYouTube(source: string): YouTubeSpec | null {
  let id: string | null = null;
  let title = FALLBACK_TITLE;
  const lines = source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
  for (const line of lines) {
    const match = /^(url|id|title)\s*:\s*(.+)$/i.exec(line);
    const key = match?.[1]?.toLowerCase();
    const value = match?.[2]?.trim();
    if (key === "title" && value) title = value;
    else if ((key === "url" || key === "id") && value) id = videoId(value);
    else if (match === null && lines.length === 1) id = videoId(line);
  }
  return id === null ? null : { id, title };
}

export function watchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** hqdefault exists for every video; maxresdefault does not. */
export function thumbnailUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function YouTubeCard({ source }: { source: string }) {
  const spec = parseYouTube(source);
  if (spec === null) return null;
  return (
    <figure className="youtube-card">
      <a
        className="youtube-card-link"
        href={watchUrl(spec.id)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${spec.title}, on YouTube (opens in a new tab)`}
      >
        <span className="plate-frame youtube-card-frame">
          <img
            src={thumbnailUrl(spec.id)}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
          />
          <span className="youtube-card-play" aria-hidden="true">
            <svg viewBox="0 0 68 48" width="68" height="48">
              <rect width="68" height="48" rx="12" />
              <path d="M27 15v18l16-9z" />
            </svg>
          </span>
        </span>
        <span className="youtube-card-caption">
          <span className="youtube-card-title">{spec.title}</span>
          <span className="youtube-card-cta">Watch on YouTube ↗</span>
        </span>
      </a>
    </figure>
  );
}
