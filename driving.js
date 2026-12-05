{
  const carousel = document.querySelector(".road-carousel");
  const track = carousel.querySelector(".road-track");
  const slides = [...track.querySelectorAll(".road-pair")];
  const pages = carousel.querySelector(".road-pages");
  const playback = carousel.querySelector(".road-motion");
  const progressBar = carousel.querySelector(".road-progress i");
  const interval = 4400;
  let current = -1;
  let paused = motionPreference.matches;
  let visible = false;
  let timer;
  let scrollTimer;
  let progress;
  let viewportWidth = track.clientWidth;

  const tabs = slides.map((slide, index) => {
    const title = slide.querySelector("h3").textContent;
    slide.id = "driving-case-" + (index + 1);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(index + 1).padStart(2, "0");
    button.title = title;
    button.setAttribute("aria-label", "Show driving case " + (index + 1) + ", " + title);
    button.setAttribute("aria-controls", slide.id);
    button.addEventListener("click", () => navigate(index));
    return button;
  });
  pages.replaceChildren(...tabs);

  function schedule() {
    clearTimeout(timer);
    progress?.cancel();
    if (paused || !visible || document.hidden) return;
    progress = progressBar.animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: interval, fill: "forwards" },
    );
    timer = setTimeout(() => navigate(current + 1), interval);
  }

  function update() {
    const index = Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
    if (current !== index) {
      current = index;
      tabs.forEach((tab, step) => {
        slides[step].inert = step !== index;
        if (step === index) tab.setAttribute("aria-current", "true");
        else tab.removeAttribute("aria-current");
      });
      for (const step of [index, (index + 1) % slides.length]) {
        for (const img of slides[step].querySelectorAll("img")) img.loading = "eager";
      }
    }
    schedule();
  }

  function navigate(index) {
    clearTimeout(timer);
    const next = (index + slides.length) % slides.length;
    if (current === next) {
      schedule();
      return;
    }
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: motionPreference.matches || Math.abs(next - current) !== 1 ? "instant" : "smooth",
    });
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(update, 550);
  }

  function setPaused(value) {
    paused = value;
    const label = paused ? "Play driving cases" : "Pause driving cases";
    playback.textContent = paused ? "▷" : "Ⅱ";
    playback.setAttribute("aria-label", label);
    playback.title = label;
    schedule();
  }

  carousel.querySelector(".road-prev").addEventListener("click", () => navigate(current - 1));
  carousel.querySelector(".road-next").addEventListener("click", () => navigate(current + 1));
  playback.addEventListener("click", () => setPaused(!paused));
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(update, 100);
  }, { passive: true });
  track.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    navigate(current + (event.key === "ArrowRight" ? 1 : -1));
  });
  window.observeCardPlayback(track, value => { visible = value; schedule(); });
  new ResizeObserver(() => {
    if (track.clientWidth === viewportWidth) return;
    viewportWidth = track.clientWidth;
    track.scrollTo({ left: current * viewportWidth, behavior: "instant" });
  }).observe(track);
  document.addEventListener("visibilitychange", schedule);
  motionPreference.addEventListener("change", ({ matches }) => setPaused(matches));
  update();
  setPaused(paused);
}
