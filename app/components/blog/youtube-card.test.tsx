import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { parseYouTube, thumbnailUrl, videoId, watchUrl, YouTubeCard } from "./youtube-card";

const ID = "ZpDQJnI4OhU";

describe("videoId", () => {
  it.each([
    [ID],
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://www.youtube.com/watch?v=${ID}&t=42s`],
    [`https://m.youtube.com/watch?v=${ID}`],
    [`https://youtu.be/${ID}`],
    [`https://youtu.be/${ID}?si=abc`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`https://www.youtube.com/embed/${ID}`],
    [`https://www.youtube-nocookie.com/embed/${ID}`],
  ])("reads the id from %s", (input) => {
    expect(videoId(input)).toBe(ID);
  });

  it.each([
    ["not a video"],
    ["https://vimeo.com/123456789"],
    ["https://www.youtube.com/watch"],
    ["https://www.youtube.com/@MaryJBligeVEVO"],
    ["https://evil.example/watch?v=ZpDQJnI4OhU"],
    ["ZpDQJnI4Oh"],
    ["https://www.youtube.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs"],
  ])("rejects %s", (input) => {
    expect(videoId(input)).toBeNull();
  });
});

describe("parseYouTube", () => {
  it("reads url and title keys", () => {
    expect(
      parseYouTube(
        `url: https://www.youtube.com/watch?v=${ID}\ntitle: Mary J. Blige & U2, "One"\n`,
      ),
    ).toEqual({ id: ID, title: 'Mary J. Blige & U2, "One"' });
  });

  it("takes a lone link as the url and falls back to a generic title", () => {
    expect(parseYouTube(`https://youtu.be/${ID}\n`)).toEqual({
      id: ID,
      title: "Watch on YouTube",
    });
  });

  it("keeps a colon inside the title", () => {
    expect(parseYouTube(`id: ${ID}\ntitle: One: live in Dublin`)?.title).toBe(
      "One: live in Dublin",
    );
  });

  it("returns null without a valid video", () => {
    expect(parseYouTube("title: nothing to watch")).toBeNull();
    expect(parseYouTube("url: https://vimeo.com/1")).toBeNull();
    expect(parseYouTube("")).toBeNull();
  });
});

describe("YouTubeCard", () => {
  it("links out to the watch page with the thumbnail and title, and loads no player", () => {
    const { container } = render(
      <YouTubeCard source={`url: https://youtu.be/${ID}\ntitle: Mary J. Blige & U2, "One"`} />,
    );

    const link = screen.getByRole("link", {
      name: 'Mary J. Blige & U2, "One", on YouTube (opens in a new tab)',
    });
    expect(link.getAttribute("href")).toBe(watchUrl(ID));
    expect(link.getAttribute("href")).toBe(`https://www.youtube.com/watch?v=${ID}`);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");

    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toBe(thumbnailUrl(ID));
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText("Watch on YouTube ↗")).toBeTruthy();
  });

  it("renders nothing for a fence without a valid video", () => {
    const { container } = render(<YouTubeCard source="title: no video here" />);
    expect(container.innerHTML).toBe("");
  });
});
