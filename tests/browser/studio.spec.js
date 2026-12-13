import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("negative: choosing no size explains the problem and keeps the bag empty", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#size-error")).toBeVisible();
  await expect(page.locator("#size-error")).not.toBeEmpty();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("positive: a shopper can choose sizes, add items, and empty the demo bag", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('input[name="size"][value="M"]').check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("1");
  await expect(page.locator("#bag-status")).toContainText("M");
  await page.locator('input[name="size"][value="L"]').check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("2");
  await openBag(page);
  await page
    .getByRole("button", { name: "Empty demo bag", exact: true })
    .click();
  await expect(page.locator("#bag-count")).toHaveText("0");
  await page.reload();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("keyboard: the skip link reaches main and the size controls work without a mouse", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  // Focus a native radio, then use its real keyboard behavior and the next control.
  await page.locator('input[name="size"][value="S"]').focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('input[name="size"][value="M"]')).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.locator("#quantity")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Add to demo bag", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#bag-count")).toHaveText("1");
});

const versions = [
  ["Version A", "/"],
  ["Version B", "/version-b.html"],
];

const addShirt = async (page, size) => {
  await page.locator(`input[name="size"][value="${size}"]`).check();
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();
};

const openBag = async (page) => {
  await page.locator(".bag-link").click();
  await expect(page.locator("#bag-drawer")).toBeVisible();
};

const closeBag = async (page) => {
  await page.getByRole("button", { name: "Close demo bag" }).click();
  await expect(page.locator("#bag-drawer")).toBeHidden();
};

