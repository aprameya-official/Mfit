const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const {
  marketSearch,
  labelFor,
  combineResults,
  regionalFoods,
} = require('../src/nutrition/marketIndex');
const { barcodeKey, displayFood, foodKey, uniqueFoods } = require('../src/nutrition/dedupe');
const { measuredFood } = require('../src/nutrition/searchModel');
const { checkOffer } = require('../src/nutrition/offer');
const { resolvePhoto } = require('../src/nutrition/retailPhoto');
const { byBarcode } = require('../src/nutrition/catalog');
const world = require('../src/nutrition/worldMarket.json');

test('same product across sources, spelling and metric units appears once without losing different variants', () => {
  const rows = [
    { name: 'Brand · Spicy crisps 0.2 kg', barcode: '8904004400731' },
    { name: 'Spicy crisps 200 g pouch', brand: 'Brand' },
    { name: 'Brand Spicy Chips', barcode: '08904004400731' },
    { name: 'Brand Spicy crisps', pack: 200, unit: 'g' },
    { name: 'Brand Spicy crisps', pack: 400, unit: 'g' },
    { name: 'Brand Plain crisps', pack: 200, unit: 'g' },
    { name: 'Brand Spicy crisps 2 x 100g' },
  ];
  assert.deepEqual(uniqueFoods(rows), [rows[0], ...rows.slice(4)]);
  assert.equal(foodKey({ name: 'Fruit 1,5L' }), foodKey({ name: 'Fruit 1500 ml' }));
  assert.notEqual(foodKey({ name: 'Fruit 1.5L' }), foodKey({ name: 'Fruit 15L' }));
  assert.notEqual(
    foodKey({ name: 'Dahi', variant: 'Mango' }),
    foodKey({ name: 'Dahi', variant: 'Plain' }),
  );
  assert.equal(
    displayFood({ name: 'BB Royal, BigBasket · Honey', brand: 'BB Royal, BigBasket' }).name,
    'BB Royal · Honey',
  );
});

test('Haldiram’s appears once per size across results and labels and has the correct 20 g portion', () => {
  const products = marketSearch('Haldiram’s Aloo Bhujia', 40, 'IN');
  const food = byBarcode('8904004400731');
  const { shelf, list } = combineResults(products, [food, food], 'IN');
  assert.equal(list.length, 0);
  assert.equal(shelf.filter((x) => /\b200\s*g/i.test(x.name)).length, 1);
  assert.ok(shelf.some((x) => /400 g/i.test(x.name)));
  const item = shelf.find((x) => x.barcode === food.barcode);
  assert.equal(labelFor(item, 'IN', { barcode: '8901262178679' }), undefined);
  assert.equal(labelFor(item, 'CA'), undefined);
  const serving = measuredFood(labelFor(item, 'IN'), 0.2);
  assert.equal(Math.round(serving.calories), 114);
  assert.equal(Math.round(serving.protein * 10), 18);
  assert.equal(Math.round(serving.carbs * 10), 95);
  assert.equal(Math.round(serving.fat * 10), 75);
  assert.equal(marketSearch(food.barcode, 8, 'CA').length, 0);
  assert.ok(byBarcode('8906135191465').needsReview);
  assert.equal(labelFor({ barcode: '8906135191465' }, 'IN'), undefined);
});

test('all country directories are distinct by normalized product and barcode and no store title leaks', () => {
  const countries = Object.keys(require('../src/utils/regions.json'));
  assert.equal(countries.length, 250);
  for (const country of countries) {
    const rows = regionalFoods(country);
    assert.equal(uniqueFoods(rows).length, rows.length, country);
    const cards = marketSearch('', rows.length, country);
    assert.equal(cards.length, rows.length, country);
    assert.ok(
      cards.every(
        (item) =>
          !/(?:wolt|bigbasket|walmart|zepto|blinkit|hyperpure|instamart|swiggy|flipkart)/i.test(
            item.name,
          ),
      ),
    );
    for (const item of rows.filter((x) => x.label)) {
      assert.ok(labelFor(item, country));
      assert.equal(barcodeKey(item.barcode), barcodeKey(labelFor(item, country).barcode));
    }
  }
});

