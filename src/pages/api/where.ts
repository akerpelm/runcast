import type { APIRoute } from "astro";
import { placeFromCloudflare, type CloudflarePlace } from "@/lib/geo";

export const prerender = false;

/** The visitor's approximate place, as Cloudflare estimates it from their connection. Nothing is stored. */
export const GET: APIRoute = ({ request }) => {
  const { cf } = request as Request & { cf?: CloudflarePlace };
  const place = placeFromCloudflare(cf);
  const headers = { "Cache-Control": "private, no-store" };
  return place ? Response.json(place, { headers }) : new Response(null, { status: 404, headers });
};
