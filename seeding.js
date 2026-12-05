(() => {
  const player=document.querySelector(".seed-player");
  if (!player) return;
  const camera=player.querySelector(".seed-camera");
  const title=player.querySelector(".coverage-caption strong");
  const copy=player.querySelector(".coverage-caption span");
  const button=player.querySelector(".seed-toggle");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const groups=[
    {name:"Error types",origin:"0% 0%",note:"Wrong object · Imprecise boundary · Missing instance"},
    {name:"Range of difficulty",origin:"100% 0%",note:"Already correct · Minor adjustment · Hard case"},
    {name:"Target granularity",origin:"0% 100%",note:"Multiple instances · Object part · Subtle target"},
    {name:"Localization tasks",origin:"100% 100%",note:"Propose · Edit · Verify"}
  ];
  const intro=.8, zoomIn=.72, hold=2.45, zoomOut=.72, overview=.48;
  const section=zoomIn+hold+zoomOut+overview;
  const duration=intro+groups.length*section-overview;
  function ease(t) {
    t=Math.max(0,Math.min(1,t));
    return t*t*(3-2*t);
  }
  let time=reduced.matches?duration:0, paused=reduced.matches, seen=false, request=0, last=null;
  let caption="";
  function render(){
    const index=Math.floor((time-intro)/section);
    const group=groups[index];
    const t=time-intro-index*section;
    const focus=group && time<duration ? ease(t/zoomIn)*(1-ease((t-zoomIn-hold)/zoomOut)) : 0;
    camera.style.transformOrigin=group?.origin || "50% 50%";
    camera.style.transform=focus ? `scale(${1+.86*focus})` : "none";
    const active=focus>.015 ? group : null;
    const label=active?.name || "Dataset coverage";
    if(caption!==label){
      caption=label;
      title.textContent=label;
      copy.textContent=active?.note || "Four groups · twelve examples";
    }
  }
  function controls(){
    const ended=time>=duration;
    const label=ended?"Replay dataset tour":paused?"Play dataset tour":"Pause dataset tour";
    button.setAttribute("aria-label",label);button.title=label;
    button.querySelector("path").setAttribute("d",ended?"M8 2a6 6 0 1 1-5.8 7.5l1.7-.4A4.3 4.3 0 1 0 8 3.7v2.5L3.5 3 8 0z":paused?"M4 2l10 6-10 6z":"M4 3h3v10H4zm5 0h3v10H9z");
  }
  function tick(now){
    if(last!==null)time=Math.min(duration,time+(now-last)/1000);
    last=now;render();
    if(time>=duration){request=0;last=null;controls();return;}
    request=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(request);last=null;render();controls();
    if(seen && !paused && !document.hidden && time<duration)request=requestAnimationFrame(tick);
  }
  button.addEventListener("click",()=>{
    if(time>=duration){time=0;paused=false;}else{paused=!paused;}
    sync();
  });
  reduced.addEventListener("change",()=>{
    paused=reduced.matches;
    if(paused)time=duration;
    sync();
  });
  document.addEventListener("visibilitychange",sync);
  window.observeCardPlayback(player,value=>{seen=value;sync();},.22);
  button.hidden=false;sync();
})();
