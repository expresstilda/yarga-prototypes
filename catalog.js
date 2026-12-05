(() => {
  const {sections,solutions}=window.YargaCatalogData;
  const prices = window.YargaCatalogPricing ?? {};
  const rubles = new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB', maximumFractionDigits:0});
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const wire=()=>!!document.querySelector('link[href*="wireframe.css"]');
  const image=name=>`assets/${wire()?name.replace(/\.(webp|jpg)$/i,'.svg'):name}`;
  const categoryHref=id=>wire()?`catalog.html?category=${id}`:`catalog-${id}.html`;
  const modelHref=id=>`models/${id}.html`;
  const imageSet=name=>wire()?'':` srcset="${image(name.replace('.webp','-small.webp'))} 800w, ${image(name)} ${name==='hero-kitchen.webp'?1672:1448}w" sizes="100vw"`;
  let selected='all',filters={style:'',tone:'',type:''},sort='default',detail,previousFocus;
  const pageSize = 12;
  let visibleCount = pageSize;
  let moreButton, moreObserver;
  const current=()=>solutions.filter(s=>s.category===selected);
  const nav=()=>`<nav class="direction-nav container" aria-label="Разделы каталога"><a href="catalog.html" ${selected==='all'?'aria-current="page"':''}>Вся мебель</a>${Object.entries(sections).map(([id,s])=>`<a href="${categoryHref(id)}" ${selected===id?'aria-current="page"':''}>${s.name}</a>`).join('')}</nav>`;
  const quiz=(label='Рассчитать стоимость',className='button button-primary')=>`<button class="${className}" data-quiz="${selected==='all'?'':selected}">${label} <span aria-hidden="true">↗</span></button>`;
  function fastInquiry(label, className, model){
    const category = model?.category || (selected === 'all' ? '' : selected);
    return `<button type="button" class="${className}" data-fast-inquiry data-fast-category="${esc(category)}"${model ? ` data-fast-model="${esc(model.id)}" aria-label="${esc(label)}: ${esc(model.name)}"` : ''}>${label} <span aria-hidden="true">↗</span></button>`;
  }
  function hero(){
    const section=sections[selected];
    return `<section class="catalog-hero ${wire()?'catalog-hero-wire':''}" aria-labelledby="category-title"><img src="${image(section?.image||'hero-kitchen.webp')}"${imageSet(section?.image||'hero-kitchen.webp')} alt="" fetchpriority="high" width="1600" height="650"><div class="container"><div class="catalog-breadcrumbs"><a href="index.html">Главная</a><span>›</span>${section?'<a href="catalog.html">Каталог</a><span>›</span>':'<span>Каталог</span>'}${section?`<span>${section.name}</span>`:''}</div><h1 id="category-title">${section?.title||'Каталог мебели'}</h1><p class="catalog-hero-lead">${section?.lead||'Кухни, шкафы, гардеробные и другая мебель на заказ. Выберите модель, чтобы посмотреть цену базовой комплектации.'}</p><div class="catalog-hero-actions">${fastInquiry('Рассчитать по фото','button button-primary')}<a href="${section?'#solutions-heading':'#catalog-directions'}" class="button button-glass">Смотреть модели <span aria-hidden="true">↓</span></a></div><div class="catalog-promises"><span>Собственное производство</span><span>Индивидуальные размеры</span><span>Москва и МО</span></div></div></section>`;
  }
  function overview(){
    return `<section class="container catalog-overview" id="catalog-directions"><div class="catalog-section-heading"><div><h2>Модели по разделам</h2></div><p>В каждом разделе есть модели с ориентировочными ценами. Размеры, фасады и наполнение можно изменить.</p></div><div class="direction-grid">${Object.entries(sections).map(([id,s])=>`<a class="direction-card" href="${categoryHref(id)}"><div><img src="${image(s.image)}"${imageSet(s.image).replace('sizes="100vw"', 'sizes="(min-width: 700px) 33vw, 100vw"')} alt="${s.name}" loading="lazy" width="1448" height="1086"><span aria-hidden="true">↗</span></div><h2>${s.name}</h2><p>${s.lead}</p><span class="direction-more">Смотреть модели →</span></a>`).join('')}</div></section>`;
  }
  function readFilters(){
    const search = new URLSearchParams(location.search);
    const items = current();
    for (const field of Object.keys(filters)) {
      const value = search.get(field);
      filters[field] = items.some(item => item[field] === value) ? value : '';
    }
    sort = search.get('sort') === 'name' ? 'name' : 'default';
  }
  function filtersMarkup(prerender){
    const section=sections[selected],items=current();
    const fields=[['style','Стиль'],['tone','Цветовая гамма'],['type',section.typeLabel]];
    const remaining = prerender ? items.slice(pageSize) : [];
    const fallback = remaining.length ? `<noscript><nav class="catalog-model-links" aria-label="Другие модели"><h3>Другие модели раздела</h3><ul>${remaining.map(item=>`<li><a href="${modelHref(item.id)}">${esc(item.name)}</a></li>`).join('')}</ul></nav></noscript>` : '';
    return `<section class="container solutions-section" aria-labelledby="solutions-heading"><div class="catalog-tags" aria-label="Популярные подборки">${section.tags.map(tag=>{const field=items.some(s=>s.type===tag)?'type':'tone';return `<button type="button" data-catalog-tag="${esc(tag)}" data-field="${field}" aria-pressed="false">${tag}</button>`;}).join('')}</div><div class="catalog-toolbar"><button class="catalog-filter-toggle" aria-expanded="false" aria-controls="catalog-facets">Фильтры <span aria-hidden="true">☷</span></button><div class="catalog-facets" id="catalog-facets">${fields.map(([field,label])=>`<label><span id="catalog-filter-${field}">${label}</span><select data-catalog-facet="${field}" aria-labelledby="catalog-filter-${field}"><option value="">Все варианты</option>${[...new Set(items.map(s=>s[field]))].map(value=>`<option value="${esc(value)}" ${filters[field]===value?'selected':''}>${value}</option>`).join('')}</select></label>`).join('')}<button class="catalog-reset" data-catalog-reset type="button">Сбросить</button></div><label class="catalog-sort"><span class="sr-only" id="catalog-sort-label">Порядок решений</span><select data-catalog-sort aria-labelledby="catalog-sort-label"><option value="default">По подборке</option><option value="name" ${sort==='name'?'selected':''}>По названию</option></select></label></div><div class="catalog-results-heading"><h2 id="solutions-heading">${selected==='kitchens'?'Модели кухонь':'Модели мебели'}</h2><p id="catalog-result-count" aria-live="polite"></p></div><p class="catalog-image-note">В каталоге показаны визуализации. Фотографии готовой мебели собрали в <a href="projects.html">портфолио</a>.</p><div class="solutions-grid" id="solutions-grid">${prerender ? items.slice(0,pageSize).map(card).join('') : ''}</div><div class="catalog-more"><button class="button button-outline" type="button" data-catalog-more aria-controls="solutions-grid" hidden>Показать ещё</button></div>${fallback}</section>`;
  }
  function priceAmount(price){
    return `<strong>от ${rubles.format(price.amount)}</strong>${price.unit ? `<span> / ${esc(price.unit)}</span>` : ''}`;
  }
  function priceDetails(price, showAmount = true){
    if(!price)return '';
    const heading = showAmount ? 'h3' : 'h2';
    return `<section class="solution-pricing-details" aria-labelledby="solution-price-heading" tabindex="-1">
      <${heading} id="solution-price-heading">Базовая комплектация</${heading}>
      ${showAmount ? `<p class="solution-price-amount">${priceAmount(price)}</p>` : ''}
      <p class="solution-pricing-basis">${esc(price.basis)}</p>
      <dl class="solution-pricing-terms">
        <div><dt>Что входит</dt><dd>${esc(price.includes)}</dd></div>
        <div><dt>Считается отдельно</dt><dd>${esc(price.separate)}</dd></div>
        <div><dt>От чего зависит цена</dt><dd>${esc(price.factors)}</dd></div>
      </dl>
      ${price.note ? `<p class="solution-pricing-note">${esc(price.note)}</p>` : ''}
      <p class="solution-pricing-note">Стоимость ориентировочная. Итог уточним по размерам, материалам и наполнению.</p>
    </section>`;
  }
  function card(s){
    const price = prices[s.id];
    const summary = price ? `<div class="solution-price">
      <p class="solution-price-status">Базовая комплектация</p>
      <p class="solution-price-amount">${priceAmount(price)}</p>
      <button class="solution-price-link" type="button" data-solution="${esc(s.id)}" data-solution-price aria-label="Что входит в цену: ${esc(s.name)}">Что входит в цену</button>
    </div>` : '<span>Индивидуальный расчёт</span>';
    const picture = `<img src="${image(s.image)}" alt="${esc(s.name)}" loading="lazy" decoding="async" width="1448" height="1086"><span class="solution-expand" aria-hidden="true">↗</span>`;
    const attrs = `class="solution-picture" aria-label="Подробнее: ${esc(s.name)}"`;
    const pictureLink = wire() ? `<button ${attrs} data-solution="${s.id}">${picture}</button>` : `<a ${attrs} href="${modelHref(s.id)}">${picture}</a>`;
    const title = wire() ? `<button data-solution="${s.id}">${esc(s.name)}</button>` : `<a href="${modelHref(s.id)}">${esc(s.name)}</a>`;
    return `<article class="solution-card">${pictureLink}<div class="solution-meta"><span>${s.code?esc(s.code)+" · ":""}${s.style}</span><span>${s.type}</span></div><h3>${title}</h3><p class="solution-description">${s.description}</p><div class="solution-bottom">${summary}<div class="solution-card-actions">${fastInquiry('Рассчитать по фото','text-button model-fast-link',s)}<button class="text-button model-quiz-link" data-quiz="${s.category}" data-quiz-model="${esc(s.id)}" aria-label="Ответить на вопросы: ${esc(s.name)}">Ответить на вопросы</button></div></div></article>`;
  }
  function quizBanner(){
    const s=sections[selected];
    return `<section class="catalog-quiz-banner container"><div class="catalog-quiz-picture"><img src="${image(s?.image||'hero-kitchen.webp')}" alt="" loading="lazy" width="1448" height="1086"></div><div class="catalog-quiz-copy"><h2>Расчёт мебели по вашим размерам</h2><p>Ответьте на вопросы о размерах, планировке и материалах. В конце оставьте имя и телефон. При желании приложите фото или план.</p>${quiz()}<span class="catalog-quiz-time">Около 2 минут · Можно без точных размеров</span></div></section>`;
  }
  function approach(){
    return `<section class="catalog-approach container"><div class="catalog-section-heading"><div><h2>Как заказать мебель</h2></div><p>${sections[selected]?.note||'Можно заказать отдельную тумбу или мебель для нескольких комнат.'}</p></div><div class="catalog-steps">${[['Обсуждаем задачу','Пришлите фото, эскиз или модель из каталога, которая вам нравится.'],['Уточняем размеры','На замере проверяем размеры помещения и условия для установки.'],['Согласуем проект','Согласуем материалы, наполнение и стоимость до начала изготовления.'],['Изготавливаем и устанавливаем','Заранее согласуем доставку и монтаж. После установки вместе проверим мебель.']].map(([title,text],i)=>`<article><span>0${i+1}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</div></section>`;
  }
  function faq(){
    const noun=sections[selected]?.name.toLowerCase()||'мебель';
    return `<section class="catalog-faq container"><div><h2>Вопросы о заказе</h2><button class="text-button" data-form="consult">Задать вопрос <span aria-hidden="true">↗</span></button></div><div class="faq-list">${[[selected==='all'?'Как рассчитать стоимость мебели?':`Сколько стоят ${noun}?`,'Цена зависит от габаритов, конструкции, материалов, фурнитуры и наполнения. Начнём с ваших размеров и пожеланий, затем согласуем состав проекта и стоимость.'],['Можно начать без точных размеров?','Да. Для первого обсуждения подойдут приблизительные размеры или план помещения. Точные габариты проверим на замере, возможность и время выезда согласуем заранее.'],['Можно изменить модель из каталога?','Да. Подберём размеры под вашу комнату. Отделку, полки, ящики и другие детали можно изменить.'],['Сколько занимает изготовление?','Срок зависит от проекта, материалов и текущей загрузки. Конкретную дату и этапы согласуем до заказа и зафиксируем в договоре.'],['Как устроены доставка и установка?','Доставку и монтаж в Москве и Московской области согласуем для вашего заказа. Адрес, подъём, условия доступа и стоимость работ обсудим заранее.']].map(([q,a],i)=>`<details ${i===0?'open':''}><summary>${q}</summary><div>${a}</div></details>`).join('')}</div></section>`;
  }
  function help(){
    return `<section class="catalog-help"><div class="container"><div><h2>Рассчитать мебель по фото</h2><p>Пришлите фото понравившейся мебели, эскиз или план комнаты. Если знаете примерные размеры, укажите их в комментарии к заявке.</p></div><div class="catalog-help-actions">${fastInquiry('Рассчитать по фото','button button-primary')}<button class="button button-outline" data-form="measure">Бесплатный замер <span aria-hidden="true">↗</span></button></div></div></section>`;
  }
  function renderPage(category, prerender = false){
    selected = Object.hasOwn(sections, category) ? category : 'all';
    readFilters();
    const reviews = document.getElementById('catalog-reviews-template')?.innerHTML || '';
    return `${hero()}${nav()}${selected==='all'?overview():filtersMarkup(prerender)}${quizBanner()}${approach()}${reviews}${faq()}${help()}`;
  }
  function render(){
    const staticCategory = document.body.dataset.catalogCategory;
    const category = staticCategory || new URLSearchParams(location.search).get('category');
    selected = Object.hasOwn(sections, category) ? category : 'all';
    document.body.classList.add('catalog-page');
    if (document.getElementById('main').dataset.catalogStatic === selected) {
      readFilters();
      return null;
    }
    document.title=`${sections[selected]?.title||'Каталог мебели'} — ЯРГА`;
    document.querySelector('meta[name=description]')?.setAttribute('content',sections[selected]?.lead||'Кухни, шкафы, гардеробные и корпусная мебель Ярга на заказ в Москве и МО.');
    return renderPage(selected);
  }
  function observeMore(){
    if (!moreObserver) return;
    moreObserver.unobserve(moreButton);
    moreObserver.takeRecords();
    if (!moreButton.hidden) moreObserver.observe(moreButton);
  }
  function loadMore({ focusNew = false } = {}){
    if (moreButton.hidden) return;
    visibleCount += pageSize;
    refresh({ append: true, focusNew });
  }
  function refresh({ append = false, focusNew = false, keepMarkup = false } = {}){
    const grid=document.getElementById('solutions-grid');if(!grid)return;
    const items=current().filter(s=>Object.entries(filters).every(([key,value])=>!value||s[key]===value));
    if(sort==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    if (!append) visibleCount = pageSize;
    const before = append ? grid.children.length : 0;
    const result = items.slice(before, visibleCount);
    if (append) {
      grid.insertAdjacentHTML('beforeend', result.map(card).join(''));
      if (focusNew) grid.children[before]?.querySelector('.solution-picture')?.focus();
    } else if (!keepMarkup) {
      grid.innerHTML = result.length ? result.map(card).join('') : `<div class="catalog-empty"><h3>Модели не найдены</h3><p>Измените фильтры или сбросьте их, чтобы увидеть все модели раздела.</p><button class="button button-outline" data-catalog-reset>Сбросить фильтры</button></div>`;
    }
    const shown = Math.min(visibleCount, items.length);
    document.getElementById('catalog-result-count').textContent = shown < items.length
      ? `Показано ${shown} из ${items.length}`
      : `Найдено: ${items.length}`;
    moreButton.hidden = shown >= items.length;
    if (!moreButton.hidden) moreButton.textContent = `Показать ещё ${Math.min(pageSize, items.length - shown)}`;
    observeMore();
    if (append) return;
    document.querySelectorAll('[data-catalog-tag]').forEach(button=>button.setAttribute('aria-pressed',String(filters[button.dataset.field]===button.dataset.catalogTag)));
    document.querySelectorAll('[data-catalog-facet]').forEach(select=>select.value=filters[select.dataset.catalogFacet]);
    const active=Object.values(filters).some(Boolean);document.querySelectorAll('.catalog-reset').forEach(button=>button.hidden=!active);
    const url=new URL(location.href);for(const [key,value] of Object.entries(filters))value?url.searchParams.set(key,value):url.searchParams.delete(key);
    sort==='name'?url.searchParams.set('sort',sort):url.searchParams.delete('sort');if(location.protocol!=='file:')history.replaceState({},'',url);
  }

  function modelDetails(s, standalone = false){
    const section = sections[s.category];
    const heading = standalone ? 'h1' : 'h2';
    const quizAttrs = standalone ? `data-quiz="${s.category}"` : `data-solution-quote="${s.category}"`;
    const modelLink = !standalone && !wire() ? `<a class="text-button model-page-link" href="${modelHref(s.id)}">Открыть страницу модели <span aria-hidden="true">↗</span></a>` : '';
    const price = prices[s.id];
    const request = `<div class="model-request">${fastInquiry('Рассчитать по фото','button button-primary',s)}<button class="button button-outline" ${quizAttrs} data-quiz-model="${esc(s.id)}">Рассчитать без фото <span aria-hidden="true">↗</span></button></div>`;
    const summary = price && standalone ? `<p class="solution-price-amount model-price-summary">${priceAmount(price)}</p><a class="solution-price-link" href="${modelHref(s.id)}#solution-price-heading">Что входит в цену</a>` : '';
    return `<div class="solution-dialog-layout"><figure class="solution-dialog-image model-image"><img src="${image(s.image)}" alt="${esc(s.name)}" width="1448" height="1086" ${standalone?'fetchpriority="high"':''}><figcaption>Визуализация модели</figcaption></figure><div class="solution-dialog-copy"><p class="eyebrow">${section.name}${s.code?' · '+esc(s.code):''}</p><${heading} id="solution-title">${esc(s.name)}</${heading}><p>${esc(s.description)}</p>${summary}${standalone?request:''}<dl><div><dt>Стиль</dt><dd>${esc(s.style)}</dd></div><div><dt>Цветовая гамма</dt><dd>${esc(s.tone)}</dd></div><div><dt>${esc(section.typeLabel)}</dt><dd>${esc(s.type)}</dd></div></dl>${priceDetails(price,!standalone)}${window.YargaProjects?.relatedModel(s) ?? ''}${standalone?'':request}${modelLink}</div></div>`;
  }
  function renderModel(model){
    return `<nav class="model-breadcrumbs" aria-label="Хлебные крошки"><a href="index.html">Главная</a><span aria-hidden="true">›</span><a href="catalog.html">Каталог</a><span aria-hidden="true">›</span><a href="${categoryHref(model.category)}">${esc(sections[model.category].name)}</a></nav><article class="model-content" aria-labelledby="solution-title">${modelDetails(model, true)}</article><noscript><p class="model-contact">Для расчёта позвоните по телефону <a href="tel:+79803400340">+7 (980) 340-0-340</a>.</p></noscript>`;
  }
  function openSolution(id, showPrice){
    const s=solutions.find(item=>item.id===id);if(!s)return;
    previousFocus=document.activeElement;
    if(!detail){
      detail=document.createElement('dialog');detail.id='solution-dialog';detail.className='solution-dialog';detail.setAttribute('aria-labelledby','solution-title');document.getElementById('overlays').append(detail);
      detail.addEventListener('close',()=>{if(!document.querySelector('dialog[open]')){document.body.classList.remove('locked');previousFocus?.focus();}});
    }
    detail.innerHTML=`<button type="button" class="dialog-close" data-solution-close aria-label="Закрыть модель">×</button>${modelDetails(s)}`;
    closeMenus();detail.showModal();document.body.classList.add('locked');
    if(showPrice)detail.querySelector('.solution-pricing-details')?.focus();
  }
  function init(){
    if(document.body.dataset.page!=='catalog')return;
    document.body.classList.add('catalog-interactive');
    const directions = document.querySelector('.direction-nav');
    const activeDirection = directions.querySelector('[aria-current="page"]');
    if (activeDirection && directions.scrollWidth > directions.clientWidth) {
      const nav = directions.getBoundingClientRect();
      const link = activeDirection.getBoundingClientRect();
      if (link.left < nav.left || link.right > nav.right) {
        directions.scrollLeft += link.left - nav.left - (nav.width - link.width) / 2;
      }
    }
    moreButton = document.querySelector('[data-catalog-more]');
    if (moreButton) {
      if ('IntersectionObserver' in window) {
        moreObserver = new IntersectionObserver(entries => {
          if (entries.at(-1).isIntersecting && document.activeElement !== moreButton) loadMore();
        }, { rootMargin: '0px 0px 450px' });
        moreButton.addEventListener('blur', observeMore);
      }
      moreButton.addEventListener('click', () => loadMore({ focusNew: true }));
    }
    const keepMarkup = document.getElementById('main').dataset.catalogStatic === selected &&
      !Object.values(filters).some(Boolean) && sort === 'default';
    refresh({ keepMarkup });
    document.addEventListener('change',event=>{
      const facet=event.target.closest('[data-catalog-facet]');if(facet){filters[facet.dataset.catalogFacet]=facet.value;refresh();}
      if(event.target.matches('[data-catalog-sort]')){sort=event.target.value;refresh();}
    });
    document.addEventListener('click',event=>{
      const tag=event.target.closest('[data-catalog-tag]');if(tag){const field=tag.dataset.field;filters[field]=filters[field]===tag.dataset.catalogTag?'':tag.dataset.catalogTag;refresh();}
      const reset=event.target.closest('[data-catalog-reset]');
      if(reset){
        filters={style:'',tone:'',type:''};
        refresh();
        const firstFacet=document.querySelector('[data-catalog-facet]');
        const focusTarget=firstFacet.getClientRects().length ? firstFacet : document.querySelector('.catalog-filter-toggle');
        focusTarget.focus();
      }
      const toggle=event.target.closest('.catalog-filter-toggle');if(toggle){const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));document.querySelector('.catalog-toolbar').classList.toggle('filters-open',open);}
      const card=event.target.closest('[data-solution]');if(card)openSolution(card.dataset.solution,card.hasAttribute('data-solution-price'));
      if(event.target.closest('[data-solution-close]'))detail.close();
      const quote=event.target.closest('[data-solution-quote]');if(quote){detail.close();window.YargaQuiz.open(quote.dataset.solutionQuote, quote.dataset.quizModel);}
    });
  }
  window.YargaCatalog={render, renderPage, renderModel};document.addEventListener('DOMContentLoaded',init);
})();
