const gallery = document.querySelector(".gallery");

if (gallery) {
  const main = gallery.querySelector(".gallery-main img");
  const strip = gallery.querySelector(".gallery-thumbs");
  const thumbs = [...gallery.querySelectorAll(".gallery-thumb")];

  const show = (thumb) => {
    main.src = thumb.dataset.full;
    if (thumb.dataset.srcset) {
      main.srcset = thumb.dataset.srcset;
    } else {
      main.removeAttribute("srcset");
    }
    main.alt = thumb.dataset.alt;
    main.width = Number(thumb.dataset.w);
    main.height = Number(thumb.dataset.h);
    main.classList.toggle("flat-drawing", thumb.dataset.flat === "true");
    for (const other of thumbs) {
      other.setAttribute("aria-pressed", String(other === thumb));
    }
  };

  for (const thumb of thumbs) {
    thumb.addEventListener("click", () => show(thumb));
  }

  if (strip) {
    strip.hidden = false;
  }
}
