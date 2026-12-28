"""Decode the bundled athlete clips. Optional offline QA requires av and numpy.

The validator checks every frame for red in the athlete region, compares
eight motion samples, and estimates the size of the loop seam. Red pixels cannot establish correct anatomy or technique.
"""
import argparse
import csv
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path

import av
import numpy as np

MOTION = Path(__file__).resolve().parents[1] / "docs" / "atelier" / "Motion"


def inspect(path):
    digest = sha256()
    samples = []
    red = 0
    visibility = []
    transitions = []
    first = previous = None
    with av.open(str(path)) as stream:
        track = stream.streams.video[0]
        frames = track.frames
        if frames < 8:
            raise ValueError(f"Missing frames in {path.name}")
        decoded = 0
        for index, frame in enumerate(stream.decode(video=0)):
            decoded += 1
            rgb = frame.to_ndarray(format="rgb24")
            height, width = rgb.shape[:2]
            # Exclude the title, caption and fixed bottom-left anatomical inset.
            region = rgb[height // 10 : int(height * 0.83), width // 5 : int(width * 0.96)]
            r, g, b = region.transpose(2, 0, 1)
            visibility.append(int(((r > 135) & (g < 100) & (b < 115)).sum()))
            current = region[::5, ::5].astype("int16")
            if first is None:
                first = current
            else:
                transitions.append(float(np.abs(current - previous).mean()))
            previous = current
            if index % (frames // 8):
                continue
            crop = rgb[height // 10 : int(height * 0.83), width // 4 : 3 * width // 4]
            r, g, b = crop.transpose(2, 0, 1)
            red = max(red, int(((r > 135) & (g < 100) & (b < 115)).sum()))
            sample = crop[::4, ::4].astype("int16")
            samples.append(sample)
            digest.update(sample.tobytes())
    if decoded != frames:
        raise ValueError(f"Incomplete decode of {path.name}")
    delta = np.abs(np.array(samples) - samples[0]).mean(axis=(1, 2, 3)).max()
    seam = float(np.abs(first - previous).mean())
    typical = max(.01, float(np.percentile(transitions, 90)))
    return (path.name, digest.hexdigest(), red, delta, min(visibility),
            sum(v == 0 for v in visibility), decoded, round(seam / typical, 2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="Write per-video visibility and loop diagnostics")
    args = parser.parse_args()
    seen = {}
    results = []
    problems = []
    paths = sorted(MOTION.glob("*.mp4"))
    if not paths:
        raise SystemExit("No clips found")
    with ThreadPoolExecutor(3) as pool:
        for record in pool.map(inspect, paths):
            name, signature, red, delta, minimum, missing, decoded, seam = record
            results.append((name, decoded, minimum, missing, seam, round(float(delta), 3), signature))
            if signature in seen:
                problems.append(f"{name} shares sampled frames with {seen[signature]}")
            seen[signature] = name
            if red < 10 or delta < 0.5:
                problems.append(f"{name} needs review (red pixels {red}, movement {delta:.2f})")
    print(f"Decoded {len(paths)} videos. Found {len(seen)} distinct motion samples.")
    if args.csv:
        with args.csv.open("w", newline="", encoding="utf-8") as output:
            writer = csv.writer(output)
            writer.writerow(("File", "Decoded frames", "Min red pixels in athlete region",
                             "Frames without detected red", "Loop jump / p90 change",
                             "Peak sampled motion", "Central sample digest"))
            writer.writerows(results)
    print(f"Videos with frames missing detectable red: {sum(row[3] > 0 for row in results)}. "
          f"Videos with loop changes above 3x the p90 change: {sum(row[4] > 3 for row in results)}.")
    if problems:
        raise SystemExit("\n".join(problems))


if __name__ == "__main__":
    main()
