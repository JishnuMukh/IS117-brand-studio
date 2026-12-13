const drawer = document.querySelector("#bag-drawer");

if (drawer && typeof drawer.showModal === "function") {
  const bagHashes = ["#demo-bag", "#order-history"];

  const open = () => {
    if (!drawer.open) drawer.showModal();
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href="#demo-bag"]');
    if (!link || drawer.contains(link)) return;
    event.preventDefault();
    open();
    drawer.scrollTop = 0;
  });

  drawer.querySelector("#bag-close")?.addEventListener("click", () => {
    drawer.close();
  });

  // A click on the dimmed area outside the panel closes it.
  drawer.addEventListener("click", (event) => {
    if (event.target === drawer) drawer.close();
  });

  drawer.addEventListener("close", () => {
    if (bagHashes.includes(window.location.hash)) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  });

  if (bagHashes.includes(window.location.hash)) {
    open();
    document.querySelector(window.location.hash)?.scrollIntoView();
  }
}
