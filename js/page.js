
// js/page.js
// 탐색, 메뉴, 스크롤과 연락처
(() => {
  const main = document.getElementById('resume-main');
  const visible = node => node.getClientRects().length > 0;

  function trackHeader() {
    const header = main.querySelector('header');
    const update = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      if (height) document.documentElement.style.setProperty('--resume-header-height', height + 'px');
    };
    update();
    if (window.ResizeObserver) new ResizeObserver(update).observe(header);
    window.addEventListener('resize', update);
    document.fonts?.ready.then(update);
  }

  function setupMenus() {
    const menus = [];
    const close = target => menus.forEach(({header, setOpen}) => {
      if (!target || !header.contains(target)) setOpen(false);
    });
    document.querySelectorAll('header').forEach((header, i) => {
      const nav = header.querySelector('nav');
      if (!nav) return;
      nav.id ||= 'mobile-nav-' + i;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mobile-menu-toggle';
      button.setAttribute('aria-controls', nav.id);
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
      header.insertBefore(button, nav);

      function setOpen(open) {
        nav.classList.toggle('mobile-open', open);
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      }
      setOpen(false);
      button.addEventListener('click', () => setOpen(!nav.classList.contains('mobile-open')));
      nav.addEventListener('click', event => {
        if (event.target.closest('a')) setOpen(false);
      });
      menus.push({header, setOpen});
    });
    document.addEventListener('click', event => close(event.target));
    window.addEventListener('hashchange', () => close());
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
    });
  }

  function setupContact() {
    const button = document.getElementById('copy-contact-email');
    const email = button.closest('.contact-line').querySelector('.contact-value');
    const status = document.getElementById('contact-copy-status');
    let timer;

    async function copy(text) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch { /* 로컬 파일 등에서는 아래 대체 방식을 사용한다. */ }
      const field = document.createElement('textarea');
      field.value = text;
      field.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.append(field);
      field.select();
      try { return document.execCommand('copy'); }
      catch { return false; }
      finally { field.remove(); button.focus(); }
    }

    button.addEventListener('click', async () => {
      const ok = await copy(email.textContent.trim());
      status.textContent = ok ? '복사 완료' : '복사 실패 — 주소를 직접 복사해 주세요.';
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = ''; }, 2200);
    });
  }

  function trackPage() {
    const pages = [main, ...document.querySelectorAll('.detail-page')].map(page => ({
      page,
      sections: page.querySelectorAll(page === main ? 'main section' : '.project'),
      links: page.querySelectorAll(page === main ? 'nav a' : '.project-index a')
    }));
    function update() {
      const current = pages.find(({page}) => visible(page));
      if (!current) return;
      let id = current.sections[0]?.id;
      current.sections.forEach(section => {
        if (section.getBoundingClientRect().top <= 150) id = section.id;
      });
      if (current.activeId === id) return;
      current.activeId = id;
      current.links.forEach(link => link.classList.toggle('active', link.hash === '#' + id));
    }
    let pending = false;
    function scheduleUpdate() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        update();
      });
    }
    window.addEventListener('scroll', scheduleUpdate, {passive: true});
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('hashchange', () => requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'});
      update();
    }));
    update();
  }

  trackHeader();
  setupMenus();
  setupContact();
  trackPage();
})();


