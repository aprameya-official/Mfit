# MFIT Atelier

Open [My week](Planner.html) to generate a plan, swap meals or exercises, and track progress. The planner runs locally and supports guest use. Choose **Account** and use the same verified MFIT email on each device to sync goals, preferences, applied plans, swaps, set logs and diary entries. Only import guest data that belongs to you. Wait for **Synced** before clearing browser data.

This design gallery includes sample figures and illustrative screens. The native Expo project at the repository root uses the same authentication service. Its data model is separate from the Flow planner. See [planner setup and tests](../../scripts/atelier/README.md).

Open [MFIT.html](MFIT.html) locally after cloning the repository. For a localhost preview, run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory and visit http://127.0.0.1:8080/MFIT.html. Keep the media folders alongside the HTML files.

- [Food gallery](Food-gallery.html) lists images and missing previews. Some preparations share a reference photo.
- [Image audit](Food-image-audit.csv) lists the displayed asset for each entry. [Missing previews](Photos-needed.csv) lists the outstanding items.
- [Motion library](Motion.html) contains illustrative movement demos. Estimated motions have not been validated for technique.

See [coverage and limitations](Readme.txt), [food data](Food-sources.txt), [photo credits](Photo-credits.html), [package sources](Package-sources.json), [atlas attribution](Atlas-attribution.md) and [additional credits](Credits.txt) for sources and terms.

The gallery defaults to one listing per distinct JPEG. The variation menu opens each matching food record. [New and replaced photos](Updated-photos.csv) lists changes in this batch. [Shared references](Shared-photos.csv) groups all repeated photos by SHA-256 of the original JPEG, including photos embedded in different SVG files. Run `node verify-photos.cjs --report` to validate paths, credits and original bytes and refresh this report. These checks cannot detect all visually similar pictures or verify recipes.
