import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";

/** A crossing, longer for better hours, with the best one in yellow. */
const STRIPES = [40, 60, 110, 190, 230, 210, 150, 90, 60, 50, 60, 100, 160, 200, 170, 110, 60];

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getCollection("blog");
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { title: post.data.title },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const { title } = props as { title: string };

  // Escape XML entities
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const titleLines = wrapText(title, 30);
  const font = `font-family="Overpass, 'Helvetica Neue', Arial, sans-serif" fill="#f4f2ea"`;

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#1d1e22"/>
  ${STRIPES.map((h, i) => `<rect x="${72 + i * 63}" y="${590 - h}" width="42" height="${h}" fill="${i === 4 ? "#ffc417" : "#f4f2ea"}"/>`).join("")}
  <text x="72" y="92" ${font} font-weight="800" font-size="30">Should I Run</text>
  ${titleLines.map((line, i) => `<text x="72" y="${184 + i * 70}" ${font} font-weight="900" font-size="64" letter-spacing="-2">${esc(line)}</text>`).join("\n  ")}
</svg>`;

  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml" },
  });
};

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (current.length + word.length + 1 > maxChars && current.length > 0) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3); // max 3 lines
}