for (const [version, route] of versions) {
  test(`${version}: two size M shirts total $56, and the saved demo order survives a reload`, async ({
    page,
  }) => {
    await page.goto(route);
    await addShirt(page, "M");
    await addShirt(page, "M");
    await expect(page.locator("#bag-items")).toContainText(
      "Size M · Quantity 2",
    );
    await expect(page.locator("#bag-total")).toHaveText("Total: $56 USD");
    await openBag(page);
    await page.getByRole("button", { name: "Place demo order" }).click();
    const reference = (
      await page.locator("#order-reference").textContent()
    ).trim();
    expect(reference).toMatch(/^SC-[A-Z0-9]+$/);
    await expect(page.locator("#order-total")).toHaveText("$56 USD");
    await expect(page.locator("#bag-count")).toHaveText("0");
    await page.reload();
    await expect(page.locator("#order-reference")).toHaveText(reference);
    await expect(page.locator("#order-total")).toHaveText("$56 USD");
    await expect(page.locator("#order-items")).toHaveText("2 × size M");
    await openBag(page);
    await page.getByRole("button", { name: "Clear demo order" }).click();
    await expect(page.locator("#clear-confirm")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("#clear-confirm")).toBeHidden();
    await expect(page.locator("#history-status")).toContainText(
      "Deletion cancelled",
    );
    await page.reload();
    await expect(page.locator("#order-reference")).toHaveText(reference);
    await expect(page.locator("#order-total")).toHaveText("$56 USD");
    await openBag(page);
    await page.getByRole("button", { name: "Clear demo order" }).click();
    await page.getByRole("button", { name: "Delete order" }).click();
    await page.reload();
    await expect(page.locator("#order-record")).toBeHidden();
    await expect(page.locator("#history-status")).toHaveText(
      "No saved demo order yet.",
    );
  });

  test(`${version}: a shopper can remove one shirt at a time and the total follows`, async ({
    page,
  }) => {
    await page.goto(route);
    await addShirt(page, "M");
    await addShirt(page, "M");
    await addShirt(page, "L");
    await expect(page.locator("#bag-total")).toHaveText("Total: $84 USD");
    await openBag(page);
    await page
      .getByRole("button", { name: "Remove one size M T-shirt" })
      .click();
    await expect(page.locator("#bag-items")).toContainText(
      "Size M · Quantity 1",
    );
    await expect(page.locator("#bag-count")).toHaveText("2");
    await expect(page.locator("#bag-total")).toHaveText("Total: $56 USD");
    await expect(page.locator("#bag-status")).toContainText("Removed one");
    await page
      .getByRole("button", { name: "Remove one size L T-shirt" })
      .click();
    await expect(page.locator("#bag-items")).not.toContainText("Size L");
    await page
      .getByRole("button", { name: "Remove one size M T-shirt" })
      .click();
    await expect(page.locator("#bag-count")).toHaveText("0");
    await expect(page.locator("#bag-total")).toHaveText("Total: $0 USD");
    await expect(
      page.getByRole("button", { name: "Place demo order" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Close demo bag" }),
    ).toBeFocused();
  });

  test(`${version}: the saved order matches the bag after one shirt is removed`, async ({
    page,
  }) => {
    await page.goto(route);
    await addShirt(page, "M");
    await addShirt(page, "M");
    await openBag(page);
    await page
      .getByRole("button", { name: "Remove one size M T-shirt" })
      .click();
    await page.getByRole("button", { name: "Place demo order" }).click();
    const reference = (
      await page.locator("#order-reference").textContent()
    ).trim();
    await page.reload();
    await expect(page.locator("#order-reference")).toHaveText(reference);
    await expect(page.locator("#order-total")).toHaveText("$28 USD");
    await expect(page.locator("#order-items")).toHaveText("1 × size M");
  });

  test(`${version}: a link in the bag section jumps to the order history`, async ({
    page,
  }) => {
    await page.goto(route);
    await openBag(page);
    await page.getByRole("link", { name: "Go to demo order history" }).click();
    await expect(page).toHaveURL(/#order-history$/);
    await expect(page.locator("#order-history")).toBeInViewport();
  });

  test(`${version} negative: an empty bag cannot place an order`, async ({
    page,
  }) => {
    await page.goto(route);
    await openBag(page);
    await expect(
      page.getByRole("button", { name: "Place demo order" }),
    ).toBeDisabled();
    await expect(page.locator("#bag-total")).toHaveText("Total: $0 USD");
  });

  test(`${version} negative: unreadable saved data shows no order and no errors`, async ({
    page,
  }) => {
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("stapleCutOrder", "not json{");
    });
    await page.goto(route);
    await expect(page.locator("#order-record")).toBeHidden();
    await expect(page.locator("#history-status")).toHaveText(
      "No saved demo order yet.",
    );
    expect(failures).toEqual([]);
  });
}

for (const [version, route] of versions) {
  test(`${version}: the size note says there are no real measurements and the history says only the latest order is kept`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator("#size-help")).toContainText(
      "no real garment measurements are provided",
    );
    await addShirt(page, "M");
    await openBag(page);
    await expect(page.locator("#history-title")).toBeVisible();
    await expect(
      page.getByText("Only the latest demo order is kept", { exact: false }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Place demo order" }).click();
    const first = (await page.locator("#order-reference").textContent()).trim();
    await closeBag(page);
    await page.waitForTimeout(5);
    await addShirt(page, "L");
    await openBag(page);
    await page.getByRole("button", { name: "Place demo order" }).click();
    await expect(page.locator("#order-items")).toHaveText("1 × size L");
    expect(
      (await page.locator("#order-reference").textContent()).trim(),
    ).not.toBe(first);
  });
}

for (const [version, route] of versions) {
  test(`${version}: a quantity of 2 is added in one step and a message appears next to the button`, async ({
    page,
  }) => {
    await page.goto(route);
    await page.locator('input[name="size"][value="M"]').check();
    await page.locator("#quantity").fill("2");
    await page
      .getByRole("button", { name: "Add to demo bag", exact: true })
      .click();
    await expect(page.locator("#add-message")).toBeVisible();
    await expect(page.locator("#add-message-text")).toHaveText(
      "Added 2 in size M. Demo bag: 2 items, total $56 USD.",
    );
    await expect(page.locator("#bag-count")).toHaveText("2");
    await expect(page.locator("#bag-total")).toHaveText("Total: $56 USD");
    await expect(page.locator("#quantity")).toHaveValue("1");
  });

  test(`${version} negative: a quantity of 0, 11 or nothing is refused and the bag stays empty`, async ({
    page,
  }) => {
    await page.goto(route);
    await page.locator('input[name="size"][value="M"]').check();
    for (const bad of ["0", "11", ""]) {
      await page.locator("#quantity").fill(bad);
      await page
        .getByRole("button", { name: "Add to demo bag", exact: true })
        .click();
      await expect(page.locator("#quantity-error")).toBeVisible();
      await expect(page.locator("#quantity")).toBeFocused();
      await expect(page.locator("#bag-count")).toHaveText("0");
      await expect(page.locator("#add-message")).toBeHidden();
    }
  });
}

for (const [version, route] of versions) {
  test(`${version}: the photos show people in white tees, each has a description, and the credits are listed`, async ({
    page,
  }) => {
    await page.goto(route);
    const photos = page.locator('img[src*="assets/photos/"]');
    expect(await photos.count()).toBeGreaterThanOrEqual(9);
    const withoutDescription = await photos.evaluateAll((images) =>
      images
        .filter((image) => !(image.getAttribute("alt") ?? "").trim())
        .map((image) => image.src),
    );
    expect(withoutDescription).toEqual([]);
    await expect(
      page.getByRole("heading", { name: "Photo credits" }),
    ).toBeVisible();
    await expect(
      page.locator("footer").getByRole("link", { name: "Mart Production" }),
    ).toHaveAttribute("href", /^https:\/\/www\.pexels\.com\//);
    await expect(
      page.getByText("not Staple Cut garments", { exact: false }).first(),
    ).toBeVisible();
  });
}

for (const [version, route] of versions) {
  test(`${version}: choosing a thumbnail changes the large product photo`, async ({
    page,
  }) => {
    await page.goto(route);
    const main = page.locator(".gallery-main img");
    const thumbs = page.locator(".gallery-thumb");
    await expect(thumbs).toHaveCount(4);
    await expect(thumbs.first()).toHaveAttribute("aria-pressed", "true");
    const firstAlt = await main.getAttribute("alt");
    await thumbs.nth(2).click();
    await expect(thumbs.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(thumbs.first()).toHaveAttribute("aria-pressed", "false");
    await expect(main).not.toHaveAttribute("alt", firstAlt);
    await expect
      .poll(() => main.evaluate((image) => image.naturalWidth))
      .toBeGreaterThan(0);
    await thumbs.nth(1).click();
    await expect(main).toHaveAttribute("src", "assets/white-shirt.svg");
    await expect(main).not.toHaveAttribute("srcset", /.+/);
  });
}

for (const [version, route] of versions) {
  test(`${version}: the demo bag opens as a side panel and closes with the button or Escape`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator("#bag-drawer")).toBeHidden();
    await addShirt(page, "M");
    await openBag(page);
    await expect(page.locator("#bag-items")).toContainText(
      "Size M · Quantity 1",
    );
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    await closeBag(page);
    await expect(page.locator("#bag-count")).toHaveText("1");
    await page.locator(".bag-link").click();
    await expect(page.locator("#bag-drawer")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#bag-drawer")).toBeHidden();
  });

  test(`${version}: the main menu holds store links and the project links are in the announcement bar`, async ({
    page,
  }) => {
    await page.goto(route);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link")).toHaveText([
      "Shop",
      "See it worn",
      "Questions",
    ]);
    const bar = page.getByLabel("Concept information");
    await expect(bar.getByRole("link", { name: "Brand guide" })).toBeVisible();
    await expect(
      bar.getByRole("link", {
        name: version === "Version A" ? "Version B" : "Version A",
      }),
    ).toBeVisible();
    await expect(page.getByText("Preview with trousers")).toHaveCount(0);
  });
}

