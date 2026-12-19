const progressBar = document.querySelector("#reading-progress");
const guideLinks = [...document.querySelectorAll(".guide-nav a")];
const lessons = [...document.querySelectorAll(".lesson")];

function updateReadingProgress() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
  progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
}

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    const activeLink = guideLinks.find((link) => link.hash === `#${entry.target.id}`);
    guideLinks.forEach((link) => link.classList.toggle("is-active", link === activeLink));
  });
}, { threshold: 0.18 });

lessons.forEach((lesson) => revealObserver.observe(lesson));
window.addEventListener("scroll", updateReadingProgress, { passive: true });
window.addEventListener("resize", updateReadingProgress);
updateReadingProgress();
