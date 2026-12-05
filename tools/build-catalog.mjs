import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const file = name => fileURLToPath(new URL('../' + name, import.meta.url));
const template = await readFile(file('tools/catalog-template.html'), 'utf8');
const reviews = template.match(/<template id="catalog-reviews-template">([\s\S]*?)<\/template>/)?.[1];
if (!reviews) throw new Error('В шаблоне каталога отсутствует блок отзывов');

const context = vm.createContext({
  window: {},
  document: {
    querySelector: () => null,
    getElementById: id => id === 'catalog-reviews-template' ? { innerHTML: reviews } : null,
    addEventListener: () => {},
  },
  location: { search: '' },
  URLSearchParams,
});
for (const name of ['catalog-data.js','catalog-pricing.js','client-projects.js','catalog.js']) {
  vm.runInContext(await readFile(file(name), 'utf8'), context, {filename:name});
}
const {sections, solutions} = context.window.YargaCatalogData;
const catalog = context.window.YargaCatalog;
const primaryDomain = 'https://yarga.gallery/';
const esc = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const sectionDescriptions = {
  kitchens: 'Кухни по вашим размерам в Москве и области. Сравните прямые, угловые кухни и модели с островом, посмотрите материалы фасадов и цены за погонный метр.',
  wardrobes: 'Шкафы на заказ в Москве и области. В каталоге есть встроенные и отдельно стоящие модели с разными фасадами, вариантами хранения и ориентировочными ценами.',
  dressing: 'Гардеробные на заказ в Москве и области. Посмотрите планировки для ниши или отдельной комнаты, варианты полок и ящиков и ориентировочные цены.',
  living: 'Мебель для гостиной на заказ в Москве и области. Посмотрите ТВ-зоны, тумбы, витрины и стеллажи. В карточках указаны материалы и ориентировочные цены.',
  hallways: 'Мебель для прихожей на заказ в Москве и области. В каталоге есть шкафы, тумбы и открытые системы хранения с описанием материалов и примерными ценами.',
  offices: 'Мебель для домашнего кабинета на заказ в Москве и области. Посмотрите рабочие столы, библиотеки и варианты хранения с описанием и ориентировочной ценой.',
};

function modelDescription(description) {
  const suffix = ' Смотрите базовую комплектацию и ориентировочную цену.';
  if (description.length + suffix.length < 115) {
    return description + ' Изготовим по вашим размерам. В карточке — состав базовой комплектации и ориентировочная цена.';
  }
  if (description.length > 127) {
    const firstSentence = description.match(/^.{42,127}?[.!?](?=\s|$)/)?.[0];
    return firstSentence === undefined
      ? description.slice(0, 149).replace(/\s+\S*$/, '') + '…'
      : (firstSentence.length + suffix.length > 159 ? firstSentence + ' Цена и комплектация.' : firstSentence + suffix);
  }
  return description + (description.length + suffix.length <= 159 ? suffix : ' Цена и комплектация.');
}

async function writePage({path,title,description,image,body,section,model}) {
  const ogImage = new URL('assets/' + image, primaryDomain).href;
  const canonical = new URL(path, primaryDomain).href;
  const trail = [['Главная', primaryDomain], ['Каталог', primaryDomain+'catalog.html']];
  if (section !== 'all') trail.push([sections[section].name, primaryDomain+'catalog-'+section+'.html']);
  if (model) trail.push([model.name, canonical]);
  const breadcrumbs = JSON.stringify({
    '@context':'https://schema.org', '@type':'BreadcrumbList',
    itemListElement:trail.map(([name,item],index)=>({'@type':'ListItem',position:index+1,name,item})),
  }).replace(/</g,'\\u003c');
  const metadata = [
    '<title>'+esc(title)+'</title>',
    '<link rel="canonical" href="'+canonical+'">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="ru_RU">',
    '<meta property="og:title" content="'+esc(title)+'">',
    '<meta property="og:description" content="'+esc(description)+'">',
    '<meta property="og:url" content="'+canonical+'">',
    '<meta property="og:image" content="'+ogImage+'">',
    '<script type="application/ld+json">'+breadcrumbs+'</script>',
  ].join('\n');
  let html = template
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="'+esc(description)+'">')
    .replace(/<title>[^<]+<\/title>/, metadata)
    .replace(/<script src="installation-data\.js[^"]*" defer><\/script>/, '')
    .replace('<body class="inner-page" data-page="catalog">', '<body class="inner-page '+(model?'model-page':'catalog-page')+'" data-page="'+(model?'model':'catalog')+'"'+(section!=='all'?' data-catalog-category="'+esc(section)+'"':'')+'>')
    .replace('<main id="main"></main>', model ? '<main id="main" class="container">'+body+'</main>' : '<main id="main" data-catalog-static="'+esc(section)+'">'+body+'</main>');
  if (model) {
    html = html.replace('<head><meta charset="UTF-8">','<head><meta charset="UTF-8"><base href="../">')
      .replace('href="#main"', 'href="'+path+'#main"')
      .replace(/<script src="pages\.js[^"]*" defer><\/script>/, '')
      .replace(/<template id="catalog-reviews-template">[\s\S]*?<\/template>/, '');
  }
  await writeFile(file(path), html.replace(/[ \t]+$/gm, ''), 'utf8');
}

await writePage({
  path: 'catalog.html', title: 'Каталог мебели на заказ в Москве и области — Ярга',
  description: 'Кухни, шкафы, гардеробные, мебель для гостиной, прихожей и кабинета. В каталоге есть визуализации и ориентировочные цены. Изготовим по вашим размерам.',
  image: 'hero-kitchen.webp', body: catalog.renderPage('all', true), section: 'all',
});

for (const [section, details] of Object.entries(sections)) {
  await writePage({
    path: 'catalog-'+section+'.html', title: details.title+' в Москве и области — Ярга',
    description: sectionDescriptions[section], image: details.image, body: catalog.renderPage(section, true), section,
  });
}

await mkdir(file('models'), {recursive:true});
const ids = new Set();
for (const model of solutions) {
  if (!/^[a-z0-9-]+$/.test(model.id) || ids.has(model.id) || !sections[model.category]) {
    throw new Error('Недопустимый или повторяющийся адрес модели: '+model.id);
  }
  ids.add(model.id);
  await writePage({
    path: 'models/'+model.id+'.html', title: model.name+' — Ярга',
    description: modelDescription(model.description),
    image: model.image, body: catalog.renderModel(model), section: model.category, model,
  });
}

console.log('Готовый HTML:', Object.keys(sections).length, 'разделов и', solutions.length, 'моделей.');
