(() => {
  const film = document.querySelector("#concept-player");
  const sound = document.querySelector(".film-audio");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const Audio = window.AudioContext || window.webkitAudioContext;
  let visible = false, manualPause = false, explicitPlay = false, automaticPauses = 0;
  let soundOn = false, nativeSound = false, audio, samples, decoding, scoreBytes, source;
  let clockOrigin = 0, clockRate = 1, advancing = false;

  const section = document.querySelector("#film");
  const viewer = section.querySelector(".film-frame");
  const enlarge = viewer.querySelector(".film-enlarge");
  const background = [...document.querySelectorAll("main > :not(#film), .site-header, body > footer, .skip")];
  let expanded = false;
  let returnFocus;
  let inertSiblings = [];
  function setExpanded(open) {
    if (open === expanded) return;
    expanded = open;
    if (open) {
      returnFocus = document.activeElement;
      section.style.height = section.offsetHeight + "px";
      section.classList.add("viewing-film");
      viewer.classList.add("enlarged");
      if (viewer.showPopover) {
        viewer.popover = "manual";
        viewer.showPopover();
      }
      viewer.setAttribute("role","dialog");
      viewer.setAttribute("aria-modal","true");
      viewer.setAttribute("aria-label","ThinkLoc concept film");
      inertSiblings = background.filter(el => !el.inert);
      inertSiblings.forEach(el => { el.inert = true; });
      document.documentElement.classList.add("film-open");
    } else {
      if (viewer.matches("[popover]")) { viewer.hidePopover(); viewer.removeAttribute("popover"); }
      viewer.classList.remove("enlarged");
      viewer.removeAttribute("role");
      viewer.removeAttribute("aria-modal");
      viewer.removeAttribute("aria-label");
      section.classList.remove("viewing-film");
      section.style.height = "";
      document.documentElement.classList.remove("film-open");
      inertSiblings.forEach(el => { el.inert = false; });
      inertSiblings = [];
    }
    const label = open ? "Close enlarged film" : "Enlarge film";
    enlarge.setAttribute("aria-expanded",String(open));
    enlarge.setAttribute("aria-label",label);
    enlarge.title = label;
    (open || !returnFocus?.getClientRects().length || returnFocus === document.body ? enlarge : returnFocus).focus({preventScroll:true});
  }
  enlarge.addEventListener("click",()=>setExpanded(!expanded));
  const openFromLink = () => {
    section.scrollIntoView({block:"start",behavior:"instant"});
    setExpanded(true);
  };
  document.querySelector('.contents a[href="#film"]')?.addEventListener("click",event=>{
    if (event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
      requestAnimationFrame(openFromLink);
    }
  });
  if (new URLSearchParams(location.search).get("view") === "film") requestAnimationFrame(openFromLink);
  viewer.addEventListener("click",event=>{
    if (expanded && event.target === viewer) setExpanded(false);
  });
  document.addEventListener("keydown",event=>{
    if (!expanded || event.key !== "Escape" || document.fullscreenElement) return;
    event.preventDefault();
    setExpanded(false);
  });
  function refreshButton() {
    sound.setAttribute("aria-pressed", String(soundOn));
    sound.querySelector("span").textContent = soundOn ?
      (samples || nativeSound ? "Mute sound" : "Loading sound…") : "Enable sound";
  }
  function stopScore() {
    if (!source) return;
    const {node, gain} = source;
    source = undefined;
    const now = audio.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value,now);
    gain.gain.setTargetAtTime(0,now,.009);
    node.stop(now+.05);
  }
  function syncScore() {
    if (nativeSound) return;
    const playable = soundOn && samples && audio.state === "running" && advancing &&
      !film.paused && !film.seeking && !document.hidden && visible;
    if (!playable) { stopScore(); return; }
    const now = audio.currentTime, pos = film.currentTime, rate = film.playbackRate;
    if (source && rate === clockRate && Math.abs((now-clockOrigin)*rate-pos)<.18) return;
    stopScore();
    if (pos >= samples.duration) return;
    const node = audio.createBufferSource(), gain = audio.createGain();
    node.buffer = samples;
    node.playbackRate.value = rate;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(1,now+.045);
    node.connect(gain); gain.connect(audio.destination);
    node.onended = () => { node.disconnect(); gain.disconnect(); };
    source = {node,gain}; clockRate = rate; clockOrigin = now-pos/rate;
    node.start(now,pos);
  }
  function shouldPlay() {
    return visible && !document.hidden && !manualPause && (!reduce.matches || explicitPlay);
  }
  function syncPicture() {
    if (shouldPlay()) {
      if (film.paused) film.play().catch(() => {});
    } else if (!film.paused) {
      automaticPauses++;
      film.pause();
    }
    syncScore();
  }
  function useNativeMix() {
    const position = film.currentTime;
    const wasManuallyPaused=manualPause;
    nativeSound = true;
    film.src = film.dataset.movie;
    film.muted = !soundOn;
    film.addEventListener("loadedmetadata",()=>{
      manualPause=wasManuallyPaused;
      film.currentTime = position;
      syncPicture();
    },{once:true});
    if (shouldPlay()) film.play().catch(()=>{});
    refreshButton();
  }
  function fetchScore() {
    if (!scoreBytes) {
      scoreBytes = fetch(film.dataset.score).then(response=>{
        if (!response.ok) throw Error("Soundtrack unavailable");
        return response.arrayBuffer();
      }).catch(err=>{scoreBytes=undefined;throw err;});
    }
    return scoreBytes;
  }
  // Give the picture priority, then warm the compressed track for the first tap.
  film.addEventListener("canplay",()=>{
    if (Audio && location.protocol !== "file:" && !navigator.connection?.saveData) {
      fetchScore().catch(()=>{});
    }
  },{once:true});
  function loadScore() {
    if (!Audio || location.protocol === "file:") { useNativeMix(); return; }
    try {
      if (!audio) {
        audio = new Audio();
        audio.addEventListener("statechange",syncScore);
      }
      audio.resume().then(syncScore).catch(()=>{soundOn=false;refreshButton();});
      if (!decoding) {
        decoding = fetchScore().then(bytes=>audio.decodeAudioData(bytes)).then(buffer=>{
          samples=buffer; scoreBytes=undefined; refreshButton(); syncScore();
        }).catch(useNativeMix);
      }
    } catch { useNativeMix(); }
  }
  sound.addEventListener("click",()=>{
    soundOn=!soundOn;
    if (soundOn) {
      explicitPlay=true;
      if (nativeSound) film.muted=false;
      else loadScore();
      if (shouldPlay() && film.paused) film.play().catch(()=>{});
    } else if (nativeSound) film.muted=true;
    refreshButton(); syncScore();
  });
  film.addEventListener("volumechange",()=>{
    if (nativeSound) {soundOn=!film.muted && film.volume>0;refreshButton();}
  });
  film.addEventListener("playing",()=>{advancing=true;manualPause=false;syncScore();});
  film.addEventListener("play",()=>{manualPause=false;});
  for (const type of ["waiting","seeking","ended"]) {
    film.addEventListener(type,()=>{advancing=false;stopScore();});
  }
  film.addEventListener("seeked",()=>{advancing=!film.paused && film.readyState>=3;syncScore();});
  film.addEventListener("pause",()=>{
    advancing=false;stopScore();
    if (automaticPauses) automaticPauses--;
    else manualPause=true;
  });
  for (const type of ["ratechange","timeupdate"]) film.addEventListener(type,syncScore);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1];
      const next=entry.isIntersecting && entry.intersectionRatio>=(visible ? .035 : .22);
      if (next!==visible) {visible=next;syncPicture();}
    },{threshold:[0,.035,.22]}).observe(film);
  } else {visible=true;syncPicture();}
  document.addEventListener("visibilitychange",syncPicture);
  reduce.addEventListener("change",syncPicture);
  refreshButton();
})();
