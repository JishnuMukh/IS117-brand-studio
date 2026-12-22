"use strict";

// Shopping bag panel (every store page), plus the size form and the
// add-to-bag pop-up on the product page.
(() => {
  const cart = document.querySelector("#cart");
  if (!cart) return;
  const form = document.querySelector("#product-form");
  const modal = document.querySelector("#add-modal");

  const SIZES = ["S", "M", "L", "XL"];
  const MAX_PER_SIZE = 10;
  const CART_KEY = "stapleCutBag-b";
  const PRICE = Number(cart.dataset.price);
  const SALE_PRICE = Number(cart.dataset.salePrice);
  const saleEnds = new Date(`${cart.dataset.saleEnds}T23:59:59`);

  const today = new Date();
  const onSale = today <= saleEnds;
  const unit = onSale ? SALE_PRICE : PRICE;
  const money = (cents) => `$${(cents / 100).toFixed(2)}`;

  const arrival = new Date(today);
  arrival.setDate(arrival.getDate() + 5);
  const arrivalText = arrival.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const beforeChristmas = arrival.getMonth() === 11 && arrival.getDate() <= 24;

  // Prices, sale labels and delivery dates on the page.
  document.querySelectorAll("[data-unit-price]").forEach((element) => {
    element.textContent = money(unit);
  });
  document.querySelectorAll("[data-sale-only]").forEach((element) => {
    element.hidden = !onSale;
  });
  document.querySelectorAll("[data-after-sale]").forEach((element) => {
    element.hidden = onSale;
  });
  document.querySelectorAll("[data-delivery-date]").forEach((element) => {
    element.textContent = arrivalText;
  });
  document.querySelectorAll("[data-before-christmas]").forEach((element) => {
    element.hidden = !beforeChristmas;
  });

  // ------------------------------------------------------------ bag state
  const readBag = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CART_KEY) ?? "{}");
      const bag = {};
      for (const size of SIZES) {
        const quantity = Number(saved?.[size]);
        if (Number.isInteger(quantity) && quantity > 0) {
          bag[size] = Math.min(quantity, MAX_PER_SIZE);
        }
      }
      return bag;
    } catch {
      return {};
    }
  };

  const bag = readBag();

  const saveBag = () => {
    try {
      sessionStorage.setItem(CART_KEY, JSON.stringify(bag));
    } catch {
      // The bag still works on this page if the browser refuses storage.
    }
  };

  const itemCount = () =>
    Object.values(bag).reduce((total, quantity) => total + quantity, 0);
  const itemWord = (count) => (count === 1 ? "item" : "items");

  // ------------------------------------------------------------ elements
  const cartCount = document.querySelector("#cart-count");
  const cartStatus = cart.querySelector("#cart-status");
  const cartFree = cart.querySelector("#cart-free");
  const cartItems = cart.querySelector("#cart-items");
  const cartEmpty = cart.querySelector("#cart-empty");
  const cartSummary = cart.querySelector("#cart-summary");
  const cartItemsLabel = cart.querySelector("#cart-items-label");
  const cartSubtotal = cart.querySelector("#cart-subtotal");
  const cartSavings = cart.querySelector("#cart-savings");
  const cartGift = cart.querySelector("#cart-gift");
  const cartClose = cart.querySelector("#cart-close");
  const cartView = cart.querySelector("#cart-view");
  const checkoutView = cart.querySelector("#checkout-view");
  const orderView = cart.querySelector("#order-view");

  const say = (message) => {
    cartStatus.textContent = message;
  };

  // ------------------------------------------------------------ bag panel
  const SVG = "http://www.w3.org/2000/svg";
  const trashIcon = () => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute(
      "d",
      "M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z",
    );
    svg.append(path);
    return svg;
  };

  const lineButton = (label, action, size, content) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.dataset.size = size;
    button.setAttribute("aria-label", label);
    if (typeof content === "string") {
      button.textContent = content;
    } else {
      button.append(content);
    }
    return button;
  };

  const renderBag = () => {
    saveBag();
    const count = itemCount();
    cartCount.textContent = String(count);
    cartItems.replaceChildren();

    for (const size of SIZES) {
      const quantity = bag[size];
      if (!quantity) continue;

      const item = document.createElement("li");
      item.className = "cart-item";
      item.dataset.size = size;

      const image = document.createElement("img");
      image.src = "assets/photos/tee-front-640.jpg";
      image.alt = "";
      image.width = 640;
      image.height = 801;

      const info = document.createElement("div");
      info.className = "cart-info";
      const name = document.createElement("p");
      name.className = "cart-name";
      name.textContent = `The Staple Cut White Tee, White, ${size}`;
      const stock = document.createElement("p");
      stock.className = "in-stock";
      stock.textContent = "In stock";
      const delivery = document.createElement("p");
      delivery.className = "cart-delivery";
      const free = document.createElement("strong");
      free.textContent = "FREE delivery";
      delivery.append(free, ` ${arrivalText}`);
      const details = document.createElement("p");
      details.className = "cart-details";
      details.textContent = `Size: ${size} · Color: White`;

      const controls = document.createElement("div");
      controls.className = "cart-controls";
      const stepper = document.createElement("div");
      stepper.className = "stepper";
      stepper.setAttribute("role", "group");
      stepper.setAttribute("aria-label", `Quantity for size ${size}`);
      const minus =
        quantity === 1
          ? lineButton(`Delete size ${size}`, "delete", size, trashIcon())
          : lineButton(`Remove one size ${size}`, "minus", size, "−");
      const amount = document.createElement("span");
      amount.className = "stepper-value";
      amount.textContent = String(quantity);
      const plus = lineButton(`Add one size ${size}`, "plus", size, "+");
      plus.disabled = quantity >= MAX_PER_SIZE;
      stepper.append(minus, amount, plus);
      const remove = lineButton(
        `Delete size ${size}`,
        "delete",
        size,
        "Delete",
      );
      remove.className = "text-button";
      controls.append(stepper, remove);

      info.append(name, stock, delivery, details, controls);

      const price = document.createElement("p");
      price.className = "cart-price";
      price.textContent = money(unit * quantity);
      if (onSale) {
        const was = document.createElement("s");
        was.textContent = money(PRICE * quantity);
        price.append(" ", was);
      }

      item.append(image, info, price);
      cartItems.append(item);
    }

    const empty = count === 0;
    cartEmpty.hidden = !empty;
    cartSummary.hidden = empty;
    cartFree.hidden = empty;
    cartItemsLabel.textContent = `${count} ${itemWord(count)}`;
    cartSubtotal.textContent = money(unit * count);
    cartSavings.hidden = empty || !onSale;
    cartSavings.textContent = `You save ${money((PRICE - unit) * count)} with the holiday sale.`;
  };

  const showView = (view) => {
    for (const each of [cartView, checkoutView, orderView]) {
      each.hidden = each !== view;
    }
    cart.scrollTop = 0;
  };

  const showBag = () => {
    showView(cartView);
    if (!cart.open) cart.showModal();
  };

  // ------------------------------------------------------------ product form
  // Only the product page has the size form and the pop-up.
  if (form && modal) {
    const sizeError = form.querySelector("#size-error");
    const quantityInput = form.querySelector("#quantity");
    const quantityError = form.querySelector("#quantity-error");
    const sizeInputs = [...form.querySelectorAll('input[name="size"]')];

    const modalSize = modal.querySelector("#modal-size");
    const modalQuantity = modal.querySelector("#modal-qty");
    const modalTotal = modal.querySelector("#modal-total");

    const clearErrors = () => {
      sizeError.hidden = true;
      quantityError.hidden = true;
      sizeInputs.forEach((input) => input.removeAttribute("aria-invalid"));
      quantityInput.removeAttribute("aria-invalid");
    };

    const updateModalTotal = () => {
      modalTotal.textContent = money(unit * Number(modalQuantity.value));
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearErrors();
      const selected = sizeInputs.find((input) => input.checked);
      if (!selected) {
        sizeError.hidden = false;
        sizeInputs.forEach((input) =>
          input.setAttribute("aria-invalid", "true"),
        );
        sizeInputs[0].focus();
        return;
      }
      const quantity = Number(quantityInput.value);
      if (
        quantityInput.value.trim() === "" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_PER_SIZE
      ) {
        quantityError.hidden = false;
        quantityInput.setAttribute("aria-invalid", "true");
        quantityInput.focus();
        return;
      }
      modalSize.value = selected.value;
      modalQuantity.value = String(quantity);
      updateModalTotal();
      modal.showModal();
    });

    form.addEventListener("change", clearErrors);
    quantityInput.addEventListener("input", () => {
      quantityError.hidden = true;
      quantityInput.removeAttribute("aria-invalid");
    });

    // ------------------------------------------------------------ pop-up
    modalQuantity.addEventListener("change", updateModalTotal);
    modalSize.addEventListener("change", () => {
      const match = sizeInputs.find((input) => input.value === modalSize.value);
      if (match) match.checked = true;
    });

    modal.querySelector("#modal-close").addEventListener("click", () => {
      modal.close();
    });
    modal.querySelector("#modal-cancel").addEventListener("click", () => {
      modal.close();
    });
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.close();
    });
    modal.querySelector("#modal-details").addEventListener("click", () => {
      modal.close();
    });

    modal.querySelector("#modal-confirm").addEventListener("click", () => {
      const size = modalSize.value;
      const quantity = Number(modalQuantity.value);
      if (!SIZES.includes(size) || !Number.isInteger(quantity)) return;
      const before = bag[size] ?? 0;
      bag[size] = Math.min(before + quantity, MAX_PER_SIZE);
      const added = bag[size] - before;
      quantityInput.value = "1";
      modal.close();
      renderBag();
      showBag();
      const shirts = added === 1 ? "tee" : "tees";
      say(
        added < quantity
          ? `Added ${added} ${shirts} in size ${size}. The limit is ${MAX_PER_SIZE} per size.`
          : `Added ${added} white ${shirts} in size ${size} to your bag.`,
      );
    });
  }

  // ------------------------------------------------------------ bag panel
  document.querySelector("#cart-open").addEventListener("click", showBag);
  cartClose.addEventListener("click", () => cart.close());
  cart.querySelector("#cart-continue").addEventListener("click", () => {
    cart.close();
  });
  cart.querySelector("#order-done").addEventListener("click", () => {
    cart.close();
  });
  cart.addEventListener("click", (event) => {
    if (event.target === cart) cart.close();
  });

  cartItems.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, size } = button.dataset;
    if (!bag[size]) return;
    if (action === "plus") {
      bag[size] = Math.min(bag[size] + 1, MAX_PER_SIZE);
      say(`Size ${size}: quantity ${bag[size]}.`);
    } else if (action === "minus") {
      bag[size] -= 1;
      say(`Size ${size}: quantity ${bag[size]}.`);
    } else if (action === "delete") {
      delete bag[size];
      say(`Removed size ${size} from your bag.`);
    }
    renderBag();
    const next =
      cartItems.querySelector(
        `li[data-size="${size}"] button[data-action="${action}"]`,
      ) ??
      cartItems.querySelector(`li[data-size="${size}"] .stepper button`) ??
      cartItems.querySelector("button") ??
      cartClose;
    next.focus();
  });

  // ------------------------------------------------------------ checkout
  // The name and address stay on the page: they are never saved or sent, and
  // they are cleared once the order is placed.
  const fields = [...checkoutView.querySelectorAll(".checkout-input")];
  const orderLines = () =>
    SIZES.filter((size) => bag[size])
      .map((size) => `${bag[size]} × size ${size}`)
      .join(", ");
  const valueOf = (name) => checkoutView.elements[name].value.trim();

  const isFilledIn = (field) => {
    const value = field.value.trim();
    if (field.name === "zip") return /^\d{5}(-\d{4})?$/.test(value);
    // A name, street and city each need at least one letter.
    if (["name", "street", "city"].includes(field.name)) {
      return /\p{L}/u.test(value);
    }
    return !field.required || value !== "";
  };

  const markField = (field, valid) => {
    const error = checkoutView.querySelector(`#${field.id}-error`);
    if (!error) return;
    error.hidden = valid;
    if (valid) field.removeAttribute("aria-invalid");
    else field.setAttribute("aria-invalid", "true");
  };

  cart.querySelector("#checkout-open").addEventListener("click", () => {
    const count = itemCount();
    if (count === 0) return;
    checkoutView.querySelector("#checkout-items").textContent = orderLines();
    checkoutView.querySelector("#checkout-total").textContent = money(
      unit * count,
    );
    showView(checkoutView);
    checkoutView.querySelector("#checkout-title").focus();
  });

  checkoutView.querySelector("#checkout-back").addEventListener("click", () => {
    showView(cartView);
    cart.querySelector("#checkout-open").focus();
  });

  // An error goes away as soon as that field is right.
  checkoutView.addEventListener("input", (event) => {
    const field = event.target;
    if (field.getAttribute("aria-invalid") === "true" && isFilledIn(field)) {
      markField(field, true);
    }
  });

  checkoutView.addEventListener("submit", (event) => {
    event.preventDefault();
    const count = itemCount();
    if (count === 0) return;
    fields.forEach((field) => markField(field, isFilledIn(field)));
    const firstWrong = fields.find((field) => !isFilledIn(field));
    if (firstWrong) {
      firstWrong.focus();
      return;
    }
    const street = [valueOf("street"), valueOf("unit")]
      .filter(Boolean)
      .join(", ");
    orderView.querySelector("#order-reference").textContent =
      `SC-${Date.now().toString(36).toUpperCase()}`;
    orderView.querySelector("#order-items").textContent = orderLines();
    orderView.querySelector("#order-total").textContent = money(unit * count);
    orderView.querySelector("#order-address").textContent =
      `${valueOf("name")}, ${street}, ${valueOf("city")}, ${valueOf("state")} ${valueOf("zip")}`;
    orderView.querySelector("#order-date").textContent = arrivalText;
    orderView.querySelector("#order-gift").hidden = !cartGift.checked;
    for (const size of SIZES) delete bag[size];
    cartGift.checked = false;
    checkoutView.reset();
    renderBag();
    showView(orderView);
    orderView.querySelector("#order-title").focus();
  });

  renderBag();
})();
