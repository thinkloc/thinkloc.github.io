{
  for (const row of document.querySelectorAll(".trace-strip")) {
    const panels = [...row.querySelectorAll(".trace-frame")].map((panel) => ({
      index: Number(panel.dataset.step),
      stage: panel.querySelector(".trace-stage"),
      steps: supplementaryTraces[panel.dataset.figure],
      score: panel.querySelector(".frame-score"),
    }));
    let timer;
    let visible = false;

    function play() {
      for (const { index, stage, steps, score } of panels) {
        drawActionOverlay(
          stage,
          steps[index],
          steps[index - 1],
          index === steps.length - 2,
        );
        animateIoU(score, steps[index].iou, steps[index - 1]?.iou);
      }
    }

    function syncPlayback() {
      clearInterval(timer);
      if (!visible || document.hidden) return;
      play();
      if (motionPreference.matches) return;
      timer = setInterval(play, 2550);
    }

    window.observeCardPlayback(row, value => { visible = value; syncPlayback(); }, .15);
    document.addEventListener("visibilitychange", syncPlayback);
    motionPreference.addEventListener("change", syncPlayback);
  }
}