/* Intro sequence, subtle left-edge particle parallax and original ABOUT reveal. */
(() => {
  const hero = document.getElementById('home');
  const motionOff = matchMedia('(prefers-reduced-motion: reduce)');
  if (!hero || motionOff.matches) {
    document.documentElement.classList.remove('intro-pending');
    return;
  }
  let timer;
  let started=false;
  const start = () => {
    if(started) return;
    started=true;
    hero.classList.add('hero-running');
    document.documentElement.classList.remove('intro-pending');
    setTimeout(() => {
      hero.classList.remove('hero-running');
      timer = setInterval(() => {
        if (document.hidden || !hero.getClientRects().length || hero.getBoundingClientRect().bottom < 0 || motionOff.matches) return;
        hero.classList.add('hero-glitching');
        setTimeout(() => hero.classList.remove('hero-glitching'), 440);
      }, 5000);
    }, 3500);
  };
  /* v09 — clock-only intro: 08:57 -> 09:00, hold, 18x3 fragment glitch, reveal existing title. */
  const clock=hero.querySelector('.hero-clock');
  const longHand=clock?.querySelector('.clock-long');
  const shortHand=clock?.querySelector('.clock-short');
  const face=clock?.querySelector('.clock-face');
  const shortImage=shortHand?.querySelector('img');
  const longImage=longHand?.querySelector('img');
  let clockFrame=0, clockCanvas=null, clockSource=null, lastGlitch=-1;
  const setClockTime=(step)=>{
    if(!clock)return;
    clock.style.setProperty('--intro-long-angle',(-18+Math.min(3,step)*6)+'deg');
    clock.style.setProperty('--intro-short-angle',(step<3?149.2:150.7)+'deg');
  };
  function clearClockOverlay(){
    if(clockCanvas){clockCanvas.remove();clockCanvas=null}
    clock?.classList.remove('clock-glitch-active');
  }
  function finishClockIntro(){
    cancelAnimationFrame(clockFrame);clockFrame=0;
    setClockTime(3);clearClockOverlay();
    start();
  }
  function buildClockSource(){
    if(!clock||![face,shortImage,longImage].every(img=>img?.complete&&img.naturalWidth>0))return false;
    try{
      const scale=2,w=341*scale,h=347*scale;
      clockSource=document.createElement('canvas');clockSource.width=w;clockSource.height=h;
      const ctx=clockSource.getContext('2d');if(!ctx)return false;
      ctx.drawImage(face,0,0,w,h);
      const hand=(img,x,y,iw,ih,angle)=>{
        ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle*Math.PI/180);ctx.translate(-w/2,-h/2);
        ctx.drawImage(img,x*scale,y*scale,iw*scale,ih*scale);ctx.restore();
      };
      hand(shortImage,152,155,116,74,150.7);
      hand(longImage,151,15,38,177,0);
      clockCanvas=document.createElement('canvas');
      clockCanvas.className='clock-glitch-canvas';clockCanvas.setAttribute('aria-hidden','true');
      clockCanvas.width=Math.round(w*1.2);clockCanvas.height=h;
      if(!clockCanvas.getContext('2d')){clockCanvas=null;return false}
      clock.appendChild(clockCanvas);
      return true;
    }catch(e){clearClockOverlay();return false}
  }
  function drawGlitch(frame){
    if(!clockCanvas||!clockSource)return;
    const c=clockCanvas.getContext('2d'),W=clockSource.width,H=clockSource.height,pad=(clockCanvas.width-W)/2;
    let seed=(0x8ed91f05+frame*4267)>>>0;
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const cols=3,rows=18,ys=Array.from({length:rows+1},(_,i)=>i===0?0:i===rows?H:Math.round(H*i/rows+(rng()-.5)*12));
    const xs=[0,Math.round(W/3),Math.round(2*W/3),W],cells=[];
    for(let r=0;r<rows;r++)for(let col=0;col<cols;col++)cells.push({r,col,id:r*cols+col});
    const candidates=cells.filter(({r,col})=>{
      const x=(xs[col]+xs[col+1])/2-W/2,y=(ys[r]+ys[r+1])/2-H/2;
      return (x/(W*.57))**2+(y/(H*.57))**2<1.1;
    });
    for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
    const moving=new Set(candidates.slice(0,Math.round(cells.length/5)).map(cell=>cell.id)); // 11 out of 54
    const strength=[.8,1,.65,.88,.45,.2][frame], hues=[-9,8,0];
    c.clearRect(0,0,clockCanvas.width,clockCanvas.height);
    clock.style.setProperty('--clock-glow-strength',(.28+strength*.45).toFixed(2));
    const draw=({r,col},offset,filter)=>{
      const x=xs[col],y=ys[r],w=xs[col+1]-x,h=ys[r+1]-y;
      c.filter=filter;
      c.drawImage(clockSource,x,y,w,h,pad+x+offset,y,w,h);
    };
    // Fixed pieces remain at the original coordinates; only the selected cells move.
    cells.filter(cell=>!moving.has(cell.id)).forEach(cell=>draw(cell,0,'brightness('+(1+1.8*strength).toFixed(2)+') saturate(.90)'));
    cells.filter(cell=>moving.has(cell.id)).forEach(cell=>{
      const dx=Math.round((rng()<.5?-1:1)*(frame===5?.55:1)*(9+rng()*24)*W/532);
      const hue=hues[Math.floor(rng()*hues.length)];
      draw(cell,dx,'brightness(2.45) saturate(.82) hue-rotate('+hue+'deg)');
    });
    c.filter='none';
  }
  function playClockIntro(){
    if(started)return;
    if(!clock||motionOff.matches||!hero.getClientRects().length){finishClockIntro();return}
    setClockTime(0);
    let elapsed=0,last=null,step=-1,overlayReady=false;
    const tick=now=>{
      if(started)return;
      if(motionOff.matches||!hero.getClientRects().length){finishClockIntro();return}
      if(last!==null)elapsed+=Math.min(100,Math.max(0,now-last));
      last=now;
      const next=Math.min(3,Math.floor(elapsed/500));
      if(next!==step){step=next;setClockTime(step)}
      if(elapsed>=1900&&elapsed<2500){
        // At 09:00: 400 ms stillness, then a single 600 ms fragment-only glitch.
        const frame=Math.min(5,Math.floor((elapsed-1900)/100));
        if(!overlayReady){overlayReady=buildClockSource();if(overlayReady)clock.classList.add('clock-glitch-active')}
        if(overlayReady&&frame!==lastGlitch){lastGlitch=frame;drawGlitch(frame)}
      }
      if(elapsed>=2500){finishClockIntro();return}
      clockFrame=requestAnimationFrame(tick);
    };
    clockFrame=requestAnimationFrame(tick);
  }
  if(document.documentElement.classList.contains('intro-pending')){
    const images=[face,shortImage,longImage].filter(Boolean);
    const assets=Promise.allSettled(images.map(img=>img.decode?img.decode():Promise.resolve()));
    const ready=Promise.allSettled([document.fonts?.ready||Promise.resolve(),assets]);
    Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1800))]).then(()=>{
      const play=()=>requestAnimationFrame(()=>requestAnimationFrame(playClockIntro));
      if(document.hidden){
        document.addEventListener('visibilitychange',function onVisible(){
          if(!document.hidden){document.removeEventListener('visibilitychange',onVisible);play()}
        });
      }else play();
    });
  }else start();
  const glass = hero.querySelector('.hero-glass');
  if (glass && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('pointermove', event => {
      const box = hero.getBoundingClientRect();
      glass.style.setProperty('--glass-x', ((event.clientX-box.left)/box.width-.5)*26+'px');
      glass.style.setProperty('--glass-y', ((event.clientY-box.top)/box.height-.5)*22+'px');
    });
    hero.addEventListener('pointerleave', () => {
      glass.style.setProperty('--glass-x','0px'); glass.style.setProperty('--glass-y','0px');
    });
  }
  if (window.IntersectionObserver) {
    const entries = [...document.querySelectorAll('#about .story-inner,#page-emoticon .emoticon-opening-inner')];
    const observer = new IntersectionObserver(changes => {
      changes.forEach(({target,isIntersecting,boundingClientRect}) => {
        if (!target.getClientRects().length) target.classList.remove('is-visible');
        else if (isIntersecting) target.classList.add('is-visible');
        else if (boundingClientRect.top >= innerHeight-24) target.classList.remove('is-visible');
      });
    }, {rootMargin:'0px 0px -24px 0px'});
    document.documentElement.classList.add('reveal-ready');
    entries.forEach(entry => {entry.classList.add('scroll-reveal');observer.observe(entry);});
  }
  motionOff.addEventListener?.('change', event => {if(event.matches){clearInterval(timer);hero.classList.remove('hero-running','hero-glitching');}});
})();