test('live stock and image recovery require the exact variant and country', async () => {
  const item = world.IN.find((x) => x.shop === 'Brand' && x.barcode && x.image);
  const variant = new URL(item.url).searchParams.get('variant');
  const image = 'https://cdn.shopify.com/s/files/1/selected.jpg';
  const request = async (url) => {
    if (url.includes('/market/')) return { ok: true, json: async () => ({}) };
    assert.equal(url, item.url.split('?')[0] + '.js');
    return {
      ok: true,
      json: async () => ({
        variants: [
          { id: 'other', available: true },
          { id: variant, available: false, barcode: item.barcode, featured_image: { src: image } },
        ],
      }),
    };
  };
  assert.deepEqual(await checkOffer(item, 'NZ', undefined, request), {});
  assert.deepEqual(await checkOffer(item, 'IN', undefined, request), {
    barcode: item.barcode,
    available: false,
    image,
  });
  assert.deepEqual(await checkOffer({ ...item, barcode: '8904004400731' }, 'IN', undefined, request), {
    mismatch: true,
  });
  assert.equal(await resolvePhoto(item, request), image);
  assert.deepEqual(await checkOffer(item, 'IN', undefined, async () => ({ ok: false })), {});
});

test('all sitemap leads are distinct from the main Indian directory', () => {
  const data = require('../src/nutrition/indiaMarket.json');
  const seen = new Set(regionalFoods('IN').map(foodKey));
  for (const group of [data.BigBasket, data.Hyperpure]) {
    for (const [slug] of group) {
      const id = foodKey({ name: slug.replace(/-pr-\d+$/, '').replace(/-/g, ' ') });
      assert.ok(!seen.has(id), slug);
      seen.add(id);
    }
  }
});

test('a category page never shares a label between unrelated drinks', () => {
  const items = regionalFoods('IN');
  const milk = items.find((row) => row.name === 'Amul Camel Milk 200 ml');
  assert.ok(milk.barcode);
  const others = items.filter((row) => row.url === milk.url && row !== milk);
  assert.ok(others.length > 0);
  assert.ok(others.every((row) => row.barcode !== milk.barcode));
});

test('country totals count listings separately from displayable photos and paired labels', () => {
  const coverage = require('../src/nutrition/marketCoverage.json');
  const india = require('../src/nutrition/indiaMarket.json');
  const exact = require('../src/nutrition/marketMatches.json');
  assert.deepEqual(
    Object.keys(coverage).sort(),
    Object.keys(require('../src/utils/regions.json')).sort(),
  );
  for (const [country, counts] of Object.entries(coverage)) {
    const rows = regionalFoods(country);
    assert.equal(
      counts.products,
      rows.length + (country === 'IN' ? india.BigBasket.length + india.Hyperpure.length : 0),
      country,
    );
    assert.equal(counts.images, rows.filter((x) => x.image).length, country);
    assert.equal(
      counts.matched,
      rows.filter((x) => x.image && x.label).length +
        (country === 'IN' ? Object.keys(exact).length : 0),
      country,
    );
  }
});

test('each new listing resolves its own image by market and keeps merchant data out of logged food', () => {
  const { listingPhoto } = require('../src/nutrition/listingPhoto');
  const ids = new Set();
  for (const [country, rows] of Object.entries(world)) {
    const pages = new Set(),
      photos = new Set();
    for (const item of rows.filter((x) => x.marketId)) {
      assert.ok(!ids.has(item.marketId) && !pages.has(item.url));
      ids.add(item.marketId);
      pages.add(item.url);
      if (item.image) {
        const key = item.image.split('?')[0];
        assert.ok(!photos.has(key));
        photos.add(key);
      }
      const food = labelFor(item, country);
      if (item.needsReview) {
        assert.equal(food, undefined);
        continue;
      }
      if (!item.label) continue;
      assert.equal(labelFor(item, country === 'IN' ? 'US' : 'IN'), undefined);
      for (const key of ['url', 'shop', 'sourceImage', 'nutritionUrl', 'available'])
        assert.ok(!(key in food));
      assert.equal(listingPhoto(food)?.image, item.image);
      const combined = combineResults([item, item], [food], country);
      assert.equal(combined.shelf.length + combined.list.length, 1);
    }
  }
  assert.ok(world.AR.some((x) => x.needsReview));
});

