import type { APIContext } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

const videos = Object.values(
  import.meta.glob<string>("/src/assets/open-graph/*.mp4", {
    eager: true,
    import: "default",
  }),
);

// Workers static assets ignore Range. Apple clients probe the first two bytes
// before requesting the rest of the MP4.
export async function GET({ params, request, url }: APIContext) {
  const src = videos.find((video) => video.endsWith(`/${params.video}`));
  if (!src) return new Response(undefined, { status: 404 });

  const asset = await env.ASSETS.fetch(new URL(src, url));
  if (!asset.ok) return asset;

  const headers = new Headers(asset.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = request.headers.get("Range")?.match(/^bytes=(\d*)-(\d*)$/i);
  const ifRange = request.headers.get("If-Range");
  if (
    request.method === "HEAD" ||
    !range ||
    (!range[1] && !range[2]) ||
    (ifRange && ifRange !== headers.get("ETag"))
  ) {
    return new Response(asset.body, { headers });
  }

  const video = await asset.blob();
  const size = video.size;
  const [, first, last] = range;
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(undefined, { status: 416, headers });
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(video.slice(start, end + 1), { status: 206, headers });
}
