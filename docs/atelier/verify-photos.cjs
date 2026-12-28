// Run with Node.js from any directory. No network or external packages needed.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname, file))
const gallery = read('Food-gallery.html').toString()
const rows = JSON.parse(gallery.split('const foods=')[1].split('\n')[0])
const aliases = JSON.parse(gallery.split('const aliases=')[1].split('\n')[0])
const photos = require('./Food-photo-sources.json')
const sources = require('./Package-sources.json')
const packs = new Map(require('./Packaged-foods-India.json').map(p => [p.ref, p]))
const hashes = new Map(), groups = new Map(), identities = new Map()
let missing = 0
function digest(file) {
  if (!hashes.has(file)) {
    const bytes = read(file)
    assert.equal(bytes.readUInt16BE(0), 0xffd8, file)
    hashes.set(file, createHash('sha256').update(bytes).digest('hex'))
  }
  return hashes.get(file)
}
for (const [index, row] of rows.entries()) {
  const [id, name, catalog, ref, kind, asset] = row
  assert.equal(id, index)
  if (catalog === 'OFF') {
    const pack = packs.get(ref)
    assert.equal(pack.name, name)
    assert.equal(Boolean(pack.photo), Boolean(asset))
    if (pack.original) {
      assert(sources[ref])
      digest('Packages/' + ref + '.jpg')
    }
  }
  if (!asset) {
    assert.equal(kind, 'Photo needed')
    missing++
    continue
  }
  let original = asset, identity = asset
  if (catalog === 'OFF') {
    assert.equal(asset, 'Pack-cutouts/' + ref + '.svg')
    original = 'Packages/' + ref + '.jpg'
    identity = 'pack:' + (aliases[ref] || ref)
    const svg = read(asset).toString()
    assert(svg.includes('<clipPath id="mask">') && svg.includes('clip-path="url(#mask)"'), name)
    assert(svg.includes('href="data:image/jpeg;base64,' + read(original).toString('base64') + '"'), name)
  } else {
    const match = /^Food-photos\/(\d+)\.jpg$/.exec(asset)
    assert(match && photos[match[1]]?.source && photos[match[1]].license, name)
  }
  const hash = digest(original)
  if (!groups.has(hash)) groups.set(hash, [])
  groups.get(hash).push(row)
  if (identities.has(identity)) assert.equal(identities.get(identity), hash, name)
  identities.set(identity, hash)
}
assert.equal(identities.size, groups.size, 'Gallery grouping differs from actual photo bytes')
assert.equal(rows.filter(r => r[2] === 'OFF').length, packs.size)
const shared = [...groups].filter(([, entries]) => entries.length > 1)
const repeats = shared.reduce((total, [, entries]) => total + entries.length - 1, 0)
assert.equal(rows.length, missing + groups.size + repeats)
console.log({ entries: rows.length, missing, distinctPhotos: groups.size, sharedPhotos: shared.length,
  additionalUses: repeats, minimumNewPhotos: missing + repeats })
if (process.argv.includes('--report')) {
  const csv = value => '"' + String(value).replace(/^[=+@-]/,"'$&").replaceAll('"','""') + '"'
  const report = [['Index','Name','Catalogue','Reference','Photo','Entries using this JPEG','Photo SHA-256']]
  for (const [hash, entries] of shared) {
    for (const r of entries) report.push([...r.slice(0,4), r[5], entries.length, hash])
  }
  fs.writeFileSync(path.join(__dirname,'Shared-photos.csv'),'\uFEFF'+report.map(r => r.map(csv).join(',')).join('\r\n'))
}