test('regional portions scale from the correct label basis and keep menu sizes separate', () => {
  const select = (q, c) => labelFor(marketSearch(q, 8, c)[0], c);
  const burger = select('Big Mac', 'OM');
  assert.equal(burger.portion, 216);
  const full = measuredFood(burger, burger.portion / 100);
  assert.deepEqual(
    [full.calories, full.protein, full.carbs, full.fat].map(Math.round),
    [560, 25, 48, 30],
  );
  const share = select('Cheese Melt Dippers - Sharebox', 'GB');
  assert.equal(share.unitOnly, true);
  assert.equal(measuredFood(share, 0.5).calories, 472.5);
  assert.equal(measuredFood(share, 0.5).amount, undefined);
  assert.equal(measuredFood(select('Plain White Flour', 'MV'), 0.5).calories, 174);
});

test('regional menu matching rejects a different variant, market or incomplete facts', () => {
  const label = require('../scripts/menu-label.cjs');
  const tile = {
    country: 'OM',
    name: 'Example',
    id: '1',
    url: 'https://www.mcdonalds.com/om/en-om/menu/example.html',
    nutritionUrl: 'https://www.mcdonalds.com/dnaapp/itemDetails?country=OM&item=1',
  };
  const details = {
    item_id: 1,
    item_name: tile.name,
    nutrient_facts: {
      nutrient: Object.entries({ protein: 10, carbohydrate: 20, fat: 10, energy_kcal: 210 }).map(
        ([nutrient_name_id, value]) => ({
          nutrient_name_id,
          value,
          uom: nutrient_name_id === 'energy_kcal' ? 'kcal' : 'g',
        }),
      ),
    },
  };
  assert.equal(label(tile, details).calories, 210);
  assert.equal(label({ ...tile, country: 'US' }, details), undefined);
  assert.equal(label(tile, { ...details, item_id: 2 }), undefined);
  assert.equal(label(tile, { ...details, item_name: 'Example large' }), undefined);
  details.nutrient_facts.nutrient.shift();
  assert.equal(label(tile, details), undefined);
});

test('market storage groups true equivalents while retaining country-specific photos and labels', () => {
  const { groupMarkets } = require('../scripts/market-groups.cjs');
  const first = {
    name: 'Test food 100g',
    quantity: '100 g',
    barcode: '8904004400731',
    label: { calories: 411 },
    image: 'a',
  };
  const second = { ...first, label: { calories: 433 }, image: 'b' };
  const { world, shared } = groupMarkets({
    IN: [first],
    US: [second],
    GB: [{ ...first, variant: 'chilli' }],
    CA: [{ ...first, quantity: '200g' }],
  });
  assert.equal(shared.length, 1);
  assert.equal(world.length, 2);
  assert.deepEqual(
    shared[0].markets.map((x) => [x.country, x.image, x.label.calories]),
    [
      ['IN', 'a', 411],
      ['US', 'b', 433],
    ],
  );
  const saved = groupMarkets(require('../src/nutrition/worldMarket.json'));
  for (const group of saved.shared) {
    const { markets, ...common } = group;
    for (const { country, ...fields } of markets) {
      const match = require('../src/nutrition/worldMarket.json')[country].find(
        (r) => r.url === fields.url,
      );
      assert.deepEqual(JSON.parse(JSON.stringify({ ...common, ...fields })), match);
    }
  }
});
test('publication reserves capacity, refuses excess versions, and remains idempotent', () => {
  const { planPublication } = require('../scripts/market-budget.cjs');
  const inventory = Array.from({ length: 5 }, (_, i) => ({ id: 'manifest-' + i }));
  assert.equal(planPublication([{ id: 'manifest-4', payload: '{}' }], inventory).writes, 0);
  assert.throws(() => planPublication([{ id: 'manifest-5', payload: '{}' }], inventory), /sixth/);
  assert.throws(() => planPublication([{ id: 'world', payload: 'x'.repeat(524289) }], []), /page/);
});
test('local search cache isolates countries and protects the result list from mutations', () => {
  const rows = marketSearch('Torre di San Marino', 8, 'SM');
  assert.ok(rows.length);
  rows.pop();
  assert.ok(marketSearch('Torre di San Marino', 8, 'SM').length);
  assert.equal(marketSearch('Torre di San Marino', 8, 'JP').length, 0);
});

