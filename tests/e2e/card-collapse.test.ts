import { expect, test, type Locator } from "@playwright/test";
import vectors from "../unit/fixtures/vectors.json" with { type: "json" };

test("the Decrypt input fits the first paste after its font loads", async ({
  page,
}) => {
  const font = Promise.withResolvers<void>();
  await page.route("**/roboto-mono-*.woff2", async (route) => {
    await font.promise;
    await route.continue();
  });
  await page.goto(`/decrypt#key=${vectors.v3.decryptionKey}`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("#decrypt-card astro-island[ssr]")).toHaveCount(0);
  const input = page.getByPlaceholder("Paste the encrypted message here");
  await input.fill(vectors.v3.encryptedText);
  font.resolve();
  await page.evaluate(() => document.fonts.ready);

  // A tall textarea's scrollHeight includes its blank space. Measure without
  // that height to check the actual number of wrapped lines.
  const { height, content } = await input.evaluate(
    (field: HTMLTextAreaElement) => {
      const height = field.clientHeight;
      const original = field.style.height;
      field.style.height = "0px";
      const content = field.scrollHeight;
      field.style.height = original;
      return { height, content };
    },
  );
  expect(height).toBe(content);
});

for (const action of ["encrypt", "decrypt"] as const) {
  test(`${action} scrolls the text animation into view`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto(`/${action}#key=${vectors.v3[`${action}ionKey`]}`);
    const card = page.locator(`#${action}-card`);
    await expect(card.locator("astro-island[ssr]")).toHaveCount(0);
    await card
      .getByRole("textbox")
      .fill(action === "encrypt" ? vectors.message : vectors.v3.encryptedText);
    await expect(card.getByText("or", { exact: true })).toBeHidden();
    await page.evaluate(() => document.fonts.ready);

    const button = card.getByRole("button", {
      name: new RegExp(`^${action}$`, "i"),
    });
    await button.evaluate((el) => el.scrollIntoView({ block: "end" }));
    const before = await page.evaluate(() => window.scrollY);
    await button.click();

    const animation = card.locator(".result-container .loading-bar");
    await expect(animation).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  });

  test(`${action} resizes the card and divider together`, async ({ page }) => {
    await page.goto(`/${action}#key=${vectors.v2[`${action}ionKey`]}`);
    const card = page.locator(`#${action}-card`);
    await expect(card.locator("astro-island[ssr]")).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    // Give the test time to seek to the midpoint, even on slow CI workers.
    await page.addStyleTag({
      content: `.collapse-enter-active, .collapse-leave-active {
        transition-duration: 10s !important;
        transition-timing-function: linear !important;
      }`,
    });

    const message = card.getByRole("textbox");
    const drop = card.locator("input[type=file]");
    const divider = card.getByText("or", { exact: true });

    await checkResize(card, () => message.fill("Hello"));
    await expect(drop).toBeHidden();
    await expect(divider).toBeHidden();
    await checkResize(card, () => message.clear());
    await expect(drop).toBeVisible();
    await expect(divider).toBeVisible();

    await checkResize(card, () =>
      drop.setInputFiles({
        name: "message.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Hello"),
      }),
    );
    await expect(message).toBeHidden();
    await expect(divider).toBeHidden();
    await checkResize(card, () => card.locator(".file-preview button").click());
    await expect(message).toBeVisible();
    await expect(divider).toBeVisible();
  });
}

async function checkResize(card: Locator, trigger: () => Promise<void>) {
  const start = await card.evaluate((el) => el.getBoundingClientRect().height);
  await trigger();
  await card
    .locator(".collapse-enter-to, .collapse-leave-to")
    .first()
    .waitFor({ state: "attached" });
  const middle = await card.evaluate((el) => {
    const transitions = Array.from(
      el.querySelectorAll(".collapse-enter-active, .collapse-leave-active"),
    ).flatMap((panel) => panel.getAnimations());
    for (const transition of transitions) transition.currentTime = 5000;
    const height = el.getBoundingClientRect().height;
    for (const transition of transitions) transition.finish();
    return height;
  });
  await expect(
    card.locator(".collapse-enter-active, .collapse-leave-active"),
  ).toHaveCount(0);
  const end = await card.evaluate((el) => el.getBoundingClientRect().height);
  expect(Math.abs(start - end)).toBeGreaterThan(1);
  expect(Math.abs(middle - (start + end) / 2)).toBeLessThan(1);
}
