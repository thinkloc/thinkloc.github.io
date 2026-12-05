const byId = (id) => document.getElementById(id);
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");

function preparePaperFrame(index) {
  byId("thinking").textContent = actionTrace[index].think;
  byId("paper-operation").textContent = "—";
  byId("paper-purpose").textContent = "";
  byId("action-token").hidden = true;
  byId("score-change").hidden = true;
  if (index !== 0) return;

  byId("stage").querySelector(".action-overlay").replaceChildren();
  const score = byId("score");
  score.textContent = "—";
  animateIoU(score.closest(".inspector"), null, null);
}

function showPaperAction(index) {
  const current = actionTrace[index];
  byId("paper-operation").textContent = "<" + (index === 0 ? "box" : current.name.toLowerCase()) + ">";
  byId("paper-purpose").textContent = current.purpose;
  const token = byId("action-token");
  token.textContent = current.token;
  token.hidden = false;
}

function executePaperFrame(index) {
  const stage = byId("stage");
  drawActionOverlay(stage, actionTrace[index], actionTrace[index - 1], index >= actionTrace.length - 2);
  return stage.querySelector(".motion-box");
}

function updatePaperIoU(index) {
  const current = actionTrace[index];
  const previous = actionTrace[index - 1];
  const score = byId("score");
  const change = byId("score-change");
  score.textContent = current.iou === null ? "No box" : current.iou.toFixed(3);
  const delta = previous?.iou != null && current.iou != null ? current.iou - previous.iou : 0;
  const newBox = current.name === "Add" && previous?.iou === null;
  change.hidden = !newBox && delta === 0;
  change.textContent = newBox ? "New box" : (delta > 0 ? "+" : "") + delta.toFixed(3);
  animateIoU(score.closest(".inspector"), current.iou, previous?.iou);
}

byId("copy").addEventListener("click", async () => {
  const button = byId("copy");
  try {
    await navigator.clipboard.writeText(byId("bib").textContent.trim());
    button.textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(byId("bib"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = document.execCommand("copy")
      ? "Copied"
      : "Citation selected";
  }
  setTimeout(() => (button.textContent = "Copy BibTeX"), 1800);
});
