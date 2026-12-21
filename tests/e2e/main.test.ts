import type stream from "node:stream";
import {
  expect,
  test,
  type Download,
  type ElementHandle,
  type Page,
} from "@playwright/test";
import vectors from "../unit/fixtures/vectors.json" with { type: "json" };

test.describe("link download", () => {
  for (const type of ["encrypt", "decrypt"]) {
    test(`${type}ion link download`, async ({ page }) => {
      await page.goto("/");

      await page.waitForSelector(".loading-bar", { state: "detached" });

      const linkElement = await page.$(`#${type}ion-link-card a`);
      const link = await linkElement!.getAttribute("href");

      const card = await page.$(`#${type}ion-link-card`);

      const downloadedLink = await downloadAndGetContent(page, card!);

      expect(downloadedLink).toBe(link);
    });
  }
});

test("encrypt then decrypt text", async ({ page, context }) => {
  await page.goto("/");

  await page.waitForSelector(".loading-bar", { state: "detached" });

  const encryptLink = await page
    .locator("#encryption-link-card a")
    .getAttribute("href");
  const encryptPage = await context.newPage();
  encryptPage.on("console", console.log);
  await astroGoto(encryptPage, encryptLink!);

  const message =
    "!#$%&()*MNOPQRSTUVWXYZ[]^_`abcdefghijklmnz{|}~☇☈☉☊☋☌☍☎☏☐☑☒☓☚☛☜☝☞☟☠☡☢☣☤☥买乱乲乳乴乵乶乷乸乹乺乻乼乽癩羅蘿螺裸邏樂洛烙珞落酪駱亂👩🏼‍🦯👩‍❤️‍👨👩‍❤️‍👩👨‍❤️‍👨👩‍❤️‍💋‍👨👩‍❤️‍💋‍👩👨‍👩‍👦👨‍❤️‍💋‍👨👨‍👩‍👧👩‍👩‍👧‍👧👩‍👦👗👮🏿‍♀️👮🏿👮🏽‍♂️";

  await retry(async () => {
    const textarea = encryptPage.locator("textarea:not([readonly])");
    await textarea.clear();
    await textarea.fill(message);

    await Promise.all([
      encryptPage.waitForSelector(
        ".result-container .loading-bar .vault.encrypt",
        {
          timeout: 5 * 1000,
        },
      ),
      encryptPage.locator("button").filter({ hasText: "encrypt" }).click(),
    ]);
  }, 3);
  await expect(
    encryptPage.getByRole("button", { name: /^encrypt$/i }),
  ).toBeVisible();
  await expect(
    encryptPage.getByRole("button", { name: /^clear$/i }),
  ).toBeVisible();
  await encryptPage.waitForSelector(".loading-bar", {
    state: "detached",
    timeout: 120 * 1000,
  });

  const encryptedMessage = await encryptPage
    .locator("textarea[readonly]")
    .inputValue();

  expect(encryptedMessage.startsWith("3.")).toBe(true);
  expect(await downloadAndGetContent(encryptPage)).toBe(encryptedMessage);

  const decryptLink = await page
    .locator("#decryption-link-card a")
    .getAttribute("href");
  const decryptPage = await context.newPage();
  decryptPage.on("console", console.log);
  await astroGoto(decryptPage, decryptLink!);

  await retry(async () => {
    const textarea = decryptPage.locator("textarea:not([readonly])");
    await textarea.clear();
    await textarea.fill(encryptedMessage);

    await Promise.all([
      decryptPage.waitForSelector(
        ".result-container .loading-bar .vault.decrypt",
        {
          timeout: 5 * 1000,
        },
      ),
      decryptPage.locator("button").filter({ hasText: "decrypt" }).click(),
    ]);
  }, 3);
  await expect(
    decryptPage.getByRole("button", { name: /^decrypt$/i }),
  ).toBeVisible();
  await expect(
    decryptPage.getByRole("button", { name: /^clear$/i }),
  ).toBeVisible();
  await decryptPage.waitForSelector(".loading-bar", {
    state: "detached",
    timeout: 120 * 1000,
  });

  const decryptedMessage = await decryptPage
    .locator("textarea[readonly]")
    .inputValue();

  expect(await downloadAndGetContent(decryptPage)).toBe(decryptedMessage);
  expect(decryptedMessage).toBe(message);
});

