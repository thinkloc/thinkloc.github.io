function drawActionOverlay(stage, current, previous, final = false) {
  const layer = stage.querySelector(".action-overlay");
  const verb =
    current.verb ||
    (current.name === "Proposal" ? "box" : current.name.toLowerCase());
  const before = previous?.box;
  const after = current.box;
  layer.replaceChildren();
  layer.dataset.verb = verb;

  function element(className) {
    const part = document.createElement("i");
    part.className = className;
    layer.append(part);
    return part;
  }

  function place(part, [left, top, right, bottom]) {
    Object.assign(part.style, {
      left: left * 100 + "%",
      top: top * 100 + "%",
      width: (right - left) * 100 + "%",
      height: (bottom - top) * 100 + "%",
    });
  }

  function mark(label, x, y) {
    const part = element("action-mark");
    part.textContent = label;
    part.style.left = Math.min(0.82, Math.max(0.18, x)) * 100 + "%";
    part.style.top = Math.min(0.88, Math.max(0.12, y)) * 100 + "%";
  }

  if (verb === "delete") {
    if (!before) return;
    place(element("motion-box outgoing"), before);
    mark("×  Delete", (before[0] + before[2]) / 2, (before[1] + before[3]) / 2);
    return;
  }

  if (!after) return;
  if (verb === "move" && before) place(element("previous-box"), before);
  const box = element("motion-box" + (final ? " final" : ""));
  place(box, after);

  if (verb === "move" && before) {
    place(element("motion-trail"), before);
    const [left, top, right, bottom] = before;
    const origin = [left, top, right - left, bottom - top];
    ["left", "top", "width", "height"].forEach((prop, i) =>
      box.style.setProperty("--from-" + prop, origin[i] * 100 + "%"),
    );
    const changed = [];
    after.forEach((edge, index) => {
      const delta = edge - before[index];
      if (Math.abs(delta) < 0.002) return;
      const horizontal = index % 2 === 0;
      const tilt = horizontal ? (delta > 0 ? 0 : 180) : delta > 0 ? 90 : -90;
      const arrow = element("motion-arrow");
      const midpoint = horizontal
        ? (after[1] + after[3]) / 2
        : (after[0] + after[2]) / 2;
      // Keep the annotation legible for tiny movements and edges at the frame boundary.
      const tip = Math.min(0.94, Math.max(0.06, edge));
      arrow.style.left = (horizontal ? tip : midpoint) * 100 + "%";
      arrow.style.top = (horizontal ? midpoint : tip) * 100 + "%";
      arrow.style.setProperty("--tilt", tilt + "deg");
      changed.push(["left", "top", "right", "bottom"][index]);
    });
    mark("Move", (after[0] + after[2]) / 2, after[3] + 0.1);
    layer.querySelector(".action-mark").title =
      "Moving edges: " + changed.join(", ");
  } else if (verb === "add") {
    mark("+  Add", (after[0] + after[2]) / 2, after[3] + 0.1);
  } else if (verb === "end") {
    mark("✓  Keep box", (after[0] + after[2]) / 2, after[3] + 0.1);
  }
}

const activeIoUAnimations = new WeakMap();

function animateIoU(panel, current, previous) {
  const meter = panel.querySelector(".iou-meter i");
  const score = panel.querySelector("#score, strong");
  const start = previous ?? 0;
  const end = current ?? 0;

  for (const animation of activeIoUAnimations.get(panel) ?? []) {
    animation.cancel();
  }
  meter.style.transform = "scaleX(" + end + ")";
  panel.dataset.iouChange =
    current == null || start === end ? "steady" : end < start ? "down" : "up";
  if (motionPreference.matches || !meter.animate || start === end) return;

  const fill = meter.animate(
    [
      { transform: "scaleX(" + start + ")" },
      { transform: "scaleX(" + end + ")" },
    ],
    {
      duration: 760,
      delay: 180,
      easing: "cubic-bezier(.25,.65,.25,1)",
      fill: "backwards",
    },
  );
  const highlight = score.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.13)", offset: 0.45 },
      { transform: "scale(1)" },
    ],
    { duration: 520, delay: 360, easing: "ease-out" },
  );
  activeIoUAnimations.set(panel, [fill, highlight]);
}