/* v08 — document-positioned pattern. Each section (and each long-section screen) has a distinct, stable design. */
(() => {
 const template=document.getElementById('site-pattern-template');
 const layer=document.getElementById('site-pattern-layer');
 if(!template||!layer)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pages=[document.getElementById('resume-main'),...document.querySelectorAll('.detail-page')].filter(Boolean);
 const svgNS='http://www.w3.org/2000/svg';
 const tiles=new Map();
 let serial=0,layoutFrame=0,animationFrame=0,lastFrame=-Infinity,layerOffset=0;
 const epoch=performance.now();
 const period=8;
 function seeded(key){
   let n=2166136261;
   for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);
   return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296};
 }
 function shuffle(xs,rng){
   for(let i=xs.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]} return xs;
 }
 function makePath(cx,cy,rng){
   const horizontal=rng()>.28, sx=rng()<.5?-1:1, sy=rng()<.5?-1:1;
   const small=rng()<.2;
   let x=cx+(rng()-.5)*72, y=cy+(rng()-.5)*62;
   const points=[[x,y]];
   const add=(dx,dy)=>{x+=dx;y+=dy;points.push([x,y])};
   const n=small?20+rng()*28:38+rng()*88;
   add(horizontal?sx*n:0,horizontal?0:sy*n);
   if(!small||rng()<.2){
     const diag=24+rng()*43;add(sx*diag,sy*diag);
     const tail=30+rng()*84;add(horizontal?sx*tail:0,horizontal?0:sy*tail);
     if(rng()<.24){const turn=23+rng()*38;add(0,sy*turn)}
   }
   return {d:'M'+points.map(([a,b])=>Math.round(a)+' '+Math.round(b)).join(' L'),small};
 }
 function renameIds(svg,prefix){
   const ids=new Map();
   svg.querySelectorAll('[id]').forEach(el=>{const old=el.id, fresh=prefix+old;ids.set(old,fresh);el.id=fresh});
   svg.querySelectorAll('*').forEach(el=>{
     for(const attr of [...el.attributes]){
       if(attr.name==='data-gradient'&&ids.has(attr.value))el.setAttribute(attr.name,ids.get(attr.value));
       else if(attr.value.includes('url(#'))el.setAttribute(attr.name,attr.value.replace(/url\(#([^)]+)\)/g,(m,id)=>ids.has(id)?'url(#'+ids.get(id)+')':m));
     }
   });
 }
 function createTile(key,exact){
   const svg=template.content.querySelector('svg').cloneNode(true);
   svg.removeAttribute('id');svg.classList.add('site-pattern-tile');
   svg.setAttribute('data-pattern-key',key);
   const rng=seeded(key);
   const base=svg.querySelector('g[stroke-width="2.8"][opacity=".03"]');
   if(!exact){
     const cells=shuffle(Array.from({length:40},(_,i)=>i),rng).slice(0,32).sort((a,b)=>a-b);
     const glintCandidates=[];
     const blurCells=new Set(shuffle([...cells],rng).slice(0,11));
     base.replaceChildren();
     for(const cell of cells){
       const c=cell%8,r=Math.floor(cell/8),cx=(c+.43)*157.5,cy=(r+.44)*170;
       const {d,small}=makePath(cx,cy,rng),path=document.createElementNS(svgNS,'path');
       path.setAttribute('d',d);
       if(blurCells.has(cell))path.setAttribute('filter','url(#patternBlur)');
       else if(!small)glintCandidates.push(d);
       base.appendChild(path);
     }
     // Large, softly disappearing patches use the same blur/mask strength, at new positions.
     const zones=svg.querySelectorAll('#patternFadeZones ellipse');
     zones.forEach((ellipse,i)=>{
       const quadrant=[[.12,.22],[.68,.18],[.84,.58],[.37,.73],[.16,.88]][i];
       ellipse.setAttribute('cx',Math.round((quadrant[0]+(rng()-.5)*.2)*1260));
       ellipse.setAttribute('cy',Math.round((quadrant[1]+(rng()-.5)*.19)*850));
       ellipse.setAttribute('rx',Math.round(130+rng()*62));
       ellipse.setAttribute('ry',Math.round(110+rng()*56));
     });
     const picks=shuffle(glintCandidates,rng);
     const groups=[...svg.querySelectorAll('.pattern-travel')];
     groups.forEach((group,i)=>{
       const d=picks[i]||picks[i%picks.length];
       if(!d){group.remove();return}
       group.querySelectorAll('path').forEach(path=>path.setAttribute('d',d));
       group.dataset.delay=((i*8/groups.length+rng()*.62)%8).toFixed(2);
       group.dataset.duration=(1.85+rng()*.9).toFixed(2);
     });
   }
   renameIds(svg,'pattern-'+(++serial)+'-');
   layer.appendChild(svg);
   const tracks=[...svg.querySelectorAll('.pattern-travel')].map(group=>{
     const path=group.querySelector('.pattern-travel-core');
     return {group,path,gradient:svg.querySelector('[id="'+group.dataset.gradient+'"]'),
       geometry:pathGeometry(path),delay:Number(group.dataset.delay),duration:Number(group.dataset.duration),brightness:Number(group.dataset.brightness)};
   });
   return {svg,tracks,visible:false};
 }
 function pathGeometry(path){
   const tokens=path.getAttribute('d').match(/[MLHV]|-?\d+(?:\.\d+)?/g)||[];
   let x=0,y=0,i=0,length=0;const segments=[];
   while(i<tokens.length){
     const cmd=tokens[i++],oldX=x,oldY=y;
     if(cmd==='M'||cmd==='L'){x=Number(tokens[i++]);y=Number(tokens[i++]);}
     else if(cmd==='H')x=Number(tokens[i++]);
     else if(cmd==='V')y=Number(tokens[i++]);
     else break;
     if(cmd!=='M'){
       const distance=Math.hypot(x-oldX,y-oldY);
       if(distance){segments.push({x:oldX,y:oldY,dx:x-oldX,dy:y-oldY,from:length,to:length+distance,distance});length+=distance}
     }
   }
   return {segments,length};
 }
 function position(track,u){
   const {segments,length}=track.geometry,at=u*length;
   if(!segments.length)return{x:0,y:0};
   const seg=segments.find(part=>at<=part.to)||segments[segments.length-1];
   const ratio=(at-seg.from)/seg.distance;
   return{x:seg.x+seg.dx*ratio,y:seg.y+seg.dy*ratio};
 }
 function layout(){
   layoutFrame=0;
   const page=pages.find(p=>p.getClientRects().length);
   if(!page)return;
   const main=page.querySelector('main');
   if(!main)return;
   const sections=[...main.children].filter(el=>el.matches('section,.category-nav')&&el.getClientRects().length);
   const bodyTop=document.body.getBoundingClientRect().top;
   layerOffset=bodyTop+window.scrollY;
   const end=Math.max(1,Math.round(page.getBoundingClientRect().bottom-bodyTop));
   const wanted=new Set();
   const target=Math.max(650,window.innerHeight);
   sections.forEach((section,i)=>{
     const start=i===0?0:Math.max(0,Math.round(section.getBoundingClientRect().top-bodyTop));
     const finish=i===sections.length-1?end:Math.round(sections[i+1].getBoundingClientRect().top-bodyTop);
     if(finish<=start)return;
     const exact=page.id==='resume-main'&&section.id==='home';
     const count=exact?1:Math.max(1,Math.ceil((finish-start)/(target*1.3)));
     for(let k=0;k<count;k++){
       const key=page.id+'/'+(section.id||'section-'+i)+'/'+k;
       wanted.add(key);
       let tile=tiles.get(key);
       if(!tile){tile=createTile(key,exact);tiles.set(key,tile)}
       const y=Math.round(start+(finish-start)*k/count);
       const bottom=Math.round(start+(finish-start)*(k+1)/count);
       tile.top=y;tile.bottom=bottom;
       if(tile.svg.style.top!==y+'px')tile.svg.style.top=y+'px';
       if(tile.svg.style.height!==(bottom-y)+'px')tile.svg.style.height=(bottom-y)+'px';
     }
   });
   for(const [key,tile] of tiles){if(!wanted.has(key)){tile.svg.remove();tiles.delete(key)}}
 }
 function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout)}
 function animate(now){
   animationFrame=requestAnimationFrame(animate);
   if(now-lastFrame<1000/30)return;
   lastFrame=now;
   const t=((now-epoch)/1000)%period;
   const top=window.scrollY-layerOffset,bottom=top+innerHeight;
   for(const tile of tiles.values()){
     const visible=tile.bottom>top&&tile.top<bottom;
     if(!visible){if(tile.visible)tile.tracks.forEach(track=>track.group.setAttribute('opacity','0'));tile.visible=false;continue}
     tile.visible=true;
     for(const track of tile.tracks){
       const v=((t-track.delay+period)%period)/track.duration;
       if(v>1){if(track.group.getAttribute('opacity')!=='0')track.group.setAttribute('opacity','0');continue}
       const p=position(track,v*1.26-.13),amplitude=track.brightness*Math.min(1,v*7,(1-v)*7);
       track.gradient.setAttribute('cx',p.x.toFixed(2));track.gradient.setAttribute('cy',p.y.toFixed(2));
       track.group.setAttribute('opacity',amplitude.toFixed(4));
     }
   }
 }
 function sync(){
   cancelAnimationFrame(animationFrame);animationFrame=0;
   if(!reduced.matches&&!document.hidden)animationFrame=requestAnimationFrame(animate);
   else for(const tile of tiles.values())tile.tracks.forEach(track=>track.group.setAttribute('opacity','0'));
 }
 const observer=window.ResizeObserver?new ResizeObserver(scheduleLayout):null;
 for(const page of pages){observer?.observe(page);page.querySelectorAll('main > section,main > .category-nav').forEach(section=>observer?.observe(section))}
 window.addEventListener('resize',scheduleLayout);
 window.addEventListener('hashchange',scheduleLayout);
 window.addEventListener('load',scheduleLayout);
 document.fonts?.ready.then(scheduleLayout);
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener?.('change',sync);
 layout();sync();
})();

