import sharp from "sharp";
import { describe, expect, it } from "vitest";
import Image, { contentType, size } from "@/app/opengraph-image";

/** Meta asks for link preview pictures "under 600KB", or WhatsApp may leave them out. */
const WHATSAPP_LIMIT = 600_000;

describe("share image", () => {
  it("is light enough for WhatsApp, and is the type and size the page tags say", async () => {
    const response = await Image();
    const picture = Buffer.from(await response.arrayBuffer());
    const { format, width, height } = await sharp(picture).metadata();

    expect(picture.byteLength).toBeLessThan(WHATSAPP_LIMIT);
    expect(response.headers.get("content-type")).toBe(contentType);
    expect(`image/${format}`).toBe(contentType);
    expect({ width, height }).toEqual(size);
  });

  it("is never served from an old copy, so its words follow `profile`", async () => {
    const response = await Image();

    expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });
});
