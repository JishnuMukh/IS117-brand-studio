"use strict";

(() => {
  // The bag drawer is on every store page; the size form is only on the
  // product pages, so everything that needs the form checks for it first.
  if (!document.querySelector("#bag-drawer")) return;
  const form = document.querySelector("#product-form");

  const PRICE = 28;
  const STORAGE_KEY = "stapleCutOrder";
  const BAG_KEY = "stapleCutBag";
  const sizes = ["S", "M", "L", "XL"];

  // The unordered bag is kept for this browser tab only (sessionStorage), so
  // it survives moving between the home page and the product page.
  const readBag = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(BAG_KEY) ?? "[]");
      return Array.isArray(saved)
        ? saved.filter((size) => sizes.includes(size)).slice(0, 100)
        : [];
    } catch {
      return [];
    }
  };

  const saveBag = () => {
    try {
      sessionStorage.setItem(BAG_KEY, JSON.stringify(bag));
    } catch {
      // The bag still works for this page if the browser refuses storage.
    }
  };

  const bag = readBag();

  const MAX_QUANTITY = 10;

  const sizeError = document.querySelector("#size-error");
  const quantityInput = document.querySelector("#quantity");
  const quantityError = document.querySelector("#quantity-error");
  const addMessage = document.querySelector("#add-message");
  const addMessageText = document.querySelector("#add-message-text");
  const bagCount = document.querySelector("#bag-count");
  const bagStatus = document.querySelector("#bag-status");
  const bagItems = document.querySelector("#bag-items");
  const bagTotal = document.querySelector("#bag-total");
  const clearBag = document.querySelector("#clear-bag");
  const placeOrder = document.querySelector("#place-order");
  const historyStatus = document.querySelector("#history-status");
  const orderRecord = document.querySelector("#order-record");
  const orderReference = document.querySelector("#order-reference");
  const orderItems = document.querySelector("#order-items");
  const orderTotal = document.querySelector("#order-total");
  const orderDate = document.querySelector("#order-date");
  const clearOrder = document.querySelector("#clear-order");
  const clearConfirm = document.querySelector("#clear-confirm");
  const clearConfirmYes = document.querySelector("#clear-confirm-yes");
  const clearConfirmNo = document.querySelector("#clear-confirm-no");
  const bagClose = document.querySelector("#bag-close");

  const countBySize = () =>
    sizes
      .map((size) => ({
        size,
        quantity: bag.filter((item) => item === size).length,
      }))
      .filter((line) => line.quantity > 0);

  const renderBag = () => {
    saveBag();
    bagCount.textContent = String(bag.length);
    clearBag.disabled = bag.length === 0;
    placeOrder.disabled = bag.length === 0;
    bagTotal.textContent = `Total: $${bag.length * PRICE} USD`;
    if (bag.length === 0 && addMessage) addMessage.hidden = true;
    bagItems.replaceChildren();
    countBySize().forEach(({ size, quantity }) => {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = `White T-shirt · Size ${size} · Quantity ${quantity}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "text-button";
      remove.dataset.size = size;
      remove.textContent = "Remove one";
      remove.setAttribute("aria-label", `Remove one size ${size} T-shirt`);
      item.append(label, remove);
      bagItems.append(item);
    });
  };

  // A saved order is only trusted if it has the shape this page wrote.
  const isValidOrder = (order) =>
    Boolean(order) &&
    typeof order.reference === "string" &&
    /^SC-[A-Z0-9]+$/.test(order.reference) &&
    Number.isInteger(order.total) &&
    order.total > 0 &&
    typeof order.placedAt === "string" &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    order.items.every(
      (line) =>
        sizes.includes(line.size) &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0,
    );

  const readOrder = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;
      const order = JSON.parse(saved);
      return isValidOrder(order) ? order : null;
    } catch {
      return null;
    }
  };

  const saveOrder = (order) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
      return true;
    } catch {
      return false;
    }
  };

  const removeOrder = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing was saved, so there is nothing to remove.
    }
  };

  const renderHistory = () => {
    const order = readOrder();
    orderRecord.hidden = !order;
    clearOrder.hidden = !order;
    clearConfirm.hidden = true;
    if (!order) {
      historyStatus.textContent = "No saved demo order yet.";
      return;
    }
    orderReference.textContent = order.reference;
    orderItems.textContent = order.items
      .map((line) => `${line.quantity} × size ${line.size}`)
      .join(", ");
    orderTotal.textContent = `$${order.total} USD`;
    orderDate.textContent = new Date(order.placedAt).toLocaleString();
    historyStatus.textContent = "A saved demo order was found in this browser.";
  };

  if (form) {
    const clearFieldErrors = () => {
      sizeError.hidden = true;
      quantityError.hidden = true;
      form.querySelectorAll('input[name="size"]').forEach((input) => {
        input.removeAttribute("aria-invalid");
      });
      quantityInput.removeAttribute("aria-invalid");
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearFieldErrors();
      addMessage.hidden = true;
      const selected = form.querySelector('input[name="size"]:checked');
      if (!selected || !sizes.includes(selected.value)) {
        sizeError.hidden = false;
        form.querySelectorAll('input[name="size"]').forEach((input) => {
          input.setAttribute("aria-invalid", "true");
        });
        form.querySelector('input[name="size"]').focus();
        return;
      }

      const quantity = Number(quantityInput.value);
      if (
        quantityInput.value.trim() === "" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_QUANTITY
      ) {
        quantityError.hidden = false;
        quantityInput.setAttribute("aria-invalid", "true");
        quantityInput.focus();
        return;
      }

      for (let count = 0; count < quantity; count += 1)
        bag.push(selected.value);
      renderBag();
      quantityInput.value = "1";
      const itemWord = bag.length === 1 ? "item" : "items";
      const shirtWord = quantity === 1 ? "T-shirt" : "T-shirts";
      bagStatus.textContent = `Added ${quantity} white ${shirtWord} in size ${selected.value}. Your demo bag has ${bag.length} ${itemWord}.`;
      addMessageText.textContent = `Added ${quantity} in size ${selected.value}. Demo bag: ${bag.length} ${itemWord}, total $${bag.length * PRICE} USD.`;
      addMessage.hidden = false;
    });

    form.addEventListener("change", clearFieldErrors);
    quantityInput.addEventListener("input", () => {
      quantityError.hidden = true;
      quantityInput.removeAttribute("aria-invalid");
    });
  }

  bagItems.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-size]");
    if (!button) return;
    const size = button.dataset.size;
    const index = bag.lastIndexOf(size);
    if (index === -1) return;
    bag.splice(index, 1);
    if (addMessage) addMessage.hidden = true;
    renderBag();
    const itemWord = bag.length === 1 ? "item" : "items";
    bagStatus.textContent = `Removed one white T-shirt in size ${size}. Your demo bag has ${bag.length} ${itemWord}.`;
    const next =
      bagItems.querySelector(`button[data-size="${size}"]`) ??
      bagItems.querySelector("button") ??
      bagClose ??
      form?.querySelector('input[name="size"]');
    next?.focus();
  });

  clearBag.addEventListener("click", () => {
    bag.length = 0;
    renderBag();
    bagStatus.textContent =
      "Your demo bag is empty. Choose a size to try it again.";
    (bagClose ?? form?.querySelector('input[name="size"]:checked'))?.focus();
  });

  placeOrder.addEventListener("click", () => {
    if (bag.length === 0) return;
    const order = {
      reference: `SC-${Date.now().toString(36).toUpperCase()}`,
      items: countBySize(),
      total: bag.length * PRICE,
      placedAt: new Date().toISOString(),
    };
    if (!saveOrder(order)) {
      bagStatus.textContent =
        "This browser would not save the demo order, so it was not placed. Your bag is unchanged.";
      return;
    }
    bag.length = 0;
    renderBag();
    bagStatus.textContent = `Demo order ${order.reference} placed. Total $${order.total} USD. It is saved in the order history below.`;
    renderHistory();
    historyStatus.focus();
  });

  clearOrder.addEventListener("click", () => {
    clearOrder.hidden = true;
    clearConfirm.hidden = false;
    clearConfirmNo.focus();
  });

  clearConfirmNo.addEventListener("click", () => {
    clearConfirm.hidden = true;
    clearOrder.hidden = false;
    historyStatus.textContent =
      "Deletion cancelled. The saved demo order was kept.";
    clearOrder.focus();
  });

  clearConfirmYes.addEventListener("click", () => {
    removeOrder();
    renderHistory();
    historyStatus.focus();
  });

  renderBag();
  if (bag.length > 0) {
    const itemWord = bag.length === 1 ? "item" : "items";
    bagStatus.textContent = `Your demo bag has ${bag.length} ${itemWord}.`;
  }
  renderHistory();
})();
