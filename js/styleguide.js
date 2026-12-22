const swatches = document.querySelectorAll('.swatch');
const copied = document.getElementById('copied');
const tocLinks = document.querySelectorAll('.sg-toc a');
const chapters = document.querySelectorAll('.chapter');

function checkElements() {
  return swatches.length && copied && tocLinks.length && chapters.length;
}

function copyColors() {
  swatches.forEach((swatch) => {
    swatch.addEventListener('click', async () => {
      const hex = swatch.dataset.hex;
      try {
        await navigator.clipboard.writeText(hex);
        copied.textContent = `Скопировано: ${hex}`;
      } catch {
        copied.textContent = `Код цвета: ${hex}`;
      }
    });
  });
}

// marks the chapter that is in the middle of the screen
function markCurrentChapter() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      tocLinks.forEach((link) => {
        link.classList.toggle('current', link.hash === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  chapters.forEach((chapter) => observer.observe(chapter));
}

if (checkElements()) {
  copyColors();
  markCurrentChapter();
}