/* Clock face follows the visual center of the Korean emphasis word, even at different widths. */
(() => {
 const hero=document.getElementById('home'), word=hero?.querySelector('.hero-empathy');
 if(!hero||!word)return;
 function align(){
   if(!hero.getClientRects().length||!word.offsetHeight)return;
   let y=word.offsetHeight/2;
   for(let el=word;el&&el!==hero;el=el.offsetParent)y+=el.offsetTop;
   hero.style.setProperty('--clock-empathy-center',y+'px');
 }
 const observer=window.ResizeObserver?new ResizeObserver(align):null;
 [hero,hero.querySelector('.hero-content'),word].filter(Boolean).forEach(el=>observer?.observe(el));
 window.addEventListener('resize',align);
 window.addEventListener('hashchange',()=>requestAnimationFrame(align));
 document.fonts?.ready.then(align);
 align();
})();

/* v27 — instant chapter boundary transitions, preserving free scrolling within chapters. */
(() => {
  const main=document.getElementById('resume-main');
  const ids=['home','about','skill','experience','portfolio','contact'];
  const sections=ids.map(id=>document.getElementById(id));
  const allowed=new Set(ids.slice(1).map(id=>'#'+id));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!main||sections.some(s=>!s))return;
  let overlay=null,overlayTimer=0,arrival=null,arrivalTimer=0;
  let lockUntil=0,lastIndex=-1,touchUntil=0,touchY=null,scrollQueued=false;
  function clear(){
    clearTimeout(overlayTimer);overlay?.remove();overlay=null;
    clearTimeout(arrivalTimer);arrival?.classList.remove('nav-arrival');arrival=null;
  }
  function glitch(){
    const node=document.createElement('div');
    node.className='nav-glitch-overlay';node.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++)node.appendChild(document.createElement('span'));
    document.body.appendChild(node);overlay=node;
    overlayTimer=setTimeout(()=>{node.remove();if(overlay===node)overlay=null},400);
  }
  function available(){return main.getClientRects().length>0}
  function metrics(){
    const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||main.querySelector('header').offsetHeight||0;
    const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    const view=Math.max(1,innerHeight-pad);
    const starts=sections.map(s=>Math.max(0,Math.min(max,s.getBoundingClientRect().top+scrollY-pad)));
    return {starts,max,view};
  }
  function indexAt(y,starts){
    let i=0;for(let j=1;j<starts.length;j++){if(starts[j]<=y+2)i=j;else break}
    return i;
  }
  function endAt(i,m){return i===sections.length-1?m.max:Math.max(m.starts[i],m.starts[i+1]-m.view)}
  function instant(y){window.scrollTo({top:y,behavior:'instant'})}
  function arrive(i,back=false,m=metrics(),historyLink=false){
    clear();const section=sections[i];lastIndex=i;lockUntil=performance.now()+320;
    if(!reduced.matches){
      section.classList.add('nav-arrival');arrival=section;
      arrivalTimer=setTimeout(()=>{section.classList.remove('nav-arrival');if(arrival===section)arrival=null},650);
      if(i>=2)glitch();
    }
    if(historyLink&&location.hash!=='#'+section.id){
      try{history.pushState(null,'','#'+section.id)}catch(e){location.hash='#'+section.id}
    }
    instant(back?endAt(i,m):m.starts[i]);
    main.querySelectorAll('header nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+section.id));
  }
  function nestedScrollable(target,delta){
    for(let el=target instanceof Element?target:null;el&&el!==document.body;el=el.parentElement){
      const style=getComputedStyle(el);
      if(/auto|scroll/.test(style.overflowY)&&el.scrollHeight>el.clientHeight+2){
        if(delta>0&&el.scrollTop+el.clientHeight<el.scrollHeight-2)return true;
        if(delta<0&&el.scrollTop>2)return true;
      }
    }
    return false;
  }
  function boundary(delta,event){
    if(!available()||!delta||nestedScrollable(event.target,delta))return false;
    if(performance.now()<lockUntil){if(event.cancelable)event.preventDefault();return true}
    const m=metrics(),y=scrollY,i=indexAt(y,m.starts),end=endAt(i,m),start=m.starts[i];
    if(delta>0&&i<sections.length-1){
      if(y>=end-3){if(event.cancelable)event.preventDefault();arrive(i+1,false,m);return true}
      if(y+delta>end){if(event.cancelable)event.preventDefault();instant(end);return true}
    }else if(delta<0&&i>0){
      if(y<=start+3){if(event.cancelable)event.preventDefault();arrive(i-1,true,m);return true}
      if(y+delta<start){if(event.cancelable)event.preventDefault();instant(start);return true}
    }
    return false;
  }
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    boundary(delta,event);
  },{passive:false});
  window.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||
      event.target instanceof Element&&event.target.closest('input,textarea,select,button,a,[contenteditable]'))return;
    const d={ArrowDown:40,ArrowUp:-40,PageDown:innerHeight,PageUp:-innerHeight,' ':event.shiftKey?-innerHeight:innerHeight}[event.key];
    if(d)boundary(d,event);
  });
  // Touch surfaces: preserve natural scrolling and momentum inside a chapter.
  window.addEventListener('touchstart',event=>{
    touchY=event.touches.length===1?event.touches[0].clientY:null;
    touchUntil=performance.now()+1200;
  },{passive:true});
  window.addEventListener('touchmove',event=>{
    if(touchY===null||event.touches.length!==1)return;
    const y=event.touches[0].clientY,delta=touchY-y;touchY=y;touchUntil=performance.now()+1200;
    if(event.cancelable)boundary(delta,event);
  },{passive:false});
  window.addEventListener('touchend',()=>{touchY=null;touchUntil=performance.now()+900},{passive:true});
  window.addEventListener('touchcancel',()=>{touchY=null;touchUntil=performance.now()+900},{passive:true});
  // Catch native touch momentum crossing a boundary without replaying an existing transition.
  window.addEventListener('scroll',()=>{
    if(scrollQueued)return;scrollQueued=true;
    requestAnimationFrame(()=>{
      scrollQueued=false;if(!available()){lastIndex=-1;return}
      const m=metrics(),i=indexAt(scrollY,m.starts),prev=lastIndex;
      lastIndex=i;
      if(prev>=0&&i!==prev&&performance.now()<touchUntil&&performance.now()>=lockUntil)
        arrive(i,i<prev,m);
    });
  },{passive:true});
  document.addEventListener('click',event=>{
    const link=event.target instanceof Element?event.target.closest('#resume-main > header nav a[href]'):null;
    if(!link||!allowed.has(link.hash)||event.defaultPrevented||event.button!==0||
       event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
       (link.target&&link.target!=='_self'))return;
    event.preventDefault();touchUntil=0;
    arrive(ids.indexOf(link.hash.slice(1)),false,metrics(),true);
  });
  window.addEventListener('hashchange',()=>{touchUntil=0;lastIndex=-1;lockUntil=performance.now()+200});
  reduced.addEventListener?.('change',event=>{if(event.matches)clear()});
  if(available())lastIndex=indexAt(scrollY,metrics().starts);
})();