test('regional packs retain a 100 g basis and scale all four label values independently', () => {
  const matches = marketSearch('Haricot Mungo Bio', 16, 'MQ');
  assert.equal(matches.length, 1);
  const item = matches[0];
  assert.match(item.image, /^https:\/\//);
  assert.equal(labelFor(item, 'FR'), undefined);
  const food = labelFor(item, 'MQ');
  assert.deepEqual(food.servings, [{ label: 'Full pack', amount: 500 }]);
  const half = measuredFood(food, 0.5);
  assert.deepEqual([half.amount, half.calories, half.protein, half.carbs, half.fat], [50, 157, 10, 22, 1.2]);
  for (const quantity of ['500 ml', '4 x 500g', '3 pieces', '0g']) {
    assert.deepEqual(labelFor({ ...item, quantity }, 'MQ').servings, []);
  }
  assert.equal(labelFor({ ...item, quantity: '0.5 kg' }, 'MQ').servings[0].amount, 500);
  assert.equal(labelFor(marketSearch('Biltong', 1, 'NA')[0], 'NA'), undefined);
});

test('only the reviewed pinned manifests can accept a successor without pruning', () => {
  const { planPublication } = require('../scripts/market-budget.cjs');
  const reviewed = require('../scripts/reviewed-catalog.json').map((id) => ({ id }));
  const next = { id: 'manifest-next', payload: '{}' };
  assert.equal(planPublication([next], reviewed).writes, 1);
  assert.throws(() => planPublication([next], reviewed.concat({ id: 'manifest-new' })), /Review/);
  assert.equal(planPublication([next], reviewed.concat(next)).writes, 0);
});

test('a held listing can recover a new photo only through its own indexed URL and origin', async () => {
  const { resolvePhoto, trusted } = require('../src/nutrition/retailPhoto');
  const { photoKey } = require('../src/nutrition/photoKey');
  const original = 'https://images.example.org/pack-1.jpg';
  const newer = 'https://images.example.org/updated-1.jpg';
  const item = {
    name: 'Example 125 g',
    marketId: 'recovered-product-1',
    sourceImage: original,
    url: 'https://shop.example.org/item/1',
  };
  const request = async () => ({ ok: true, json: async () => ({ [photoKey(item)]: newer }) });
  assert.equal(trusted(item, original), false);
  assert.equal(trusted(item, 'https://wrong.example.org/updated-1.jpg'), false);
  assert.equal(await resolvePhoto(item, request), newer);
  assert.equal(await resolvePhoto({ ...item, marketId: 'different-size' }, request), undefined);
});

test('regional barcode results keep the exact photo and scale printed servings without duplicates', () => {
  const { listingPhoto } = require('../src/nutrition/listingPhoto');
  for (const [code, grams, expected] of [
    ['027000485583', 40, [130, 4, 29, 1.5]],
    ['013000006057', 17, [20, 0, 5, 0]],
    ['051500247051', 33, [190, 7, 8, 16]],
  ]) {
    const results = marketSearch('00' + code, 8, 'AI');
    assert.equal(results.length, 1);
    const food = labelFor(results[0], 'AI');
    assert.equal(food.portion, grams);
    const serving = measuredFood(food, grams / 100);
    assert.deepEqual(['calories','protein','carbs','fat'].map(k => serving[k]), expected);
    assert.ok(results[0].image);
    assert.equal(listingPhoto(food)?.image, results[0].image);
    assert.equal(listingPhoto({ ...food, market: 'CC' }), undefined);
    assert.equal(labelFor(results[0], 'CC'), undefined);
  }
});

test('sample-only cake imagery stays withheld and older matched labels retain the right regional photo', () => {
  const { listingPhoto } = require('../src/nutrition/listingPhoto');
  const rows = marketSearch('chocolate', 8, 'KI');
  assert.equal(rows.length, 2);
  assert.ok(rows.every(r => !r.image && r.photoStatus === 'sample-only'));
  const old = world.IN.find(r => r.label && r.image && r.barcode && !r.marketId);
  assert.equal(listingPhoto(labelFor(old, 'IN')).image, old.image);
  assert.equal(labelFor(old, 'AI'), undefined);
});

test('a weighed multipack offers both quantities and never converts fluid ounces to grams', () => {
  const item = marketSearch('051500247051', 1, 'AI')[0];
  const choices = quantity => labelFor({ ...item, name: 'Product ' + quantity, quantity }, 'AI').servings.slice(1);
  assert.deepEqual(choices(item.quantity), [
    { label: 'One of 2', amount: 1360.78 },
    { label: 'Full pack', amount: 2721.55 },
  ]);
  assert.deepEqual(choices('2 × 125 g').map(s => s.amount), [125, 250]);
  for (const q of ['40 fl oz','250 ml','2 pieces','0 x 40 oz','12 x 0 g'])
    assert.deepEqual(choices(q), []);
});

test('repeating an image import keeps the label only for the same regional product and pack', (t) => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'mfit-market-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const copy = (file, value) => {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (value === undefined) fs.copyFileSync(path.join(__dirname, '..', file), dest);
    else fs.writeFileSync(dest, JSON.stringify(value));
  };
  for (const file of ['scripts/expand-market.cjs', 'backend/product.js', 'src/nutrition/dedupe.js'])
    copy(file);
  const product = world.AI.find(x => x.barcode === '051500247051');
  copy('src/nutrition/worldMarket.json', { AI: [product] });
  copy('src/nutrition/marketCoverage.json', { AI: {} });
  copy('src/nutrition/indiaMarket.json', { stores: [] });
  copy('src/nutrition/marketMatches.json', {});
  const update = (quantity) => {
    copy('batch.json', [{ ...product, label: undefined, country: 'AI', quantity }]);
    require('node:child_process').execFileSync(process.execPath,
      ['scripts/expand-market.cjs', 'batch.json'], { cwd: root });
    const rows = JSON.parse(fs.readFileSync(path.join(root, 'src/nutrition/worldMarket.json'))).AI;
    assert.equal(rows.length, 1);
    return rows[0];
  };
  assert.deepEqual(update(product.quantity).label, product.label);
  assert.equal(update('4 x 48 oz').label, undefined);
});

