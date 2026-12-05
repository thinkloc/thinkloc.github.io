(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const cards = [...document.querySelectorAll(
    "#actions, .seed-player, #method-fig-5 .training-frame, #traces .case, .qualitative-track, .road-carousel, .citation"
  )];
  const headings = [...document.querySelectorAll(
    "#hands-title, #method .method-heading, #method figcaption, #results .method-heading, #traces .opening, .qualitative-heading, #driving .opening"
  )];
  const animations = new Map();
  function state(el, value) {
    if (el.dataset.arrival === value) return;
    el.dataset.arrival = value;
    el.dispatchEvent(new Event("cardarrival"));
  }
  function finish(el, value) {
    const animation = animations.get(el);
    if (animation) {
      animations.delete(el);
      animation.cancel();
    }
    state(el, value);
  }
  function enter(el) {
    if (el.dataset.arrival !== "waiting") return;
    if (reduce.matches || !el.animate || el.contains(document.activeElement)) {
      finish(el, "ready");
      return;
    }
    const offset = el.dataset.from === "above" ? -1 : 1;
    const animation = el.animate([
      {transform:`translateY(${offset * 15}px)`, opacity:.45, filter:"blur(2px)"},
      {transform:"translateY(0)", opacity:1, filter:"blur(0px)"}
    ], {duration:450, easing:"cubic-bezier(.2,.72,.2,1)", fill:"both"});
    animations.set(el,animation);
    state(el,"entering");
    animation.finished.then(() => {
      if (animations.get(el) === animation) finish(el,"ready");
    },()=>{});
  }
  // Each player keeps its own clock and pause control. Visibility alone never
  // starts the clock while its containing card is still arriving.
  window.observeCardPlayback = (element, onChange, fraction=.2) => {
    const card = element.closest('[data-entrance="card"]');
    let seen=false, previous;
    function notify() {
      const playing = seen && (!card || card.dataset.arrival === "ready");
      if (playing !== previous) { previous=playing; onChange(playing); }
    }
    card?.addEventListener("cardarrival",notify);
    if (!("IntersectionObserver" in window)) { seen=true; notify(); return; }
    const io = new IntersectionObserver(([entry])=>{
      const height=entry.boundingClientRect.height;
      seen=entry.isIntersecting && entry.intersectionRect.height >= fraction*Math.min(height,document.documentElement.clientHeight);
      notify();
    },{threshold:[0,.02,.06,.1,.15,.2,.25,.35,.5,.75,1]});
    io.observe(element);
  };
  if (!("IntersectionObserver" in window)) return;
  // Scale around the centre so the layout centre is stable while the card grows.
  // Document scrolling stays native. The clocks start once the illustration is legible.
  const nearby = new Set();
  const scales = new WeakMap();
  let frame = 0, last = 0;
  function update(now) {
    frame = 0;
    const blend = last ? 1 - Math.exp(-Math.min(65, now - last) / 60) : 1;
    const viewport = document.documentElement.clientHeight;
    const compact = document.documentElement.clientWidth <= 760;
    let easing = false;
    const updates = [];
    for (const el of nearby) {
      const rect = el.getBoundingClientRect();
      const top = (rect.top + rect.bottom - el.offsetHeight) / 2;
      const travel = viewport * .53 + Math.min(el.offsetHeight,viewport) * .29;
      const p = Math.max(0, Math.min(1, (viewport - top) / travel));
      const initial = compact ? .88 : .835;
      const fixed = reduce.matches || el.matches(":focus-within") || document.fullscreenElement;
      const ideal = fixed ? 1 : initial + (1-initial)*p*p*(3-2*p);
      const current = scales.get(el) ?? ideal;
      let next = current + blend * (ideal-current);
      if (Math.abs(ideal-next)<.0006 || fixed) next = ideal;
      else easing = true;
      updates.push([el, next, fixed || p >= .56]);
    }
    for (const [el, scale, ready] of updates) {
      if (scales.get(el) !== scale) {
        scales.set(el,scale);
        el.style.setProperty("--approach-scale",scale.toFixed(4));
      }
      state(el, ready ? "ready" : "waiting");
    }
    last = now;
    if (easing) frame = requestAnimationFrame(update);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  const mediaObserver = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const el = entry.target;
      if (entry.isIntersecting) nearby.add(el);
      else { nearby.delete(el); state(el,"waiting"); scales.delete(el); }
    }
    schedule();
  },{rootMargin:"240px 0px"});
  cards.forEach(el=>{
    el.dataset.entrance="card";
    state(el,"waiting");
    mediaObserver.observe(el);
  });
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  document.addEventListener("fullscreenchange",schedule);
  document.addEventListener("focusout",schedule);
  reduce.addEventListener("change",schedule);
  const elements=headings;
  const near = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{ if(entry.isIntersecting) enter(entry.target); });
  },{rootMargin:"0px 0px -8% 0px"});
  const far = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting && !reduce.matches && !entry.target.contains(document.activeElement)) {
        entry.target.dataset.from = entry.boundingClientRect.bottom<0 ? "above" : "below";
        finish(entry.target,"waiting");
      }
    }
  },{rootMargin:"155px 0px"});
  for (const el of elements) {
    el.dataset.entrance = "heading";
    state(el,reduce.matches?"ready":"waiting");
    near.observe(el); far.observe(el);
  }
  function interact(event) {
    const el=event.target.closest?.("[data-entrance]");
    if (el) finish(el,"ready");
  }
  document.addEventListener("focusin",interact);
  document.addEventListener("pointerdown",interact,{passive:true,capture:true});
  reduce.addEventListener("change",()=>elements.forEach(el=>finish(el,"ready")));
})();
