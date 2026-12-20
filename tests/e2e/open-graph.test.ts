import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

for (const [path, name] of [
  ["/", "generate-key-pair"],
  ["/encrypt/", "encrypt"],
  ["/decrypt/", "decrypt"],
]) {
  test(`${name} has one landscape preview and a seekable video`, async ({
    page,
    request,
  }) => {
    await page.goto(path);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      `https://secretdrop.io${path}`,
    );
    const image = page.locator('meta[property="og:image"]');
    await expect(image).toHaveCount(1);
    await expect(
      page.locator('meta[property="og:image:width"]'),
    ).toHaveAttribute("content", "1200");
    await expect(
      page.locator('meta[property="og:image:height"]'),
    ).toHaveAttribute("content", "675");
    const imageUrl = new URL((await image.getAttribute("content"))!);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      imageUrl.href,
    );
    const poster = await request.get(imageUrl.pathname);
    expect(poster.status()).toBe(200);
    expect(poster.headers()["content-type"]).toBe("image/png");
    const expected = await readFile(`src/assets/open-graph/${name}.png`);
    expect((await poster.body()).equals(expected)).toBe(true);

    const video = page.locator('meta[property="og:video"]');
    const url = new URL((await video.getAttribute("content"))!);
    expect(url.origin).toBe("https://secretdrop.io");
    const file = await readFile(`src/assets/open-graph/${name}.mp4`);
    const { length } = file;
    for (const [range, start, end] of [
      ["0-1", 0, 1],
      ["-32", length - 32, length - 1],
      [`${length - 16}-`, length - 16, length - 1],
    ] as const) {
      const response = await request.get(url.pathname, {
        headers: { Range: `bytes=${range}` },
      });
      expect(response.status()).toBe(206);
      expect(response.headers()).toMatchObject({
        "accept-ranges": "bytes",
        "content-type": "video/mp4",
        "content-range": `bytes ${start}-${end}/${length}`,
        "content-length": String(end - start + 1),
      });
      expect(await response.body()).toEqual(file.subarray(start, end + 1));
    }

    const invalid = await request.get(url.pathname, {
      headers: { Range: `bytes=${length}-` },
    });
    expect(invalid.status()).toBe(416);
    expect(invalid.headers()["content-range"]).toBe(`bytes */${length}`);
  });
}
