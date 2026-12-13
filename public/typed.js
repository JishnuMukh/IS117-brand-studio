// Types the rotating words in the home page headline. The full sentence is
// always available to screen readers; this only animates the visible text.
const typed = document.querySelector("[data-typed]");

if (typed) {
  const words = typed.dataset.typed.split("|").filter(Boolean);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (words.length > 1 && !calm.matches) {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    let index = words.length - 1;

    const cycle = async () => {
      for (;;) {
        await wait(2200);
        const current = words[index];
        for (let length = current.length; length >= 0; length -= 1) {
          typed.textContent = current.slice(0, length);
          await wait(38);
        }
        index = (index + 1) % words.length;
        const next = words[index];
        await wait(250);
        for (let length = 1; length <= next.length; length += 1) {
          typed.textContent = next.slice(0, length);
          await wait(75);
        }
      }
    };

    typed.closest(".hero-typed")?.classList.add("is-typing");
    cycle();
  }
}
