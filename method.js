(() => {
  const art = document.querySelector(".training-art");
  if (!art) return;
  const svg = art.querySelector(".training-signals");
  const figure = art.closest("figure");
  const button = figure.querySelector(".training-play");
  const caption = figure.querySelector(".training-caption");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = 25;
  const chapters = [
    [0, "The policy receives an image and a referring expression."],
    [2.38, "It samples several grounding trajectories for the same target."],
    [5, "Geometric rewards are normalized across the group to assign response credit."],
    [9.75, "Masked replay measures how much an action depends on interior or boundary evidence."],
    [15.15, "The evidence gate weights the action credit for eligible, geometrically useful moves."],
    [19.4, "Response credit and action credit travel to the same policy update."],
    [21.7, "Together they train the model to reason about the target and act on its coordinates."]
  ];
  let paused = motion.matches;
  let visible = false;
  let timer;
  let stage = -1;

  function updateCaption() {
    const t = svg.getCurrentTime() % cycle;
    let i = chapters.length - 1;
    while (i > 0 && t < chapters[i][0]) i--;
    if (i !== stage) {
      caption.textContent = chapters[i][1];
      stage = i;
    }
  }

  function sync() {
    clearInterval(timer);
    const playing = visible && !document.hidden && !paused;
    if (playing) {
      svg.unpauseAnimations();
      updateCaption();
      timer = setInterval(updateCaption, 140);
    } else {
      svg.pauseAnimations();
    }
    const label = paused ? "Play animation" : "Pause animation";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.querySelector("path").setAttribute("d", paused ? "M4 2l10 6-10 6z" : "M4 3h3v10H4zm5 0h3v10H9z");
  }

  svg.pauseAnimations();
  svg.setCurrentTime(0);
  button.hidden = false;
  button.addEventListener("click", () => {
    paused = !paused;
    sync();
  });
  motion.addEventListener("change", () => {
    paused = motion.matches;
    if (paused) {
      svg.setCurrentTime(0);
      stage = -1;
      caption.textContent = "Response credit and action credit jointly update the policy.";
    }
    sync();
  });
  window.observeCardPlayback(art, value => { visible = value; sync(); });
  document.addEventListener("visibilitychange", sync);
  sync();
})();
