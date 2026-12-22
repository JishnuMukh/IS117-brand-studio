import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("negative: choosing no size explains the problem and keeps the bag empty", async ({
  page,
}) => {
  await page.goto("/tee.html");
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
  await page.goto("/tee.html");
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
  await page.goto("/tee.html");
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

// Version B has its own pop-up and bag; its tests are further down.
const versions = [["Version A", "/tee.html"]];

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
  test(`${version}: the size note links to a size guide table and the history says only the latest order is kept`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator("#size-help")).toContainText("Regular fit");
    await page
      .locator("#size-help")
      .getByRole("link", { name: "Size guide" })
      .click();
    await page.locator("#size-guide summary").click();
    await expect(
      page.getByRole("table", { name: "Size guide in inches" }),
    ).toBeVisible();
    await expect(page.getByRole("row", { name: /^M 39–41/ })).toBeVisible();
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
    await expect(thumbs).toHaveCount(6);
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
    await expect(main).toHaveAttribute(
      "src",
      "assets/photos/tee-front-1200.jpg",
    );
    await expect(main).toHaveAttribute("alt", /front view/);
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
      "The White Tee",
      "Lookbook",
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
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "The white tee for every day.",
    }),
  ).toBeVisible();
  expect(await isBefore("#hero-title", "#routine-title")).toBe(true);
  await page.getByRole("link", { name: /^Shop the tee/ }).click();
  await expect(page).toHaveURL(/version-b\.html$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The Staple Cut white tee",
  );
  await page.goto("/version-b.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The Staple Cut white tee",
  );
  expect(await isBefore("#product-title", "#routine-title")).toBe(true);
});

test("home: the collection links the white tee and marks the other tees as coming soon", async ({
  page,
}) => {
  await page.goto("/");
  const collection = page.locator("#collection");
  await expect(
    collection.getByRole("link", { name: /The White Tee/ }),
  ).toHaveAttribute("href", "version-b.html");
  await expect(collection.locator(".is-soon")).toHaveCount(3);
  for (const name of ["The Black Tee", "The Pocket Tee", "The Long Sleeve"]) {
    const card = collection.locator(".is-soon", { hasText: name });
    await expect(card).toContainText("Coming soon");
    await expect(card.getByRole("link")).toHaveCount(0);
  }
});

test("home: the headline keeps a readable sentence while the words change", async ({
  page,
}) => {
  await page.goto("/");
  const typed = page.locator(".typed-text");
  await expect(typed).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".hero-typed")).toHaveClass(/is-typing/);
  await expect
    .poll(async () => (await typed.textContent()).trim(), { timeout: 8000 })
    .not.toBe("every day.");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "The white tee for every day.",
    }),
  ).toBeVisible();
});

test("home: with reduced motion the headline does not animate", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(2600);
  await expect(page.locator(".typed-text")).toHaveText("every day.");
  await expect(page.locator(".hero-typed")).not.toHaveClass(/is-typing/);
  await context.close();
});

test("the bag follows the shopper from the product page to the home page in the same tab", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-15T10:00:00"));
  await page.goto("/");
  await page.getByRole("link", { name: /^Shop the tee/ }).click();
  await expect(page).toHaveURL(/version-b\.html$/);
  await page.locator('input[name="size"][value="L"]').check();
  await page.locator("#quantity").fill("2");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await page.locator("#modal-confirm").click();
  await expect(page.locator("#cart-count")).toHaveText("2");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("link", { name: "Staple Cut home" }).click();
  await expect(page).toHaveURL(/\/index\.html$/);
  await expect(page.locator("#cart-count")).toHaveText("2");
  await page.getByRole("button", { name: "Open shopping bag" }).click();
  await expect(page.locator("#cart-items")).toContainText("Size: L");
  await expect(page.locator("#cart-subtotal")).toHaveText("$44.80");
  await page.getByRole("button", { name: "Delete size L" }).first().click();
  await expect(page.locator("#cart-count")).toHaveText("0");
  await expect(page.locator("#cart-empty")).toBeVisible();
});

