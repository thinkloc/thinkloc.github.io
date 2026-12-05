(() => {
  const header = document.querySelector('.site-header');
  const nav = header.querySelector('.contents');
  const toggle = header.querySelector('.contents-toggle');
  const label = toggle.querySelector('span');
  const compact = matchMedia('(max-width: 1060px)');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const menu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('contents-open',open);
  };
  toggle.addEventListener('click',()=>menu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e=>{ if(e.target.closest('a')) menu(false); });
  document.addEventListener('pointerdown',e=>{ if(!header.contains(e.target)) menu(false); });
  header.addEventListener('focusout',e=>{ if(!header.contains(e.relatedTarget)) menu(false); });
  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape' && header.classList.contains('contents-open')) {
      menu(false); toggle.focus();
    }
  });
  compact.addEventListener('change',()=>menu(false));
  let frame=0, active=-2;
  function update() {
    frame=0;
    const readingLine = header.offsetHeight + Math.min(130,innerHeight*.15);
    let next = sections.findLastIndex(section=>section.getBoundingClientRect().top <= readingLine);
    if (innerHeight+scrollY >= document.documentElement.scrollHeight-4) next=links.length-1;
    if (next === active) return;
    active=next;
    links.forEach((link,i)=>{
      if(i===active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    label.textContent=active<0?'Contents':links[active].textContent;
  }
  const schedule = ()=>{ if(!frame) frame=requestAnimationFrame(update); };
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  document.fonts?.ready.then(schedule);
  update();
})();