test("Version A leads with the story and Version B leads with the product", async ({
  page,
}) => {
  const isBefore = (first, second) =>
    page.evaluate(
      ([a, b]) =>
        Boolean(
          document
            .querySelector(a)
            .compareDocumentPosition(document.querySelector(b)) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      [first, second],
    );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your no-thought daily uniform.",
  );
  expect(await isBefore("#routine-title", "#product-title")).toBe(true);
  await page.goto("/version-b.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The Staple Cut white tee",
  );
  expect(await isBefore("#product-title", "#routine-title")).toBe(true);
});

test("both versions read the same saved demo order", async ({ page }) => {
  await page.goto("/");
  await addShirt(page, "L");
  await openBag(page);
  await page.getByRole("button", { name: "Place demo order" }).click();
  const reference = (
    await page.locator("#order-reference").textContent()
  ).trim();
  await page.goto("/version-b.html");
  await expect(page.locator("#order-reference")).toHaveText(reference);
  await expect(page.locator("#order-total")).toHaveText("$28 USD");
});

for (const route of [
  "/",
  "/version-b.html",
  "/styleguide.html",
  "/studio.html",
]) {
  test(`page integrity and automated accessibility: ${route}`, async ({
    page,
  }) => {
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("response", (response) => {
      if (
        response.url().startsWith("http://127.0.0.1:5174") &&
        response.status() >= 400
      ) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.goto(route);
    await expect(page.getByRole("main")).toBeVisible();
    const brokenImages = await page
      .locator("img")
      .evaluateAll((images) =>
        images
          .filter((image) => !image.complete || image.naturalWidth === 0)
          .map((image) => image.src),
      );
    expect(brokenImages).toEqual([]);
    const links = await page
      .locator("a[href]")
      .evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute("href")),
      );
    for (const href of links) {
      if (href.startsWith("#")) {
        expect(
          await page.locator(`[id="${href.slice(1)}"]`).count(),
          href,
        ).toBeGreaterThan(0);
      } else if (!/^(https?:|mailto:)/.test(href)) {
        const response = await page.request.get(new URL(href, page.url()).href);
        expect(response.ok(), href).toBeTruthy();
      }
    }
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(failures).toEqual([]);
  });

  test(`narrow screen: readable page without horizontal overflow ${route}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await expect(page.getByRole("main")).toBeVisible();
  });
}