test('a photo upgrade keeps Indian pack sizes distinct without inferring a label', () => {
  const rows = marketSearch('Ramdev red gold kashmiri', 12, 'IN');
  const packs = rows.filter((r) => r.shop === 'Hyperpure' && /500 gm|1 Kg/i.test(r.name));
  assert.equal(packs.length, 2);
  assert.equal(new Set(packs.map((p) => p.image)).size, 2);
  for (const row of packs) {
    assert.match(row.image, /^https:\/\/assets\.hyperpure\.com\//);
    assert.equal(labelFor(row, 'IN'), undefined);
  }
});

test('image recovery rejects a related product, substituted size or generic page image', () => {
  const { parsePhoto } = require('../src/nutrition/retailPhoto');
  const slug = 'brand-almonds-500-gm-pr-123';
  const url = 'https://www.hyperpure.com/in/' + slug;
  const image = 'https://assets.hyperpure.com/data/images/products/123.jpg';
  const entry = { Name: 'Brand almonds 500 g', Slug: slug, ImagePath: image };
  const other = { Name: 'Brand almonds 1 kg', Slug: 'brand-almonds-1-kg', ImagePath: image };
  const html = (product) => {
    const catalog = { productsById: { other, product } };
    const data = JSON.stringify({ props: { pageProps: { initialState: { catalog } } } });
    return '<meta property="og:image" content="' + image + '"><script id="__NEXT_DATA__">' +
      data + '</script>';
  };
  assert.equal(parsePhoto(html(entry), url), image);
  assert.equal(parsePhoto(html(other), url), undefined);
  assert.equal(parsePhoto(html({ ...other, Slug: slug }), url), undefined);
  assert.equal(parsePhoto(html({ ...entry, ImagePath: image + '?token=bad' }), url), undefined);
});

test('Spanish kefir nutrition is per 100 g and the full pot is 175 g', () => {
  const [row] = marketSearch('Kéfir natural sabor suave coco mango', 3, 'ES');
  const label = labelFor(row, 'ES');
  assert.equal(labelFor(row, 'IN'), undefined);
  assert.equal(label.servings.find((s) => s.label === 'Full pack').amount, 175);
  assert.deepEqual(label.per100, { calories: 134, protein: 5, carbs: 9.4, fat: 8.2 });
  assert.equal(Math.round(measuredFood(label, 1.75).calories), 235);
});