test("home: the holiday sale and store wording match the product page", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-15T10:00:00"));
  await page.goto("/");
  await expect(page.getByLabel("Holiday sale")).toContainText(
    "20% off the White Tee through Dec 26",
  );
  const featured = page.locator(".is-featured");
  await expect(featured.locator(".card-price")).toContainText("$22.40");
  await expect(featured.locator(".card-price s")).toHaveText("$28.00");
  await expect(featured).toContainText("Holiday sale −20%");
  await expect(
    page.getByRole("link", { name: "Shop the tee · $22.40" }),
  ).toBeVisible();
  const text = await page.evaluate(() =>
    [
      document.title,
      document.body.innerText,
      document.querySelector("#cart").textContent,
      document.querySelector('meta[name="description"]').content,
      ...[...document.querySelectorAll("[alt], [aria-label]")].map(
        (element) =>
          `${element.getAttribute("alt") ?? ""} ${element.getAttribute("aria-label") ?? ""}`,
      ),
    ].join(" "),
  );
  expect(text).not.toMatch(/demo|concept|proposed/i);
});

test("home: after the holiday sale the regular price returns", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-05T10:00:00"));
  await page.goto("/");
  await expect(page.locator(".is-featured .card-price")).toContainText(
    "$28.00",
  );
  await expect(page.locator(".is-featured .card-price s")).toBeHidden();
  await expect(page.locator(".is-featured")).toContainText("The first release");
});

