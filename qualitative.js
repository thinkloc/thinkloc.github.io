{
  const track = document.querySelector(".qualitative-track");
  const pager = document.querySelector(".qualitative-pages");
  const template = document.querySelector("#qualitative-tile");
  const control = document.querySelector(".qualitative-motion");
  const transitionTime = 620;
  const durations = { box: 1250, add: 1330, delete: 1000, move: 1320 };
  const tilesPerGroup = 4;
  let groupIndex = 0;
  let visible = false;
  let moving = false;
  let rest = 0;
  let scrollTimer;
  let fade;
  let navigation = 0;
  let paused = motionPreference.matches;
  let raf = 0;
  let lastTime;

  function formatScore(value) {
    return value === null ? "—" : value.toFixed(3);
  }

  function opacity(shape, value) {
    shape.setAttribute("opacity", value);
  }

  function rectangle(shape, [left, top, right, bottom]) {
    shape.setAttribute("x", left);
    shape.setAttribute("y", top);
    shape.setAttribute("width", right - left);
    shape.setAttribute("height", bottom - top);
  }

  function blendBox(from, to, fraction) {
    return from.map((edge, index) => edge + (to[index] - edge) * fraction);
  }

  function collapsedBox([left, top, right, bottom], scale) {
    const x = (left + right) / 2;
    const y = (top + bottom) / 2;
    return blendBox([x, y, x, y], [left, top, right, bottom], scale);
  }

  function changedEdges(before, after, [left, top, right, bottom]) {
    const paths = [
      "M" + left + "," + top + "V" + bottom,
      "M" + left + "," + top + "H" + right,
      "M" + right + "," + top + "V" + bottom,
      "M" + left + "," + bottom + "H" + right,
    ];
    return paths.filter((_, index) => Math.abs(before[index] - after[index]) > 0.18).join(" ");
  }

  function render(tile) {
    const { index, states, prediction, ghost, edges, cross, score } = tile;
    const step = states[index];
    const previous = states[index - 1];
    const fraction = motionPreference.matches ? 1 : Math.min(1, tile.elapsed / transitionTime);
    const eased = fraction * fraction * (3 - 2 * fraction);
    let box = step.box;
    let alpha = 1;

    opacity(ghost, 0);
    opacity(edges, 0);
    opacity(cross, 0);
    if (step.verb === "move" && previous?.box && box && fraction < 1) {
      const moving = blendBox(previous.box, box, eased);
      rectangle(ghost, previous.box);
      opacity(ghost, 0.58 * (1 - eased));
      edges.setAttribute("d", changedEdges(previous.box, box, moving));
      opacity(edges, Math.sin(Math.PI * fraction) * 0.88);
      box = moving;
    } else if (step.verb === "delete" && previous?.box && fraction < 1) {
      const exit = Math.max(0, (fraction - 0.2) / 0.8);
      box = collapsedBox(previous.box, 1 - 0.36 * exit * exit);
      alpha = 1 - exit;
      const [left, top, right, bottom] = box;
      cross.setAttribute("d", "M" + left + "," + top + "L" + right + "," + bottom +
        "M" + right + "," + top + "L" + left + "," + bottom);
      opacity(cross, Math.sin(Math.PI * fraction));
    } else if (box && (step.verb === "box" || step.verb === "add") && fraction < 1) {
      box = collapsedBox(box, 0.24 + 0.76 * eased);
      alpha = eased;
    }

    if (box) rectangle(prediction, box);
    opacity(prediction, box ? alpha : 0);
    const value = formatScore(fraction >= 0.93 ? step.iou : previous?.iou ?? null);
    if (score.textContent !== value) score.textContent = value;
  }

  function showStep(tile, index, elapsed) {
    tile.index = index;
    tile.elapsed = elapsed;
    tile.done = false;
    const step = tile.states[index];
    tile.figure.dataset.action = step.verb;
    tile.figure.dataset.final = String(index === tile.states.length - 1);
    tile.action.textContent = "<" + step.verb + ">";
    render(tile);
  }

  function makeTile(entry, position) {
    const figure = template.content.firstElementChild.cloneNode(true);
    const photo = figure.querySelector(".qualitative-photo");
    const image = photo.querySelector("img");
    const tile = {
      figure,
      image,
      states: entry.states.filter((step) => step.verb !== "end"),
      cadence: (position % 4) * 120,
      action: figure.querySelector(".qualitative-action"),
      score: figure.querySelector(".qualitative-score strong"),
      prediction: figure.querySelector(".qualitative-box"),
      ghost: figure.querySelector(".qualitative-ghost"),
      edges: figure.querySelector(".qualitative-edges"),
      cross: figure.querySelector(".qualitative-cross"),
    };

    photo.style.setProperty("--ratio", entry.w / entry.h);
    image.width = entry.w;
    image.height = entry.h;
    image.alt = entry.alt;
    image.src = entry.img;
    rectangle(figure.querySelector(".qualitative-truth"), entry.gt);
    showStep(tile, 0, transitionTime);
    return tile;
  }

  const tiles = qualitativeCases.map(makeTile);
  const groups = [];
  for (let i = 0; i < tiles.length; i += tilesPerGroup) {
    const members = tiles.slice(i, i + tilesPerGroup);
    const row = document.createElement("div");
    row.className = "qualitative-group";
    row.setAttribute("role", "group");
    row.append(...members.map((tile) => tile.figure));
    groups.push({ row, members });
  }
  track.replaceChildren(...groups.map(({ row }) => row));

  const pages = groups.map(({ row }, index) => {
    const name = "Group " + (index + 1) + " of " + groups.length;
    row.setAttribute("aria-label", name);
    const button = document.createElement("button");
    button.type = "button";
    button.title = name;
    button.setAttribute("aria-label", "Show " + name.toLowerCase());
    button.addEventListener("click", () => goToGroup(index));
    return button;
  });
  pager.replaceChildren(...pages);

  function showGroup(index) {
    groupIndex = index;
    rest = 0;
    const next = (index + 1) % groups.length;
    groups.forEach(({ row }, i) => {
      row.inert = i !== index;
      if (i === index) pages[i].setAttribute("aria-current", "true");
      else pages[i].removeAttribute("aria-current");
    });
    for (const tile of [...groups[index].members, ...groups[next].members]) {
      tile.image.loading = "eager";
    }
    for (const tile of groups[index].members) showStep(tile, 0, transitionTime);
  }

  function finishScroll() {
    const next = Math.min(groups.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
    if (next !== groupIndex) showGroup(next);
    moving = false;
    syncPlayback();
  }

  function watchScroll() {
    moving = true;
    syncPlayback();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(finishScroll, 110);
  }

  async function goToGroup(index) {
    const next = (index + groups.length) % groups.length;
    const request = ++navigation;
    fade?.cancel();
    moving = true;
    syncPlayback();
    const adjacent = Math.abs(next - groupIndex) === 1;
    const smooth = !motionPreference.matches && visible;
    const fadeBetween = smooth && !adjacent && groupIndex !== next;
    if (fadeBetween) {
      fade = track.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" });
      await fade.finished.catch(() => {});
      if (request !== navigation) return;
    }
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: smooth && adjacent ? "smooth" : "instant",
    });
    if (!smooth || !adjacent) {
      clearTimeout(scrollTimer);
      finishScroll();
    }
    if (fadeBetween) {
      fade.cancel();
      fade = track.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    }
  }

  function tick(time) {
    raf = 0;
    const delta = lastTime === undefined ? 0 : Math.min(100, time - lastTime);
    lastTime = time;
    const { members } = groups[groupIndex];
    for (const tile of members) {
      if (tile.done || !tile.image.complete) continue;
      if (!tile.image.naturalWidth) {
        tile.done = true;
        continue;
      }
      const { index, states } = tile;
      const wasSettled = tile.elapsed >= transitionTime;
      tile.elapsed += delta;
      const final = index === states.length - 1;
      const duration = durations[states[index].verb] + (index === 0 ? tile.cadence : 0);
      if (tile.elapsed >= duration) {
        if (final) tile.done = true;
        else showStep(tile, index + 1, 0);
      } else if (!wasSettled) {
        render(tile);
      }
    }
    if (members.every((tile) => tile.done)) {
      rest += delta;
      if (rest >= 1050) {
        goToGroup(groupIndex + 1);
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    if (paused || document.hidden || !visible || moving) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastTime = undefined;
    } else if (!raf) {
      raf = requestAnimationFrame(tick);
    }
  }

  function setPaused(value) {
    paused = value;
    const label = paused ? "Play qualitative animations" : "Pause qualitative animations";
    control.textContent = paused ? "▷" : "Ⅱ";
    control.setAttribute("aria-label", label);
    control.title = label;
    syncPlayback();
  }

  showGroup(0);
  track.addEventListener("scroll", watchScroll, { passive: true });
  track.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    goToGroup(groupIndex + (event.key === "ArrowRight" ? 1 : -1));
  });
  window.observeCardPlayback(track, value => { visible = value; syncPlayback(); }, .35);
  control.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", syncPlayback);
  motionPreference.addEventListener("change", (event) => {
    setPaused(event.matches);
    for (const tile of tiles) render(tile);
  });
  setPaused(paused);
}
