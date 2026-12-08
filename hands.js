{
  const player = byId("actions");
  const body = player.querySelector(".grounding-body");
  const stage = byId("stage");
  const inspector = body.querySelector(".inspector");
  const thinkCard = inspector.querySelector(".think-block");
  const leader = body.querySelector(".grounding-leader");
  const leaderGroup = leader.querySelector("g");
  const leaderLines = [...leader.querySelectorAll("path")];
  const tip = leader.querySelector(".flow-tip");
  const actionCard = inspector.querySelector(".token-block");
  const overlay = stage.querySelector(".grounding-overlay");
  const focus = overlay.querySelector(".grounding-focus");
  const focusRings = [...focus.querySelectorAll("circle:not(.grounding-focus-dot)")];
  const edgeFocus = overlay.querySelector(".grounding-edge-focus");
  const edgeLines = [...edgeFocus.querySelectorAll("path")];
  const drag = overlay.querySelector(".grounding-drag");
  const dragLines = [...drag.querySelectorAll("path")];
  const boundary = overlay.querySelector(".boundary-reasoning");
  const band = boundary.querySelector(".boundary-band");
  const guide = boundary.querySelector(".boundary-guide");
  const tags = [...boundary.querySelectorAll(".boundary-tag")];
  const scope = thinkCard.querySelector(".reasoning-scope");
  const hand = overlay.querySelector(".method-hand");
  const control = byId("motion");
  const markers = [...player.querySelectorAll(".grounding-steps li")];

  const outcomes = [
    ["Target selection", "The first box selects the distant bus."],
    ["Target selection", "That bus is still inside the frame. Discard the proposal."],
    ["Target found", "The box is on the left bus. Its roof still extends above the top edge."],
    ["Boundary placement", "Raising the top edge brings the roof inside."],
    ["Boundary placement", "A smaller move removes the last strip of background."],
    ["Final box", "Same bus. The dashed outline shows the first box on this target."],
  ];
  const timings = [3550, 3700, 3950, 4550, 4400, 4900];
  const duration = timings.reduce((sum, time) => sum + time, 0);
  const actionAt = 0.57;
  let elapsed = motionPreference.matches ? duration - 1 : 0;
  let paused = motionPreference.matches;
  let frame = 0;
  let last;
  let visible = false;
  let index = -1;
  let announced = false;
  let executed = false;
  let scored = false;
  let shape;
  let layout;

  function smooth(t, start, end) {
    const fraction = Math.min(1, Math.max(0, (t - start) / (end - start)));
    return fraction * fraction * (3 - 2 * fraction);
  }

  function measure() {
    const panel = body.getBoundingClientRect();
    const scale = panel.width / (body.offsetWidth || 1) || 1;
    const bounds = el => {
      const r = el.getBoundingClientRect();
      return {width:r.width/scale, height:r.height/scale, left:(r.left-panel.left)/scale,
        top:(r.top-panel.top)/scale, bottom:(r.bottom-panel.top)/scale};
    };
    const { width, height, left, top } = bounds(stage);
    const card = bounds(thinkCard);
    const stacked = card.top >= top + height - 1;
    const action = bounds(actionCard);
    const thinkIn = stacked ? [card.left + 24, card.top] : [card.left, card.top + card.height * 0.34];
    layout = {
      width, height, x: left, y: top, stacked, thinkIn,
      thinkOut: [card.left + 24, card.bottom],
      actionIn: [action.left + 24, action.top],
      actionOut: [action.left, action.top + action.height * 0.36],
    };
    overlay.setAttribute("viewBox", "0 0 " + width + " " + height);
    leader.setAttribute("viewBox", "0 0 " + panel.width/scale + " " + panel.height/scale);
  }

  function toImage([x, y]) {
    return [x * layout.width, y * layout.height];
  }

  function showFlow(leg, point, fraction) {
    const [localX, localY] = toImage(point);
    const imagePoint = [layout.x + localX, layout.y + localY];
    const reading = leg === "read";
    const [sx, sy] = reading ? imagePoint : leg === "decide" ? layout.thinkOut : layout.actionOut;
    const [ex, ey] = reading ? layout.thinkIn : leg === "decide" ? layout.actionIn : imagePoint;
    const start = "M" + sx + " " + sy;
    let path;
    if (leg === "decide") {
      path = start + "L" + ex + " " + ey;
    } else if (layout.stacked && !reading) {
      const gutter = layout.x - 4;
      path = start + "H" + gutter + "V" + (ey + 15) + "Q" + gutter + " " + ey + " " + (gutter + 15) + " " + ey + "H" + ex;
    } else {
      const midX = (sx + ex) / 2;
      const midY = (sy + ey) / 2;
      const controls = layout.stacked ? [sx, midY, ex, midY] : [midX, sy, midX, ey];
      path = start + "C" + controls.join(" ") + " " + ex + " " + ey;
    }
    const progress = smooth(fraction, 0.02, 0.81);
    for (const line of leaderLines) {
      line.setAttribute("d", path);
      line.style.strokeDashoffset = 1 - progress;
    }
    const line = leaderLines[1];
    const distance = line.getTotalLength() * progress;
    const end = line.getPointAtLength(distance);
    const back = line.getPointAtLength(Math.max(0, distance - 1));
    const angle = Math.atan2(end.y - back.y, end.x - back.x) * 180 / Math.PI;
    tip.setAttribute("transform", "translate(" + end.x + " " + end.y + ") rotate(" + angle + ")");
    leaderGroup.setAttribute("opacity", smooth(fraction, 0, 0.1) * (1 - smooth(fraction, 0.84, 1)));
    player.dataset.flow = leg;
  }

  function markFocus(point, radius, opacity) {
    const [x, y] = toImage(point);
    focus.setAttribute("transform", "translate(" + x + " " + y + ")");
    focus.setAttribute("opacity", opacity);
    for (const ring of focusRings) ring.setAttribute("r", radius);
  }

  function markEdge(box, edge, opacity) {
    const [left, top, right, bottom] = box;
    const ends = edge % 2 === 0 ? [[box[edge], top], [box[edge], bottom]]
      : [[left, box[edge]], [right, box[edge]]];
    const path = "M" + toImage(ends[0]).join(" ") + "L" + toImage(ends[1]).join(" ");
    edgeFocus.setAttribute("opacity", opacity);
    for (const line of edgeLines) line.setAttribute("d", path);
  }

  function markDrag(box, before, after, grip, opacity) {
    const path = after.map((edge, i) => {
      const delta = edge - before[i];
      if (Math.abs(delta) < 0.006) return "";
      const horizontal = i % 2 === 0;
      const [x, y] = toImage(edgePoint(box, i, i === grip ? 0.72 : 0.5));
      const dx = horizontal ? Math.sign(delta) : 0;
      const dy = horizontal ? 0 : Math.sign(delta);
      const sx = x + 8 * dx;
      const sy = y + 8 * dy;
      const ex = x + 23 * dx;
      const ey = y + 23 * dy;
      const bx = ex - 5 * dx;
      const by = ey - 5 * dy;
      return "M" + sx + " " + sy + "L" + ex + " " + ey +
        "M" + (bx + 3.5 * dy) + " " + (by - 3.5 * dx) + "L" + ex + " " + ey +
        "L" + (bx - 3.5 * dy) + " " + (by + 3.5 * dx);
    }).join("");
    for (const line of dragLines) line.setAttribute("d", path);
    drag.setAttribute("opacity", opacity);
  }

  function edgePoint(box, edge, offset = 0.5) {
    const [left, top, right, bottom] = box;
    const x = left + (right - left) * offset;
    const y = top + (bottom - top) * offset;
    return edge % 2 === 0 ? [box[edge], y] : [x, box[edge]];
  }

  function largestEdit(before, after) {
    return after.reduce((largest, edge, i) => (
      Math.abs(edge - before[i]) > Math.abs(after[largest] - before[largest]) ? i : largest
    ), 0);
  }

  function setBox([left, top, right, bottom], opacity = 1) {
    if (!shape) return;
    Object.assign(shape.style, {
      left: left * 100 + "%",
      top: top * 100 + "%",
      width: (right - left) * 100 + "%",
      height: (bottom - top) * 100 + "%",
      opacity: String(opacity),
    });
  }

  // Draw the geometric decision before moving the actual box. Both readouts use
  // normalized image coordinates, independent of the displayed photograph size.
  function drawBoundaryDecision(before, after, box, reveal) {
    const [left, oldTop] = toImage(before);
    const [oldRight, bottom] = toImage(before.slice(2));
    const [newRight] = toImage(after.slice(2));
    const [, newTop] = toImage(after);
    const [, top] = toImage(box);
    const [right] = toImage(box.slice(2));
    band.setAttribute("d", "M" + left + " " + newTop + "H" + oldRight + "V" + oldTop + "H" + left + "Z M" +
      newRight + " " + oldTop + "H" + oldRight + "V" + bottom + "H" + newRight + "Z");
    guide.setAttribute("d", "M" + left + " " + newTop + "H" + newRight + "V" + bottom);
    tags.forEach((tag, i) => {
      const x = Math.min(layout.width - 90, right + 8);
      const y = i === 0 ? top - 7 : top + (bottom - top) * 0.72;
      tag.setAttribute("transform", "translate(" + x + " " + Math.max(15, y) + ")");
      const label = (i === 0 ? "Top y  " : "Right x ") + box[i + 1].toFixed(3);
      const text = tag.querySelector("text");
      if (text.textContent !== label) text.textContent = label;
    });
    boundary.setAttribute("opacity", reveal);
  }

  function paintAction(verb, before, after, progress) {
    const movement = smooth(progress, 0.15, 0.71);
    const emphasis = smooth(progress, 0.14, 0.29) * (1 - smooth(progress, 0.78, 1));
    let contact;
    if (verb === "Move") {
      const box = before.map((edge, i) => edge + (after[i] - edge) * movement);
      const edge = largestEdit(before, after);
      setBox(box);
      drawBoundaryDecision(before, after, box, 1);
      contact = edgePoint(box, edge);
      markEdge(box, edge, emphasis);
      markDrag(box, before, after, edge, emphasis);
    } else if (verb === "Delete") {
      setBox(before, 1 - smooth(progress, 0.29, 0.71));
      contact = [before[2], before[1]];
    } else if (verb === "End") {
      setBox(after);
      hand.setAttribute("opacity", 0);
      const hold = 1 - smooth(progress, 0.55, 0.96);

      markFocus(edgePoint(after, 2), 5, 0.65 * hold);
      return;
    } else {
      const [left, top, right, bottom] = after;
      contact = [left + (right - left) * movement, top + (bottom - top) * movement];
      setBox([left, top, ...contact], smooth(progress, 0.15, 0.25));
    }

    const [x, y] = toImage(contact);
    const approach = 1 - smooth(progress, 0.01, 0.17);
    const leave = smooth(progress, 0.81, 1);
    const angle = verb === "Move" ? 18 : -12;
    const scale = Math.min(1.04, Math.max(0.72, layout.width / 650));
    hand.setAttribute("transform", "translate(" + (x + 22 * approach + 11 * leave) + " " + (y + 22 * approach + 14 * leave) + ") rotate(" + angle + ") scale(" + scale + ")");
    hand.setAttribute("opacity", smooth(progress, 0.01, 0.14) * (1 - leave));

    const pulse = smooth(progress, 0.15, 0.38);
    markFocus(contact, 4.7 + 5 * pulse * (1 - smooth(progress, 0.38, 0.59)), 0.95 * emphasis);
  }

  function paint(time) {
    let start = 0;
    const step = timings.findIndex((length) => {
      if (time < start + length) return true;
      start += length;
      return false;
    });
    const phase = (time - start) / timings[step];
    const current = actionTrace[step];
    const before = actionTrace[step - 1]?.box;
    const after = current.box;
    const active = phase >= actionAt;
    if (index !== step) {
      index = step;
      announced = false;
      executed = false;
      scored = false;
      player.dataset.decision = "inspect";
      preparePaperFrame(step);
      byId("trajectory-label").textContent = "Inspecting";
      byId("trajectory-outcome").textContent = current.name === "End" ? "Are the visible edges enclosed?" : "Read the current target and its boundaries.";
      const geometric = current.name === "Move" || current.name === "End";
      player.dataset.reasoning = geometric ? "coordinates" : "target";
      scope.textContent = geometric ? "· Where are its edges?" : "· Which bus?";
      boundary.setAttribute("opacity", 0);
      measure();
      edgeFocus.setAttribute("opacity", 0);
      drag.setAttribute("opacity", 0);
      markers.forEach((marker, i) => {
        if (i === step) marker.setAttribute("aria-current", "step");
        else marker.removeAttribute("aria-current");
      });
    }

    markers[step].style.setProperty("--step-progress", phase);
    player.dataset.phase = phase < 0.34 ? "think" : "act";
    if (!announced && phase >= 0.36) {
      announced = true;
      showPaperAction(step);
      player.dataset.decision = current.name === "End" ? "end" : "continue";
      measure();
    }

    if (!active) {
      const point = current.name === "Delete" ? [before[2], before[1]]
        : current.name === "Move" ? edgePoint(before, largestEdit(before, after))
        : current.name === "End" ? edgePoint(after, 2)
        : [after[0], after[1]];
      hand.setAttribute("opacity", 0);
      if (current.name === "Move") {
        drawBoundaryDecision(before, after, before, smooth(phase, 0.01, 0.18));
      }
      if (phase < 0.24) showFlow("read", point, phase / 0.24);
      else if (phase < 0.37) showFlow("decide", point, (phase - 0.24) / 0.13);
      else showFlow("write", point, (phase - 0.37) / (actionAt - 0.37));
      markFocus(point, 6, phase < 0.24 ? 0.85 : 0.3);
      return;
    }

    leaderGroup.setAttribute("opacity", 0);
    player.dataset.flow = "execute";
    if (!executed) {
      executed = true;
      shape = executePaperFrame(step);
      byId("trajectory-label").textContent = outcomes[step][0];
      byId("trajectory-outcome").textContent = outcomes[step][1];
      if (current.name === "End") {
        const coarse = actionTrace.find(item => item.name === "Add").box;
        const outline = document.createElement("i");
        outline.className = "first-target-outline";
        const [l,t,r,b] = coarse;
        Object.assign(outline.style,{left:l*100+"%",top:t*100+"%",width:(r-l)*100+"%",height:(b-t)*100+"%"});
        stage.querySelector(".action-overlay").prepend(outline);
      }
    }
    const progress = (phase - actionAt) / (1 - actionAt);
    paintAction(current.name, before, after, progress);
    if (!scored && progress >= 0.72) {
      scored = true;
      updatePaperIoU(step);
    }
  }

  function tick(time) {
    if (last !== undefined) elapsed = (elapsed + Math.min(100, time - last)) % duration;
    last = time;
    paint(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (paused || !visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = undefined;
    } else if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  }

  function setPaused(value) {
    paused = value;
    player.dataset.paused = String(value);
    const label = paused ? "Play" : "Pause";
    control.querySelector(".motion-symbol").textContent = paused ? "▷" : "Ⅱ";
    byId("motion-text").textContent = label;
    control.setAttribute("aria-label", label + " grounding demonstration");
    for (const animation of activeIoUAnimations.get(inspector) ?? []) {
      if (paused && animation.playState === "running") animation.pause();
      if (!paused && animation.playState === "paused") animation.play();
    }
    sync();
  }

  window.observeCardPlayback(body, value => { visible = value; sync(); });

  const resize = new ResizeObserver(() => {
    measure();
    paint(elapsed);
  });
  resize.observe(stage);
  resize.observe(thinkCard);
  resize.observe(actionCard);

  control.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", sync);
  motionPreference.addEventListener("change", ({ matches }) => setPaused(matches));
  measure();
  paint(elapsed);
  setPaused(paused);
}
