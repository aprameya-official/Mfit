// Build a compact offline directory of listing leads. No calories are inferred from a title.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../src/nutrition');
const dir = process.argv[2];
if (!dir) throw new Error('Pass a directory of product sitemap JSON URL arrays and storeNames.ndjson');
const edible =
  /\b(atta|chana|besan|maida|ragi|jowar|bajra|millets?|rice|poha|sabudana|sooji|flour|dals?|lentils?|rajma|kabuli|masoor|chickpeas?|moong|toor|pulses|sattu|rajgira|semolina|quinoa|basmati|wheat|grains|nuts?|badam|kaju|raisins|almonds?|walnuts?|cashews?|pista|pistachios?|peanuts?|peanut butter|honey|jaggery|ghee|mustard oil|sunflower oil|olive oil|cooking oil|groundnut oil|vinegar|cooking salt|iodised salt|rock salt|sugar|spices?|masalas?|cumin|coriander|pepper|mirch|haldi|chilli|chilly|turmeric|garlic|ginger|pickles?|chutney|papad|pasta|spaghetti|noodles?|macaroni|sauces?|mayo|mayonnaise|seasoning|ketchup|paneer|curd|dahi|yogurt|yoghurt|cheese|butter|milk|lassi|milkshake|shakes?|shakes|buttermilk|chaas|ice cream|kulfi|dairy|cream cheese|tofu|eggs?|bread|buns?|loaf|breads?|cookies?|biscuits?|rusks?|wafers?|cakes?|muffins?|croissants?|puffs?|chocolates?|cocoa|vanilla extract|cand(y|ies)|toffee|gums?|jam|jelly|sweets?|rasgulla|barfi|laddoo|ladoos?|gulab jamun|mithai|halwa|namkeen|snacks?|chips?|crackers?|bhujia|sev|murukku|mixture|makhana|popcorn|granola|cereals?|oats?|cornflakes|muesli|breakfast|energy bar|protein bars?|whey|pepsi|sprite|cola|soda|juice|squash|syrup|drinks?|beverages?|coffee|tea|chai|mineral water|drinking water|smoothie|soup|fish|prawns?|seafood|shrimp|tuna|salmon|chicken|meat|mutton|pork|bacon|sausages?|kebabs?|tikka|nuggets?|biryani|curry|samosas?|parathas?|rotis?|chapati|dosa|idli|upma|momos?|rolls?|burgers?|fries|pizza|pav|salad|apples?|mango(es)?|bananas?|pineapple|papaya|oranges?|guava|kiwi|pomegranate|grapes|berries|blueberries|strawberries|avocado|fruit|tomatoes?|potatoes?|onions?|spinach|lettuce|cucumber|cauliflower|cabbage|capsicum|carrots?|broccoli|beetroot|vegetables?|peas|baby corn|sweet corn|mushrooms?|frozen foods?)\b/;
const unrelated =
  /\b(dog|cat|kitten|puppy|pets?|bird|pedigree|whiskas|drools|me o|wet wipes|shampoos?|face|beauty|skin care|hand wash|lotion|sunscreen|hair|shower|scrub|soaps?|bath|deodorant|conditioner|body|scent|perfume|fragrance|lip|moisturizer|cleaning|brush|toothpaste|baby care|diapers?|freshener|detergent|tissue|dishwash|dishwashing|sanitizer|cleaner|floor|utensil|plates?|apron|spoons?|foil|cooker|napkins?|storage|containers?|trays?|kettle|cookware|stainless|tiffin|cutter|ceramic|tea set|mugs?|cup set|lunch box|plastic|melamine|chopper|roller|strainer|juicer|tool|flask|non stick|knives|knife|steel|porcelain|glass set|bowl set|rack|decor|wick|candle|toy|battery|incense|agarbatti|eyeliner|cotton|air tight|airtight|diya|wall|paper|garbage|packaging|disposable|cutlery|equipment|machine|silicone|wooden|mould|pan|skincare|sheets?|roll on|eczema|rubber|towels?|balm|himalaya baby|fabric|serum|mouthwash|razor|cups|ladle|scissors|soapbar|nail|polish|bamboo|spray|haircare|dish wash|ceramics|shaving|wash|shaving|shave|floor|reusable|shaker|shaker bottle|racks|sipper|dinner set|glasses|bagasse|slicer|diffuser|massage|plant pot|mixer|tiles|floss|tumbler|tray|grater|napkin|handwash|saucer|vase|tin opener|jars|tea light|bottles|induction|tongs|makeup|grooming|lint|garden tools|scoop|razors|dispensers?|cutting|trash)\b/;
const { foodKey } = require('../src/nutrition/dedupe');
const linked = new Set(
  Object.values(require('../src/nutrition/marketMatches.json')).map((row) => row.url),
);
const candidates = fs
  .readFileSync(path.join(dir, 'storeNames.ndjson'), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line));
const seen = new Set();
const stores = candidates
  .sort(
    (a, b) => Number(linked.has(b[2])) - Number(linked.has(a[2])) || Number(!!b[3]) - Number(!!a[3]),
  )
  .filter(([, name, , , country = 'IN']) => {
    const id = country + foodKey({ name });
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
const data = { stores, BigBasket: [], Hyperpure: [] };

const productIds = new Set(
  stores.filter((x) => x[0] === 'BigBasket').map((x) => x[2].split('/pd/')[1].split('/')[0]),
);
let urls = 0;
for (const file of fs
  .readdirSync(dir)
  .filter((f) => /^(productsitemap\d+|sitemap-products-part-[\d-]+)\.xml\.json$/.test(f))
  .sort()) {
  for (const url of JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))) {
    urls++;
    const b = url.match(/^https:\/\/www\.bigbasket\.com\/pd\/(\d+)\/([a-z0-9-]+)\/?$/i);
    const h = url.match(/^https:\/\/www\.hyperpure\.com\/(in|ind\/[a-z-]+)\/([a-z0-9-]+)\/?$/i);
    if (!b && !h) continue;
    const [_, id, slug] = b || h;
    if (b && productIds.has(id)) continue;
    const name = slug.replace(/-/g, ' ').trim().toLowerCase();
    const key = 'IN' + foodKey({ name });
    if (
      seen.has(key) ||
      name.length < 3 ||
      name.length > 170 ||
      !edible.test(name) ||
      unrelated.test(name)
    )
      continue;
    seen.add(key);
    if (b) productIds.add(id);
    data[b ? 'BigBasket' : 'Hyperpure'].push([slug, id]);
  }
}
console.log({ urls, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])) });
fs.writeFileSync(
  path.join(root, 'indiaMarket.json'),
  JSON.stringify(data).replaceAll('],[', '],\n[') + '\n',
);
