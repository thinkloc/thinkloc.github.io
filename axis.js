{
  const panel = document.querySelector("#method-action");
  const playback = document.querySelector(".figure-motion");
  const node = selector => panel.querySelector(selector);
  const sheet = node(".loc-sheet");
  const echoes = [...panel.querySelectorAll(".lift-echoes rect")];
  const axis = node(".rise-axis");
  const wave = node(".origin-wave");
  const link = node(".coordinate-link");
  const subject = node(".sheet-subject");
  const edit = node(".key-edit");
  const box = node(".key-box");
  const edge = node(".key-edge");
  const prior = node(".key-prior");
  const phaseLabel = node(".dim-phase");
  const caption = node(".dim-thought");
  const token = node(".dim-token");
  const end = 14999;
  let elapsed = motionPreference.matches ? end : 0;
  let frame = 0;
  let visible = false;
  let lastTime;
  let selected = -1;

  function svg(parent, type, attrs) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
    parent.appendChild(element);
    return element;
  }
  function ease(t,a,b) {
    const f = Math.max(0,Math.min(1,(t-a)/(b-a)));
    return f*f*(3-2*f);
  }
  const field = node(".thought-current");
  const mesh = node(".semantic-grid");
  for (let x=45; x<770; x+=57) svg(mesh,"path",{d:"M"+x+" 0v150"});
  for (let y=24; y<150; y+=25) svg(mesh,"path",{d:"M0 "+y+"h773"});
  // Integral curves on the semantic plane share the hinge of the new plane.
  const streams = Array.from({length:11}, (_,i) => {
    const x=51+i*6, y=286-i*9.1;
    const d="M"+x+" "+y+"C"+(207+i*2)+" "+(322-i*17)+" 274 "+(183+i*3)+" 368 "+(231+i*3)+"S445 258 478 260";
    svg(field,"path",{d,fill:"none",stroke:"url(#thought-ink)","stroke-width":i===5?2.1:1.05,opacity:.54});
    const trace=svg(field,"path",{d,fill:"none",stroke:"url(#thought-ink)","stroke-width":2.4,"stroke-linecap":"round",pathLength:1});
    return trace;
  });
  const evidence = [...panel.querySelectorAll(".evidence-nodes > g")];
  const phases = [
    ["Semantic reasoning","Identify the key with the round head.",""],
    ["Grounding action","Place the first box around that candidate.","<box>"],
    ["Boundary reasoning","The teeth extend below the box. Lower its bottom edge.","<move>"],
    ["Boundary reasoning","The tip ends here. Bring the right edge inward.","<move>"]
  ];
  // At zero angle the coordinate sheet lies on the semantic mesh.
  // Its lower edge stays fixed as its depth rotates into height.
  function projection(f) {
    const angle=f*Math.PI/2;
    const dx=-.43*Math.cos(angle);
    const dy=.80*Math.cos(angle)*.66 + .94*Math.sin(angle);
    return {dx,dy,transform:"matrix(1 -.039 "+dx+" "+dy+" "+(478-192*dx)+" "+(260-192*dy)+")"};
  }
  function rect(element,right,bottom) {
    element.setAttribute("x",52); element.setAttribute("y",90);
    element.setAttribute("width",Math.max(0,right-52)); element.setAttribute("height",Math.max(0,bottom-90));
  }
  function draw() {
    const t=elapsed;
    const step=t<3100?0:t<7000?1:t<10800?2:3;
    if(step!==selected) {
      selected=step;
      evidence.forEach((item,i) => item.classList.toggle("engaged", i === Math.max(0,step-1)));
      [phaseLabel.textContent,caption.textContent,token.textContent]=phases[step];
    }
    const start=[0,3100,7000,10800][step];
    const local=t-start;
    const lift=ease(t,2800,5450);
    const proj=projection(lift);
    sheet.setAttribute("transform",proj.transform);
    sheet.setAttribute("opacity",.13+.87*ease(t,2450,4490));
    subject.setAttribute("opacity",ease(t,3500,5350));
    const crest=ease(t,2500,3500)*(1-ease(t,5100,6350));
    echoes.forEach((r,i)=>{
      r.setAttribute("transform",projection(ease(t-(i+1)*290,2800,5450)).transform);
      r.setAttribute("opacity",crest*(.37-i*.12));
    });
    const extent=192*ease(t,2750,4860)+13*lift;
    const tipX=478-extent*proj.dx, tipY=260-extent*proj.dy;
    axis.setAttribute("d","M478 260L"+tipX+" "+tipY+"m-4 7 4-7 4 7");
    axis.setAttribute("opacity",ease(t,2720,3300));
    const flow=step<=1? t : local;
    streams.forEach((p,i)=>{
      const progress=ease(flow,180+i*65,step<=1?3350+i*30:1430+i*22);
      const length=.16+.08*Math.sin(i*.32);
      p.setAttribute("stroke-dasharray",length+" 2");
      p.setAttribute("stroke-dashoffset",length-(1+length)*progress);
      p.setAttribute("opacity",.86*(1-ease(progress,.9,1)));
    });
    const pulse=step<=1?ease(t,2240,4250):ease(local,850,2090);
    wave.setAttribute("rx",6+76*pulse); wave.setAttribute("ry",3+17*pulse);
    wave.setAttribute("opacity",Math.sin(Math.PI*pulse)*.9);
    const adding=ease(t,5160,6550);
    const lowering=ease(t,8670,10170);
    const trimming=ease(t,12470,14000);
    const right=52+250*adding-25*trimming, bottom=90+49*adding+13*lowering;
    rect(box,right,bottom);rect(prior,302,step===3?152:139);
    edit.setAttribute("opacity",ease(t,5100,5500));
    prior.setAttribute("opacity",step>=2?.6*(1-ease(local,2960,3670)):0);
    const bottomEdge=step===2;
    edge.setAttribute("d",bottomEdge?"M52 "+bottom+"H"+right:"M"+right+" 90V"+bottom);
    edge.setAttribute("opacity",step>=2?ease(local,850,1450)*(1-ease(local,2980,3650)):0);
    const endX=step===3?right:step===2?195:52, endY=step===3?118:step===2?bottom:90;
    link.setAttribute("d","M0 192Q28 178 "+endX+" "+endY);
    const transmit=step===1?ease(t,4360,5260):ease(local,810,1730);
    link.style.strokeDasharray="1";link.style.strokeDashoffset=1-transmit;
    link.setAttribute("opacity",step? .8*(1-ease(local,step===1?2270:1740,step===1?2900:2180)):0);
  }
  function tick(time) {
    if (lastTime !== undefined) elapsed = Math.min(end, elapsed + time - lastTime);
    lastTime = time;
    draw();
    frame = elapsed < end ? requestAnimationFrame(tick) : 0;
  }

  function sync() {
    const playing = visible && !panel.inert && !document.hidden && playback.getAttribute("aria-label") !== "Play method";
    if (!playing) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = undefined;
      if (panel.inert) elapsed = motionPreference.matches ? end : 0;
      draw();
    } else if (!frame && elapsed < end) {
      frame = requestAnimationFrame(tick);
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(panel.querySelector(".dimension-scene"));
  const observer = new MutationObserver(sync);
  observer.observe(panel, {attributes:true, attributeFilter:["inert"]});
  observer.observe(playback, {attributes:true, attributeFilter:["aria-label"]});
  document.addEventListener("visibilitychange", sync);
  motionPreference.addEventListener("change", ({matches}) => {
    elapsed = matches ? end : 0;
    draw();
    sync();
  });
  draw();
}
