// Read-only planning. Never prune a published version while a client might reference it.
function planPublication(pages, inventory) {
  const ids = new Set(inventory.map((row) => row.id));
  const missing = pages.filter((row) => !ids.has(row.id));
  const manifests = inventory.filter((row) => row.id.startsWith('manifest-')).length;
  const writes = missing.length;
  const reads = inventory.length + 2 * pages.length;
  // Conservative cap: catalog pages are ~345 KB, always under 512 KiB.
  const storageBound = (ids.size + writes) * 524288;
  if (pages.some((p) => Buffer.byteLength(p.payload) > 524288))
    throw Error('Catalog page exceeds storage budget');
  if (storageBound > 256 * 1024 * 1024 || reads > 2000 || writes > 500)
    throw Error('Catalog reserve exceeded');
  if (manifests >= 5 && writes) {
    // The first five manifests reference all 137 of their pages. Keep all
    // five intact and permit one successor only for that reviewed inventory.
    const reviewed = require('./reviewed-catalog.json');
    if (manifests !== reviewed.length || !reviewed.every((id) => ids.has(id)))
      throw Error('Review pinned catalog versions before adding a sixth snapshot or later');
  }
  return { reads, writes, storageBound, manifests };
}
module.exports = { planPublication };