for (const route of [
  "/",
  "/tee.html",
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
    // Load the lazy images now so every image on the page is checked.
    await page.evaluate(() =>
      Promise.all(
        [...document.images].map((image) => {
          image.loading = "eager";
          return image.complete
            ? null
            : new Promise((resolve) => {
                image.addEventListener("load", resolve, { once: true });
                image.addEventListener("error", resolve, { once: true });
              });
        }),
      ),
    );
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

// ---------------------------------------------------------------- Version B

const SALE_DAY = new Date("2026-12-15T10:00:00");

const pickAndAdd = async (page, size, quantity = "1") => {
  await page.locator(`input[name="size"][value="${size}"]`).check();
  await page.locator("#quantity").fill(quantity);
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.locator("#add-modal")).toBeVisible();
};

const confirmAdd = async (page) => {
  await page.locator("#modal-confirm").click();
  await expect(page.locator("#add-modal")).toBeHidden();
  await expect(page.locator("#cart")).toBeVisible();
};

const fillAddress = async (page) => {
  await page.getByLabel("Full name").fill("Sam Rivera");
  await page.getByLabel("Street address").fill("12 Example St");
  await page.getByLabel("Apt or unit").fill("Apt 4");
  await page.getByLabel("City").fill("Newark");
  await page.getByLabel("State").selectOption("NJ");
  await page.getByLabel("ZIP code").fill("07102");
};

test.describe("Version B", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(SALE_DAY);
    await page.goto("/version-b.html");
  });

  test("the holiday sale price shows with the regular price struck through", async ({
    page,
  }) => {
    const box = page.locator(".buy-box");
    await expect(box.locator(".price-now")).toHaveText("$22.40");
    await expect(box.locator(".price-was")).toContainText("$28.00");
    await expect(box.locator(".sale-tag")).toHaveText("Holiday sale −20%");
    await expect(page.getByLabel("Holiday sale")).toContainText(
      "20% off the White Tee through Dec 26",
    );
  });

  test("negative: no size shows the error and no pop-up opens", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Add to bag", exact: true }).click();
    await expect(page.locator("#size-error")).toBeVisible();
    await expect(page.locator("#add-modal")).toBeHidden();
    await expect(page.locator("#cart-count")).toHaveText("0");
  });

  test("negative: a quantity of 0, 11 or nothing is refused", async ({
    page,
  }) => {
    await page.locator('input[name="size"][value="M"]').check();
    for (const bad of ["0", "11", ""]) {
      await page.locator("#quantity").fill(bad);
      await page
        .getByRole("button", { name: "Add to bag", exact: true })
        .click();
      await expect(page.locator("#quantity-error")).toBeVisible();
      await expect(page.locator("#add-modal")).toBeHidden();
    }
    await expect(page.locator("#cart-count")).toHaveText("0");
  });

  test("the pop-up shows the chosen size, quantity, total and delivery, then fills the bag", async ({
    page,
  }) => {
    await pickAndAdd(page, "M", "2");
    const modal = page.locator("#add-modal");
    await expect(
      modal.getByRole("heading", { name: "Add to bag" }),
    ).toBeVisible();
    await expect(page.locator("#modal-size")).toHaveValue("M");
    await expect(page.locator("#modal-qty")).toHaveValue("2");
    await expect(page.locator("#modal-total")).toHaveText("$44.80");
    await expect(modal.getByText("Arrives before Christmas")).toBeVisible();
    await expect(modal.locator(".delivery-line")).toContainText(
      "FREE delivery Sun, Dec 20",
    );
    await confirmAdd(page);
    await expect(page.locator("#cart-count")).toHaveText("2");
    await expect(page.locator("#cart-items")).toContainText("Size: M");
    await expect(page.locator("#cart-items-label")).toHaveText("2 items");
    await expect(page.locator("#cart-subtotal")).toHaveText("$44.80");
    await expect(page.locator("#cart-savings")).toHaveText(
      "You save $11.20 with the holiday sale.",
    );
    await expect(page.locator("#cart-free")).toBeVisible();
  });

  test("Cancel and Escape close the pop-up without adding anything", async ({
    page,
  }) => {
    await pickAndAdd(page, "S");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("#add-modal")).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Add to bag", exact: true }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Add to bag", exact: true }).click();
    await expect(page.locator("#add-modal")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#add-modal")).toBeHidden();
    await expect(page.locator("#cart-count")).toHaveText("0");
  });

  test("changing the size in the pop-up adds that size", async ({ page }) => {
    await pickAndAdd(page, "S");
    await page.locator("#modal-size").selectOption("L");
    await page.locator("#modal-qty").selectOption("3");
    await expect(page.locator("#modal-total")).toHaveText("$67.20");
    await confirmAdd(page);
    await expect(page.locator("#cart-items")).toContainText("Size: L");
    await expect(page.locator("#cart-items")).not.toContainText("Size: S");
    await expect(page.locator('input[name="size"][value="L"]')).toBeChecked();
  });

  test("the stepper adds, removes and deletes, and the totals follow", async ({
    page,
  }) => {
    await pickAndAdd(page, "M");
    await confirmAdd(page);
    await page.getByRole("button", { name: "Add one size M" }).click();
    await expect(page.locator(".stepper-value")).toHaveText("2");
    await expect(page.locator("#cart-subtotal")).toHaveText("$44.80");
    await page.getByRole("button", { name: "Remove one size M" }).click();
    await expect(page.locator(".stepper-value")).toHaveText("1");
    await expect(page.locator("#cart-subtotal")).toHaveText("$22.40");
    await page.getByRole("button", { name: "Delete size M" }).first().click();
    await expect(page.locator("#cart-empty")).toBeVisible();
    await expect(page.locator("#cart-summary")).toBeHidden();
    await expect(page.locator("#cart-count")).toHaveText("0");
  });

  test("placing an order shows a confirmation and empties the bag", async ({
    page,
  }) => {
    await pickAndAdd(page, "L");
    await confirmAdd(page);
    await page.getByLabel("This order contains a gift").check();
    await expect(
      page.getByRole("button", { name: "Place order" }),
    ).toBeHidden();
    await page.getByRole("button", { name: "Checkout" }).click();
    await expect(page.locator("#checkout-title")).toBeFocused();
    await expect(page.locator("#checkout-items")).toHaveText("1 × size L");
    await expect(page.locator("#checkout-total")).toHaveText("$22.40");
    await fillAddress(page);
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.locator("#order-title")).toHaveText(
      "Order placed. Thank you!",
    );
    await expect(page.locator("#order-title")).toBeFocused();
    expect(
      (await page.locator("#order-reference").textContent()).trim(),
    ).toMatch(/^SC-[A-Z0-9]+$/);
    await expect(page.locator("#order-items")).toHaveText("1 × size L");
    await expect(page.locator("#order-total")).toHaveText("$22.40");
    await expect(page.locator("#order-address")).toHaveText(
      "Sam Rivera, 12 Example St, Apt 4, Newark, NJ 07102",
    );
    await expect(page.locator("#order-gift")).toBeVisible();
    await expect(page.locator("#cart-count")).toHaveText("0");
    await page.getByRole("button", { name: "Continue shopping" }).click();
    await expect(page.locator("#cart")).toBeHidden();
    await page.getByRole("button", { name: "Open shopping bag" }).click();
    await expect(page.locator("#cart-empty")).toBeVisible();
  });

  test("negative: an order needs a name and a full address", async ({
    page,
  }) => {
    await pickAndAdd(page, "M");
    await confirmAdd(page);
    await page.getByRole("button", { name: "Checkout" }).click();
    const place = page.getByRole("button", { name: "Place order" });
    await place.click();
    await expect(
      page.locator("#checkout-view .field-error:visible"),
    ).toHaveCount(5);
    await expect(page.getByLabel("Full name")).toBeFocused();
    await fillAddress(page);
    await expect(
      page.locator("#checkout-view .field-error:visible"),
    ).toHaveCount(0);
    for (const bad of ["", "0710", "abcde"]) {
      await page.getByLabel("ZIP code").fill(bad);
      await place.click();
      await expect(page.locator("#ship-zip-error")).toBeVisible();
      await expect(page.getByLabel("ZIP code")).toBeFocused();
      await expect(page.locator("#order-view")).toBeHidden();
    }
    await expect(page.locator("#cart-count")).toHaveText("1");
  });

  test("Back to bag keeps the bag and what was typed, and the address is never stored", async ({
    page,
  }) => {
    await pickAndAdd(page, "M");
    await confirmAdd(page);
    await page.getByRole("button", { name: "Checkout" }).click();
    await fillAddress(page);
    await page.getByRole("button", { name: "Back to bag" }).click();
    await expect(page.locator("#cart-items")).toContainText("Size: M");
    await page.getByRole("button", { name: "Checkout" }).click();
    await expect(page.getByLabel("Full name")).toHaveValue("Sam Rivera");
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.locator("#order-title")).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
    );
    expect(stored).not.toMatch(/Rivera|Example St|07102/);
    await expect(page.locator("#ship-name")).toHaveValue("");
  });

  test("checkout fits a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await pickAndAdd(page, "M");
    await confirmAdd(page);
    await page.getByRole("button", { name: "Checkout" }).click();
    expect(
      await page
        .locator("#cart")
        .evaluate((panel) => panel.scrollWidth <= panel.clientWidth),
    ).toBe(true);
    await page.getByRole("button", { name: "Place order" }).click();
    const bar = await page.locator("#cart .drawer-bar").boundingBox();
    const first = await page.getByLabel("Full name").boundingBox();
    expect(first.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  });

  test("the main menu on both store pages has no separate white tee link", async ({
    page,
  }) => {
    for (const route of ["/", "/version-b.html"]) {
      await page.goto(route);
      await expect(
        page
          .getByRole("navigation", { name: "Main navigation" })
          .getByRole("link"),
      ).toHaveText(["Shop", "Lookbook", "Questions"]);
    }
  });

  test("the bag is kept when the page reloads in the same tab", async ({
    page,
  }) => {
    await pickAndAdd(page, "M", "2");
    await confirmAdd(page);
    await page.reload();
    await expect(page.locator("#cart-count")).toHaveText("2");
  });

  test("the pop-up and the bag pass automated accessibility checks", async ({
    page,
  }) => {
    const scan = async () => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    };
    await pickAndAdd(page, "M");
    await scan();
    await confirmAdd(page);
    await scan();
    await page.getByRole("button", { name: "Checkout" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await scan();
  });

  test("no page text, label or title uses the words demo or concept", async ({
    page,
  }) => {
    const wording = () =>
      page.evaluate(() =>
        [
          document.title,
          document.body.innerText,
          ...[...document.querySelectorAll("dialog")].map(
            (dialog) => dialog.textContent,
          ),
          ...[...document.querySelectorAll("[alt], [aria-label], [title]")].map(
            (element) =>
              `${element.getAttribute("alt") ?? ""} ${element.getAttribute("aria-label") ?? ""} ${element.getAttribute("title") ?? ""}`,
          ),
          document.querySelector('meta[name="description"]').content,
        ].join(" "),
      );
    expect(await wording()).not.toMatch(/demo|concept/i);
    await pickAndAdd(page, "M");
    await confirmAdd(page);
    expect(await wording()).not.toMatch(/demo|concept/i);
  });
});

test("Version B: after the holiday sale the regular price returns", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-05T10:00:00"));
  await page.goto("/version-b.html");
  await expect(page.locator(".buy-box .price-now")).toHaveText("$28.00");
  await expect(page.locator(".buy-box .price-was")).toBeHidden();
  await expect(page.locator(".gallery-badge")).toBeHidden();
  await expect(page.getByLabel("Holiday sale")).toContainText(
    "Free delivery on every order.",
  );
  await page.locator('input[name="size"][value="M"]').check();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.locator("#modal-total")).toHaveText("$28.00");
  await expect(page.getByText("Arrives before Christmas")).toHaveCount(2);
  await expect(page.getByText("Arrives before Christmas").first()).toBeHidden();
});
