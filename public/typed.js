// Types the rotating words in the home page headline once, then settles on
// the full sentence. The heading's accessible name is always the full
// sentence; this only animates the visible words.
const typed = document.querySelector("[data-typed]");

if (typed) {
  const words = typed.dataset.typed.split("|").filter(Boolean);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const holder = typed.closest(".hero-typed");

  if (words.length > 1 && !calm.matches) {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const erase = async (text) => {
      for (let length = text.length; length >= 0; length -= 1) {
        typed.textContent = text.slice(0, length);
        await wait(40);
      }
    };

    const type = async (text) => {
      for (let length = 1; length <= text.length; length += 1) {
        typed.textContent = text.slice(0, length);
        await wait(95);
      }
    };

    // One pass through the words, ending on the last one ("every day.").
    const run = async () => {
      let current = typed.textContent;
      for (const word of words) {
        if (word === current) continue;
        await wait(1800);
        await erase(current);
        await wait(200);
        await type(word);
        current = word;
      }
      holder?.classList.remove("is-typing");
    };

    holder?.classList.add("is-typing");
    run();
  }
}