test("reduced motion keeps the safe still and allows clearing the message", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await astroGoto(page, `/encrypt#key=${vectors.v3.encryptionKey}`);
  const card = page.locator("#encrypt-card");
  const message = card.getByPlaceholder("Enter your message here");
  await message.fill(vectors.message);
  await card.getByRole("button", { name: /^encrypt$/i }).click();

  await expect(card.locator(".result-container .loading-bar")).toHaveText(
    "Encrypting on this device",
  );
  const safe = card.locator(".vault");
  await expect(safe).toBeVisible();
  expect(
    await safe.evaluate((icon) => icon.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await card.getByRole("button", { name: /^clear$/i }).click();
  await expect(safe).toHaveCount(0);
  await expect(message).toHaveValue("");
  await expect(message).toBeEditable();
  await expect(card.locator(".result-container")).toBeHidden();
});

test("new links are not older links", async ({ page, context }) => {
  await page.goto("/");

  await page.waitForSelector(".loading-bar", { state: "detached" });

  for (const type of ["encrypt", "decrypt"]) {
    const link = await page
      .locator(`#${type}ion-link-card a`)
      .getAttribute("href");
    const linkPage = await context.newPage();
    await astroGoto(linkPage, link!);

    // Inspect the version byte, since v1, v2 and v3 keys all start with A.
    const key = new URL(link!).hash.slice("#key=".length);
    expect(Buffer.from(key.slice(0, 2), "base64url")[0]).toBe(3);
    await expect(linkPage.locator("textarea:not([readonly])")).toBeVisible();
    await expect(linkPage.locator(".legacy-key-warning")).toHaveCount(0);
  }
});

test("v2 links still read uncompressed messages without the v1 warning", async ({
  page,
}) => {
  await astroGoto(page, `/encrypt#key=${vectors.v2.encryptionKey}`);
  await expect(page.locator("textarea:not([readonly])")).toBeVisible();
  await expect(page.locator(".legacy-key-warning")).toHaveCount(0);
  await astroGoto(page, `/decrypt#key=${vectors.v2.decryptionKey}`);
  await page.locator("textarea:not([readonly])").fill(vectors.v2.encryptedText);
  await page.locator("button").filter({ hasText: "decrypt" }).click();
  await expect(page.locator(".result-container textarea")).toHaveValue(
    vectors.message,
  );
  await expect(page.locator(".legacy-key-warning")).toHaveCount(0);
});

test.describe("older v1 links", () => {
  test("still encrypt and decrypt, with a warning", async ({ context }) => {
    const encryptPage = await context.newPage();
    await astroGoto(encryptPage, `/encrypt#key=${vectors.v1.encryptionKey}`);

    await expect(encryptPage.locator(".legacy-key-warning")).toContainText(
      "This is an older encryption link",
    );

    await encryptPage.locator("textarea:not([readonly])").fill(vectors.message);
    await encryptPage.locator("button").filter({ hasText: "encrypt" }).click();
    await encryptPage.waitForSelector(".loading-bar", {
      state: "detached",
      timeout: 120 * 1000,
    });
    const encryptedMessage = await encryptPage
      .locator("textarea[readonly]")
      .inputValue();

    expect(encryptedMessage.startsWith("1.")).toBe(true);

    const decryptPage = await context.newPage();
    await astroGoto(decryptPage, `/decrypt#key=${vectors.v1.decryptionKey}`);

    await expect(decryptPage.locator(".legacy-key-warning")).toContainText(
      "This is an older decryption link",
    );

    // one message from just now, one from before v2 existed
    for (const encrypted of [encryptedMessage, vectors.v1.encryptedText]) {
      await decryptPage.locator("textarea:not([readonly])").fill(encrypted);
      await decryptPage
        .locator("button")
        .filter({ hasText: "decrypt" })
        .click();

      // the input is read-only too while decrypting, so name the result
      await expect(
        decryptPage.locator(".result-container textarea"),
      ).toHaveValue(vectors.message, { timeout: 120 * 1000 });
      await decryptPage.waitForSelector(".loading-bar", { state: "detached" });
    }
  });

  test("say so when given a message for a newer link", async ({ page }) => {
    await astroGoto(page, `/decrypt#key=${vectors.v1.decryptionKey}`);

    await page
      .locator("textarea:not([readonly])")
      .fill(vectors.v2.encryptedText);
    await page.locator("button").filter({ hasText: "decrypt" }).click();

    await expect(page.locator(".error-overlay")).toContainText(
      "Wrong decryption link",
    );
  });
});

test("encrypt then decrypt files", async ({ page, context }) => {
  test.slow();

  await page.goto("/");

  await page.waitForSelector(".loading-bar", { state: "detached" });

  const encryptLink = await page
    .locator("#encryption-link-card a")
    .getAttribute("href");
  const encryptPage = await context.newPage();
  encryptPage.on("console", console.log);
  await astroGoto(encryptPage, encryptLink!);

  const file1Content = "test1";
  const file2Content = "test2";

  const [[encryptedFile1Download, encryptedFile2Download]] = await retry(
    async () => {
      const [plainFileChooser] = await Promise.all([
        encryptPage.waitForEvent("filechooser", { timeout: 5 * 1000 }),
        encryptPage.locator("input[type=file]").click(),
      ]);
      await plainFileChooser.setFiles([
        {
          name: "test1.txt",
          mimeType: "text/plain",
          buffer: Buffer.from(file1Content),
        },
        {
          name: "test2.txt",
          mimeType: "text/plain",
          buffer: Buffer.from(file2Content),
        },
      ]);

      return await Promise.all([
        waitForDownloads(encryptPage, 2),
        encryptPage.waitForSelector(".loading-bar .vault.encrypt"),
        encryptPage.locator("button").filter({ hasText: "encrypt" }).click(),
      ]);
    },
    3,
  );

  const decryptLink = await page
    .locator("#decryption-link-card a")
    .getAttribute("href");
  const decryptPage = await context.newPage();
  decryptPage.on("console", console.log);
  await astroGoto(decryptPage, decryptLink!);

  const [[decryptedFile1Download, decryptedFile2Download]] = await retry(
    async () => {
      const [encryptedFileChooser] = await Promise.all([
        decryptPage.waitForEvent("filechooser", { timeout: 5 * 1000 }),
        decryptPage.locator("input[type=file]").click(),
      ]);
      await encryptedFileChooser.setFiles([
        {
          name: "test1.txt",
          mimeType: "text/plain",
          buffer: await getDownloadContentBuffer(encryptedFile1Download),
        },
        {
          name: "test2.txt",
          mimeType: "text/plain",
          buffer: await getDownloadContentBuffer(encryptedFile2Download),
        },
      ]);

      return await Promise.all([
        waitForDownloads(decryptPage, 2),
        decryptPage.locator("button").filter({ hasText: "decrypt" }).click(),
      ]);
    },
    3,
  );

  // A small file can finish before the first animation frame.
  await expect(decryptPage.locator(".loading-bar")).toHaveCount(0, {
    timeout: 1500,
  });
  await expect(
    decryptPage.getByRole("button", { name: /^decrypt$/i }),
  ).toBeVisible();
  expect(await getDownloadContentString(decryptedFile1Download)).toBe(
    file1Content,
  );
  expect(await getDownloadContentString(decryptedFile2Download)).toBe(
    file2Content,
  );
});

function waitForDownloads(page: Page, count: number): Promise<Download[]> {
  return Promise.race([
    page.waitForTimeout(30 * 1000).then(() => {
      throw new Error("Timeout waiting for downloads");
    }),
    new Promise<Download[]>((resolve) => {
      const downloads: Download[] = [];
      const listener = (download: Download) => {
        downloads.push(download);

        if (downloads.length === count) {
          page.off("download", listener);
          resolve(downloads);
        }
      };

      page.on("download", listener);

      return downloads;
    }),
  ]);
}

async function downloadAndGetContent(
  page: Page,
  downloadButtonParent?: Page | ElementHandle,
) {
  const downloadButton = await (downloadButtonParent ?? page).$(
    'button[aria-label="Download"]',
  );

  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 5 * 1000 }),
    downloadButton!.click(),
  ]);

  return getDownloadContentString(download);
}

async function getDownloadContentString(download: Download) {
  return (await getDownloadContentBuffer(download)).toString();
}

async function getDownloadContentBuffer(download: Download) {
  const downloadedContentStream = await download.createReadStream();
  const downloadedContent = await readStreamToBuffer(downloadedContentStream!);

  return downloadedContent;
}

async function readStreamToBuffer(
  readableStream: NodeJS.ReadStream | stream.Readable,
): Promise<Buffer> {
  const chunks = [];

  for await (const data of readableStream) {
    chunks.push(data);
  }

  return Buffer.concat(chunks);
}

async function astroGoto(page: Page, path: string) {
  await page.goto(path);
  // Wait on the destination card. The previous page can already be hydrated.
  await expect(page.locator(".card astro-island[ssr]")).toHaveCount(0);
}

async function retry<T>(
  fn: () => Promise<T>,
  retries: number,
  delay: number = 0,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retry(fn, retries - 1, delay);
    } else {
      throw error;
    }
  }
}
