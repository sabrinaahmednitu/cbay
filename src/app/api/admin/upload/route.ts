import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { guardAdmin } from "@/lib/admin-guard";

const MAX_BYTES = 5 * 1024 * 1024;

// Detect the real file type from magic bytes instead of trusting the client's MIME type.
function sniff(buf: Buffer): "jpg" | "png" | "webp" | "gif" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  if (buf.length > 6 && ["GIF87a", "GIF89a"].includes(buf.subarray(0, 6).toString())) return "gif";
  return null;
}

export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if (g.error) return g.error;

  const form = await req.formData().catch(() => null);
  const files = form?.getAll("files").filter((f): f is File => f instanceof File) ?? [];
  if (!files.length) return Response.json({ error: "No files uploaded" }, { status: 400 });
  if (files.length > 12) return Response.json({ error: "Up to 12 images at a time" }, { status: 400 });

  // NOTE: local disk storage suits a single server. On serverless hosting, replace this
  // block with an upload to S3 / Cloudflare R2 / Vercel Blob and return that URL instead.
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });

  const urls: string[] = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) return Response.json({ error: `${file.name} is larger than 5 MB` }, { status: 413 });
    const buf = Buffer.from(await file.arrayBuffer());
    const ext = sniff(buf);
    if (!ext) return Response.json({ error: `${file.name} is not a JPG, PNG, WebP or GIF image` }, { status: 415 });
    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    await writeFile(path.join(dir, name), buf);
    urls.push(`/uploads/${name}`);
  }
  return Response.json({ urls });
}
