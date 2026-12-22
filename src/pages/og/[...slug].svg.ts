import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { SUMMIT, ridges } from "@/lib/scene/ridge";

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
  const [far, mid, near] = ridges(1200, 300);
  const font = `font-family="Geologica, 'Helvetica Neue', Arial, sans-serif" fill="#16233f"`;

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8eb2ca"/><stop offset=".8" stop-color="#fad0ac"/></linearGradient>
    <linearGradient id="slope" x1="0" x2="0" y1="0" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b5835f"/><stop offset=".45" stop-color="#b79a5f"/><stop offset=".75" stop-color="#75935a"/><stop offset="1" stop-color="#21665e"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <g transform="translate(0 330)">
    <path d="${far?.area}" fill="#a9b9b4" opacity=".45"/>
    <path d="${mid?.area}" fill="#a9b9b4"/>
    <path d="${near?.area}" fill="url(#slope)"/>
    <g transform="translate(${SUMMIT.x * 1200} ${SUMMIT.y * 300})"><path d="M0 0V-44" stroke="#16233f" stroke-width="3"/><path d="M1-44 28-34 1-24Z" fill="#b80f77"/></g>
  </g>
  <text x="72" y="92" ${font} font-weight="600" font-size="30">Should I Run</text>
  ${titleLines.map((line, i) => `<text x="72" y="${184 + i * 70}" ${font} font-weight="700" font-size="64" letter-spacing="-2">${esc(line)}</text>`).join("\n  ")}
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