/* v12 — content boxes rise and fade in, matching the existing ABOUT text reveal. */
(() => {
  if (!window.IntersectionObserver) return;
  const panelSelector = '.cards article,.astra-panel,.contact-card,.material-frame,.scenario-download-card,.game-expression-example,.game-effect-example';
  const framedImageSelector = '.reference-row img,.scenario-gallery img,.scenario-character-pair img,.pr-poster-grid img,.pr-language-row img,.pr-pair img,.pr-emotion-doc-grid img,.comedy-layout img';
  const boxes = new Set(document.querySelectorAll(panelSelector));
  document.querySelectorAll(framedImageSelector).forEach(image => {
    if (image.closest(panelSelector)) return;
    const figure = image.closest('figure');
    boxes.add(figure && !figure.querySelector(panelSelector) ? figure : image);
  });
  // Do not animate a box twice through a nested frame.
  const entries = [...boxes].filter(box => ![...boxes].some(parent => parent !== box && parent.contains(box)));
  const observer = new IntersectionObserver(changes => {
    changes.forEach(({target,isIntersecting,boundingClientRect}) => {
      if (!target.getClientRects().length) target.classList.remove('box-visible');
      else if (isIntersecting) target.classList.add('box-visible');
      else if (boundingClientRect.top >= innerHeight - 24) target.classList.remove('box-visible');
    });
  }, {rootMargin:'0px 0px -24px 0px'});
  entries.forEach(entry => {entry.classList.add('box-reveal');observer.observe(entry);});
  document.documentElement.classList.add('box-reveal-ready');
})();



/* v39 — shared modal players with independent video sources and multiple launchers. */
(() => {
 document.querySelectorAll('.portfolio-video-dialog').forEach(dialog=>{
  const video=dialog.querySelector('video'), closeButton=dialog.querySelector('.game-emotion-close');
  let opener=null;
  const reset=()=>{video.pause();if(video.readyState>0)video.currentTime=0;};
  const close=()=>{reset();if(dialog.open)dialog.close();};
  document.querySelectorAll('.game-emotion-launch').forEach(launcher=>{
   if(launcher.getAttribute('aria-controls')!==dialog.id)return;
   launcher.addEventListener('click',()=>{
    if(dialog.open)return;
    opener=launcher;dialog.showModal();
    if(video.readyState>0)video.currentTime=0;
    video.muted=false;video.play().catch(()=>{});
   });
  });
  closeButton.addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  dialog.addEventListener('close',()=>{reset();opener?.focus({preventScroll:true})});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
  window.addEventListener('hashchange',()=>{if(dialog.open)close()});
 });
})();
