(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const projects = window.portfolioProjects;
  const slugs = ['outbreak', 'backrooms', 'hallgrimskirkja', 'my-home'];
  const forms = ['FRACTURE', 'PARADOX', 'ASCENSION', 'EMBRACE'];
  const names = ['OutBreak', 'The Backrooms', 'Hallgrimskirkja', 'My Home'];
  const shapes = ['M16 1L21 11 31 16 21 21 16 31 11 21 1 16 11 11Z', 'M16 2L30 16 16 30 2 16Z M16 10L10 16 16 22 22 16Z', 'M16 2L31 29H1Z', 'M16 2A14 14 0 1 1 15.99 2Z'];
  const preloaded = new Set();
  const symbol = i => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${shapes[i]}" fill-rule="evenodd"/></svg>`;
  let selected = -1, current = 'home', activeProject = -1, busy = false, skip = false, routeToken = 0;
  let chapters = [], chapterIndex = -1, scrollFrame = 0, returnObserver = null, imageOpener = null;
  let paused = false;
  let revealController = null, revealCleanup = null;
  const entryDimming={opacity:.18,duration:700,easing:'cubic-bezier(.42,0,.58,1)'};
  const summaries = {
    'Goal and Role': ['경험과 기여', '전장 2개 구역을 설계하고, 그중 1개 구역을 실제 플레이 가능한 공간으로 구현했습니다. 매치 시스템과 좀비 AI는 팀 작업입니다.'],
    'Design Goals and World Map': ['전장의 구조', '전체 섬에서 마트·주택가·중앙 아파트·바리케이드를 하나의 플레이 구역으로 연결했습니다.'],
    'Reference to Blockout': ['동선에서 공간으로', '건물 매스, 도로 연결, 고저차를 먼저 검증하고 선택한 구역을 플레이 가능한 전장으로 구체화했습니다.'],
    'Iteration': ['비교하며 다듬기', '초기 구성과 완성된 장면을 나란히 보며, 공간과 디테일이 구체화되는 과정을 살펴봅니다.'],
    'Level Design Breakdown': ['선택을 만드는 공간', '소음이 좀비의 이동과 밀집도를 바꿉니다. 교전 이후에도 플레이어가 다음 경로를 다시 판단하도록 설계했습니다.'],
    'Environment and Before After': ['설계를 실제 공간으로', '블록아웃의 이동 축과 시야를 유지하며 환경 에셋, 프랍, 랜드마크를 구체화했습니다.'],
    'Lighting Implementation': ['빛으로 읽히는 동선', '인공조명을 배제하고 창문으로 들어오는 자연광으로 내부 동선을 강조했습니다. 정전된 건물의 세계관과 가독성을 함께 담았습니다.'],
    'Technical Optimization': ['밀도와 성능의 균형', '잎 카드 중첩과 바람 연산을 분리해 확인했습니다. 외형 변화가 적은 경량 바람으로 교체하고 실제 비용 감소를 비교했습니다.'],
    'Final': ['공간의 완성', '외부와 실내, 주요 거점의 장면을 통해 최종 플레이 공간의 규모와 연결을 확인합니다.'],
    'Direction and Role': ['불안의 시작', '기획부터 공간 제작, 카메라, 시퀀서와 후반 편집까지 진행한 개인 프로젝트입니다. 1인칭 파운드 푸티지의 시선으로 공간을 구성했습니다.'],
    'Sequence Plan': ['시선과 시간', '공간 진입에서 발견, 추격과 추락으로 이어지는 장면을 구성했습니다. 장면별 시선과 정보의 순서를 설계합니다.'],
    'Environment Setup': ['반복 속의 어긋남', '반복되는 벽과 복도의 구조에 카메라 동선, 공간 스케일과 조명을 더해 불안한 분위기를 만들었습니다.'],
    'Previs and Camera Iteration': ['카메라의 감각', '프리비즈와 시퀀서 작업으로 장면의 타이밍을 확인하고 움직임을 조정했습니다.'],
    'Look Development': ['눈에서 카메라로', '스마트폰 발견 이후 노이즈와 화면 왜곡을 강화했습니다. 외부 VHS 머티리얼의 강도와 적용 타이밍을 장면에 맞게 조정했습니다.'],
    'Final Sequence': ['하나의 시퀀스', '101.47초의 영상. 진입, 탐색, 발견, 추격과 화면 왜곡으로 이어지는 최종 장면입니다.'],
    'Scene A Planning and Blockout': ['도시의 질서', 'Scene A의 도시를 블록아웃하고 건물을 배치했습니다. 실제 건축과 주변 공간을 플레이 가능한 구조로 재구성합니다.'],
    'Architecture and Materials': ['수직의 리듬', '교회 정면의 형태와 텍스처를 제작했습니다. 건축의 반복과 비례가 공간의 중심을 만듭니다.'],
    'Scene B Environment': ['변화하는 풍경', '설산과 용암으로 구성된 Scene B 전체를 담당했습니다. 평온한 도시와 대비되는 지형과 분위기를 구성했습니다.'],
    'Scene Transition': ['두 세계의 연결', 'Scene A에서 Scene B로 이어지는 전환 로직과 연출을 구현했습니다. 변화하는 환경을 플레이 경험으로 연결합니다.'],
    'Final Frames': ['완성된 공간', '전체 구도와 세부 장면을 통해 공간의 형태, 재질과 빛을 함께 살펴봅니다.'],
    'Concept and Layout': ['서로 다른 두 취향', '무채색 Room 1과 따뜻한 Room 2를 하나의 공간으로 연결합니다. 가구의 관계와 생활 소품으로 방의 성격을 만듭니다.'],
    'Prop and Material Breakdown': ['생활감의 단위', '프로젝터, 턴테이블, 빈백과 카펫. 형태 제작에서 UV, 재질과 엔진 배치까지 직접 만든 오브젝트를 살펴봅니다.'],
    'Lighting and Technical Implementation': ['빛과 움직임', '중앙 오브제의 투영광, 영상 머티리얼과 Blueprint를 장면에 연결해 빛과 기능을 구현했습니다.'],
    'Scene Integration': ['하나의 공간으로', '개인 담당 Room 1을 중심으로 두 방을 통합하고 라이팅과 최종 리터치를 진행했습니다. Room 2는 협업 결과와 영상 Blueprint 범위입니다.']
  };
  $('#river-symbols').innerHTML = projects.map((p, i) => `<button class="project-symbol symbol-${i}" data-select="${i}" aria-label="${names[i]} 문양 선택" aria-pressed="false">${symbol(i)}<span class="symbol-label"><small>${p.id} / ${forms[i]}</small>${names[i]}</span></button>`).join('');
  const symbols = [...document.querySelectorAll('.project-symbol')];
  window.addEventListener('riverframe', e => e.detail.forEach((p, i) => {
    if (revealController) return;
    if (symbols[i]?.matches(':hover, :focus-visible')) return;
    symbols[i]?.style.setProperty('transform', `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%)`);
  }));
  $('#project-index').innerHTML = projects.map((p, i) => `<a class="index-row" href="#project/${slugs[i]}"><span class="index-number">${p.id}</span><span class="index-name">${names[i]}<small>${p.category}</small></span><span class="index-form">${symbol(i)}${forms[i]}</span><img src="${p.image}" alt="${esc(p.imageAlt)}" width="240" height="140" loading="lazy"><span class="index-action">작품 보기</span></a>`).join('');
  for (const key of ['about', 'experience']) {
    const wrapper = document.createElement('div'); wrapper.innerHTML = window.portfolioBiography[key];
    wrapper.querySelectorAll('[data-inner-scroll]').forEach(el => {el.removeAttribute('tabindex'); el.removeAttribute('role');});
    wrapper.querySelector('section').removeAttribute('id');
    const heading = wrapper.querySelector('h2'); heading.setAttribute('tabindex', '-1');
    $(`#${key}-view`).append(wrapper, Object.assign(document.createElement('a'), {href: '#home', className: 'text-button', textContent: 'Return to the flow'}));
    if (key === 'about') {
      const links = document.createElement('div'); links.className = 'about-navigation';
      links.innerHTML = '<a href="#experience">수상과 현장 경험</a><a href="#contact">Contact · celenoodles@gmail.com</a>';
      $(`#${key}-view`).append(links);
    }
  }
  function bounds() {
    if (revealController) return;
    const el = current === 'home' ? $('.river-stage') : $('.return-river');
    if (!el) return;
    const r = el.getBoundingClientRect(); window.river.setBounds({top: r.top, height: r.height});
  }
  function select(i) {
    selected = i;
    if (i >= 0 && !preloaded.has(i)) {
      const markup = document.createElement('template'); markup.innerHTML = window.renderProjectCase(projects[i]);
      const hero = markup.content.querySelector('.ob-hero img');
      if (hero) {const image = new Image(); image.src = hero.getAttribute('src'); preloaded.add(i);}
    }
    window.river.select(i, [.16, .39, .63, .84][i] || .5);
    symbols.forEach((el, k) => {
      el.classList.toggle('unselected', i !== -1 && i !== k);
      el.setAttribute('aria-pressed', String(i === k));
      el.setAttribute('aria-label', `${names[k]} ${i === k ? '프로젝트 열기' : '문양 선택'}`);
      el.disabled = i !== -1 && i !== k;
    });
    $('.river-stage').classList.remove('over-river-line');
    $('#selection-copy').innerHTML = i < 0 ? '<span class="eyebrow">CONFLUENCE</span><p>흐름 속, 하나의 세계를 발견하세요.</p>' : `<span class="eyebrow">${projects[i].id} / ${forms[i]}</span><p class="selected-name">${names[i]}</p><span class="selected-category">${projects[i].category}</span>`;
    $('#enter-project').hidden = $('#reset-selection').hidden = i < 0;
    $('#direct-index').hidden = i >= 0;
    if (i >= 0) $('#enter-project').href = `#project/${slugs[i]}`;
  }
  symbols.forEach((el, i) => el.addEventListener('click', () => {
    if (busy) return;
    if (selected === i) enter(i); else select(i);
  }));
  const riverStage = $('.river-stage');
  const onRiverLine = e => current === 'home' && selected >= 0 && !busy
    && !e.target.closest('.project-symbol')
    && window.river.hitTest(e.clientX, e.clientY, e.pointerType === 'touch' ? 20 : 10);
  riverStage.addEventListener('click', e => {if (onRiverLine(e)) select(-1);});
  riverStage.addEventListener('pointermove', e => riverStage.classList.toggle('over-river-line', onRiverLine(e)), {passive: true});
  riverStage.addEventListener('pointerleave', () => riverStage.classList.remove('over-river-line'));
  $('#reset-selection').addEventListener('click', () => {const prev = selected; select(-1); symbols[prev]?.focus();});

  function renderProject(i) {
    const p = projects[i];
    const source = document.createElement('template'); source.innerHTML = window.renderProjectCase(p);
    const original = source.content.querySelector('article');
    const hero = original.querySelector('.ob-hero');
    hero.querySelectorAll('.ob-heading,.ob-facts,.ob-template-path').forEach(el => el.remove());
    const content = [...original.children];
    chapters = content.map((node, j) => {
      const label = node.getAttribute('aria-label');
      let meta = summaries[label];
      if (label === 'Direction and Contribution') meta = ['목표와 담당 범위', p.lead];
      if (j === 0) meta = ['프로젝트 개요', p.lead];
      if (node.matches('.ob-video-footer')) meta = ['영상으로 이어보기', '전체 영상에서 작업의 흐름과 움직임을 확인할 수 있습니다.'];
      meta ||= [node.querySelector('h3')?.textContent || '작업 과정', p.lead];
      node.classList.add('flow-chapter'); node.id = `chapter-${j}`; node.dataset.chapter = j;
      node.querySelector('.ob-section-head')?.remove();
      const intro = document.createElement('header'); intro.className = 'chapter-intro';
      intro.innerHTML = `<span class="eyebrow">${String(j + 1).padStart(2, '0')}</span><h2>${esc(meta[0])}</h2><p>${esc(meta[1])}</p>`;
      node.prepend(intro);
      return {title: meta[0], text: meta[1], node};
    });
    const next = (i + 1) % 4;
    $('#project-view').innerHTML = `<aside class="still-panel"><div><a href="#index" class="back-index">전체 작업</a><p class="eyebrow project-form">${p.id} / ${forms[i]}</p><h1 id="project-title" tabindex="-1">${names[i]}<span>.</span></h1><p class="project-category">${p.category}</p><p class="project-period">${p.period} · ${p.team}</p><details class="project-facts"><summary>역할과 사용 툴</summary><p>${esc(p.role)}</p><p>${esc(p.tools)}</p></details></div><div id="chapter-copy" aria-live="polite"></div><div class="chapter-controls"><div class="chapter-count"><span id="chapter-count"></span><span>감상 중</span></div><nav class="chapter-nav" aria-label="프로젝트 섹션">${chapters.map((c, n) => `<button data-chapter-go="${n}" aria-label="${n + 1}. ${esc(c.title)}"><span></span></button>`).join('')}</nav><div class="reading-track"><span id="reading-progress"></span></div><a href="#home" class="back-flow">Return to the flow</a></div></aside><div class="flow-content ob-case ${original.className}"></div>`;
    const tools = document.createElement('p'); tools.className = 'project-tools'; tools.textContent = p.tools;
    $('.project-period').after(tools);
    $('.project-facts summary').textContent = '역할과 기여 범위';
    $('.project-facts p:last-child').remove();
    const flow = $('.flow-content'); chapters.forEach(c => flow.append(c.node));
    const end = document.createElement('footer'); end.className = 'project-end';
    end.innerHTML = `<p class="eyebrow">RETURN TO THE FLOW</p><h2>또 다른 세계로.</h2><p>모든 공간은 하나의 흐름에서 시작됩니다.</p><div class="return-river" aria-hidden="true"></div><a class="next-project" href="#project/${slugs[next]}" data-next="${next}"><span>다음 프로젝트</span><strong>${names[next]}</strong>${symbol(next)}</a><div class="end-links"><a href="#home" data-return>강으로 돌아가기</a><a href="#index">Index</a></div>`;
    flow.append(end);
    flow.querySelectorAll('img').forEach((img, n) => {
      img.decoding = 'async'; if (n > 0) img.loading = 'lazy';
      const w = Number(img.getAttribute('width')), h = Number(img.getAttribute('height'));
      if (w && h) img.style.setProperty('--media-ratio', `${w} / ${h}`);
      const size = () => {if (img.naturalWidth) img.style.setProperty('--media-ratio', `${img.naturalWidth} / ${img.naturalHeight}`);};
      img.addEventListener('load', size, {once: true}); if (img.complete) size();
      if (!img.closest('a')) {img.tabIndex = 0; img.setAttribute('role', 'button'); img.setAttribute('aria-label', `${img.alt || '작품'} 크게 보기`);}
    });
    flow.querySelectorAll('video').forEach(v => {v.preload = 'none'; v.controls = true; v.removeAttribute('autoplay');});
    chapterIndex = -1; updateChapter(0);
    returnObserver?.disconnect();
    returnObserver = new IntersectionObserver(entries => {
      if (current !== 'project' || busy) return;
      const show = entries[0].isIntersecting;
      if (show) {window.river.reset(); window.river.select(activeProject); bounds();}
      window.river.show(show);
    }, {threshold: 0});
    returnObserver.observe(end.querySelector('.return-river'));
  }
  function updateChapter(index) {
    if (index === chapterIndex || !chapters[index]) return;
    chapterIndex = index;
    const c = chapters[index];
    $('#chapter-copy').innerHTML = `<p class="eyebrow">${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}</p><h2>${esc(c.title)}</h2><p>${esc(c.text)}</p>`;
    if (!window.river.reduced && !busy) $('#chapter-copy').animate([{opacity: 0, transform: 'translateY(9px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'});
    $('#chapter-count').textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
    document.querySelectorAll('[data-chapter-go]').forEach((el, n) => {if (n === index) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');});
  }
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0; bounds();
      if (current !== 'project') return;
      let active = 0;
      chapters.forEach((c, i) => {if (c.node.getBoundingClientRect().top < innerHeight * .38) active = i;});
      updateChapter(active);
      const total = document.documentElement.scrollHeight - innerHeight;
      $('#reading-progress').style.width = `${Math.min(100, scrollY / Math.max(1, total) * 100)}%`;
    });
  }
  function showView(view, i = -1, preserveRiver = false, prepared = false) {
    current = view; activeProject = i;
    window.river.setHoverEnabled(view==='home');
    document.body.dataset.view = view;
    for (const key of ['home','index','project','about','experience','contact']) $(`#${key}-view`).hidden = key !== view;
    document.querySelectorAll('.site-header nav a').forEach(a => {if (a.hash === `#${view}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');});
    if (view === 'project') {if (!prepared) renderProject(i);} else {returnObserver?.disconnect(); $('#project-view').innerHTML = ''; chapters = [];}
    if (view === 'home') {if (!preserveRiver) window.river.reset(); select(-1);}
    window.river.show(view === 'home');
    window.scrollTo({top: 0, behavior: 'instant'}); bounds();
    document.title = view === 'project' ? `${names[i]} — PETA` : view === 'home' ? 'PETA — Between the layers.' : `${view[0].toUpperCase() + view.slice(1)} — PETA`;
  }
  function parseRoute() {
    const hash = location.hash.slice(1);
    if (hash.startsWith('project/')) {const i = slugs.indexOf(hash.split('/')[1]); if (i >= 0) return ['project', i];}
    if (['index','about','experience','contact'].includes(hash)) return [hash, -1];
    if (hash === 'work') return ['index', -1];
    return ['home', -1];
  }
  function focusHeading() {const root = $(`#${current}-view`); root.querySelector('h1,h2')?.focus({preventScroll: true});}
  function cancelTransition() {
    revealController?.cancel(); revealCleanup?.();
    routeToken++; skip = true; window.river.finish(); busy = false;
    document.body.classList.remove('transitioning','project-reveal','home-leaving');
    $('#skip-transition').hidden = true; $('#main').inert = false;
  }
  function route() {cancelTransition(); const [view, i] = parseRoute(); showView(view, i); focusHeading();}
  async function revealProject(i) {
    const token=++routeToken;
    busy=true;skip=false;
    const symbolPath=symbols[i].querySelector('path');
    const page=$('#project-view'),parent=page.parentNode,next=page.nextSibling;
    const scroll=scrollY,gutter=innerWidth-document.documentElement.clientWidth;
    // Home may have no scrollbar, while every long case study does. Measure
    // the native gutter so the overlay has the final layout width from frame 0.
    const probe=document.createElement('div');
    probe.style.cssText='position:absolute;visibility:hidden;width:100px;height:100px;overflow:scroll';
    const probeContent=document.createElement('div');probeContent.style.width='100%';probe.append(probeContent);
    document.body.append(probe);
    const projectGutter=probe.getBoundingClientRect().width-probeContent.getBoundingClientRect().width;probe.remove();
    const savedBodyStyle=document.body.getAttribute('style');
    const header=$('.site-header');
    window.river.setHoverEnabled(false);window.river.pause(true);
    // The final project DOM is rendered once, at its final viewport size.
    renderProject(i);
    const layer=document.createElement('div');layer.className='project-mask-layer';layer.inert=true;
    const headerCopy=header.cloneNode(true);headerCopy.setAttribute('aria-hidden','true');
    layer.append(headerCopy,page);page.hidden=false;
    const shade=document.createElement('div');shade.className='project-entry-shade';shade.setAttribute('aria-hidden','true');
    layer.style.visibility='hidden';document.body.append(shade,layer);
    let dimAnimation=null;
    const resize=()=>{
      const width=innerWidth-gutter;
      document.body.style.width=`${width}px`;layer.style.width=`${innerWidth-projectGutter}px`;
    };
    // Freeze the lower screen at exactly its current scroll and symbol positions.
    document.body.style.position='fixed';document.body.style.top=`${-scroll}px`;
    document.body.classList.add('shape-entering');resize();
    $('#main').inert=true;header.inert=true;
    let released=false;
    const cleanup=()=>{
      if(released)return;released=true;
      parent.insertBefore(page,next);layer.remove();dimAnimation?.cancel();shade.remove();
      if(savedBodyStyle===null)document.body.removeAttribute('style');else document.body.setAttribute('style',savedBodyStyle);
      document.body.classList.remove('shape-entering');header.inert=false;
      $('#main').inert=false;$('#skip-transition').hidden=true;
      revealController=null;revealCleanup=null;window.river.pause(paused);window.river.setHoverEnabled(current==='home');
    };
    revealCleanup=cleanup;
    revealController=window.ProjectReveal.start({path:symbolPath,index:i,layer,title:$('#project-title'),onResize:resize});
    layer.style.visibility='visible';
    dimAnimation=shade.animate([{opacity:0},{opacity:entryDimming.opacity}],{duration:entryDimming.duration,easing:entryDimming.easing,fill:'forwards'});
    $('#skip-transition').hidden=false;$('#skip-transition').focus({preventScroll:true});
    const result=await revealController.promise;
    // Remove lower content and hand off this same DOM in the same paint cycle.
    if(token===routeToken && result.completed){
      $('#home-view').hidden=true;window.river.show(false);
      cleanup();showView('project',i,false,true);
      history.pushState(null,'',`#project/${slugs[i]}`);
      busy=false;focusHeading();bounds();
    } else cleanup();
    result.release();
  }
  async function enter(i, returning = false) {
    if (busy) return;
    if (window.river.reduced) {location.hash = returning ? 'home' : `project/${slugs[i]}`; return;}
    if (!returning) {
      if (current === 'home' && i >= 0) await revealProject(i);
      else location.hash=`project/${slugs[i]}`;
      return;
    }
    busy = true; skip = false;
    const token = ++routeToken;
    document.body.classList.add('transitioning'); $('#main').inert = true;
    $('#skip-transition').hidden = false; $('#skip-transition').focus({preventScroll:true});
    window.river.show(true);
    if (returning) {
      document.body.classList.add('home-leaving');
      await window.river.tween({expansion: 1, dissolve: 0, opacity: 1}, 1000);
      if (token !== routeToken) return;
      showView('home', -1, true); window.river.show(true);
      await window.river.tween({expansion: 0, dissolve: 0}, skip ? 0 : 850);
    }
    if (token !== routeToken) return;
    history.pushState(null, '', returning ? '#home' : `#project/${slugs[i]}`);
    busy = false; document.body.classList.remove('transitioning','project-reveal','home-leaving');
    $('#main').inert = false; $('#skip-transition').hidden = true; focusHeading(); bounds();
  }
  $('#enter-project').addEventListener('click', e => {if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {e.preventDefault(); enter(selected);}});
  $('#skip-transition').addEventListener('click', () => {skip = true; if(revealController)revealController.finish();else window.river.finish();});
  document.addEventListener('keydown', e => {if (e.key === 'Escape' && busy) {skip = true; if(revealController)revealController.finish();else window.river.finish();}});
  document.addEventListener('click', e => {
    const chapter = e.target.closest('[data-chapter-go]');
    if (chapter) chapters[Number(chapter.dataset.chapterGo)].node.scrollIntoView({behavior: window.river.reduced ? 'instant' : 'smooth', block: 'start'});
    const next = e.target.closest('[data-next]');
    if (next && !e.ctrlKey && !e.metaKey && !e.shiftKey) {e.preventDefault(); enter(Number(next.dataset.next));}
    const back = e.target.closest('[data-return]');
    if (back) {e.preventDefault(); enter(-1, true);}
    const img = e.target.closest('.flow-content img[role="button"]'); if (img) openImage(img);
  });
  document.addEventListener('keydown', e => {if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.flow-content img[role="button"]')) {e.preventDefault(); openImage(e.target);}});
  function openImage(img) {
    imageOpener = img;
    $('#image-dialog img').src = img.currentSrc || img.src; $('#image-dialog img').alt = img.alt;
    $('#image-dialog p').textContent = img.alt; $('#image-dialog').showModal(); document.body.classList.add('image-open');
  }
  $('.image-close').addEventListener('click', () => $('#image-dialog').close());
  $('#image-dialog').addEventListener('click', e => {if (e.target === $('#image-dialog')) $('#image-dialog').close();});
  $('#image-dialog').addEventListener('close', () => {document.body.classList.remove('image-open'); imageOpener?.focus({preventScroll: true});});
  $('.motion-toggle').addEventListener('click', () => {
    paused = !paused; window.river.pause(paused); document.body.classList.toggle('motion-paused', paused);
    $('.motion-toggle').setAttribute('aria-pressed', String(paused)); $('.motion-toggle').setAttribute('aria-label', paused ? '움직임 재생' : '움직임 일시정지'); $('.motion-toggle span').textContent = paused ? '▷' : 'Ⅱ';
  });
  $('#copy-email').addEventListener('click', async () => {
    try {await navigator.clipboard.writeText('celenoodles@gmail.com'); $('#copy-status').textContent = '복사했어요.';}
    catch {$('#copy-status').textContent = '주소를 선택해서 복사하거나, 이메일 링크를 눌러주세요.';}
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', bounds);
  route();
})();
