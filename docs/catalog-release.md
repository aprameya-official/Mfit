# Market and motion checks

The client searches the bundled regional index. Firestore holds a versioned administrative snapshot. Search does not need a Firestore read per item. The country selector can include markets with no local products. A listing is evidence that an item was offered, and current stock needs a separate live check.

## Importing a batch

1. Review each feed's country, variant, pack quantity, photo and nutrition basis. Use an exact item page for nutrition. Preserve the original image URL. If the browser cannot decode it, move it to `sourceImage` and omit `image`. Omit uncertain labels. Preserve reviews for ambiguous quantities. The importer validates arithmetic but cannot establish that a vendor used the correct serving basis.
2. Run `node scripts/expand-market.cjs /path/to/checked.json`, then `node scripts/retail-images.cjs`. Review the resulting changes and run `npm test`. The three coverage counts represent candidates, active direct URLs, and products with both an active URL and a matching panel. Do not count app directory links as products.
3. Check billing, read/write and hosting usage before publishing. With authorized admin credentials run `node scripts/save-market.cjs`. The publisher compares immutable content IDs, verifies content before publishing the manifest, and limits its own operation and storage budget. The estimate covers catalog payloads only. Index overhead, user records and concurrent traffic need separate capacity checks.
4. In manifest v4, `world` contains individual listings. For `shared`, combine the common fields of each product with one entry in its `markets` array at a time. Keep the regional label, image and URL together. Read only the pages referenced by the chosen manifest. The publisher pauses before a sixth version, leaving older references intact. Never delete a page referenced by another manifest or prune user collections.
5. Export and test the web build, including a region with a serving-only label and a weighed portion. Check that the diary reflects only the confirmed amount.

## Athlete demos

The active video map is `src/data/athlete.js`. The design library contains additional unapproved motion studies. Keep them out of the binding map until reviewed. `tests/training.test.cjs` checks the catalog, unique file hashes, generated plan combinations and built-in programs. Distinct video files and successful decoding cannot establish correct equipment, joint angles, camera placement or movement. Check those against the exercise in motion before promoting an estimated clip.
