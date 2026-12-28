"""Decode the bundled athlete clips. Optional offline QA requires av and numpy.

This checks playback data and samples the moving figure without the title or
muscle inset. Red pixels cannot establish correct anatomy or technique.
"""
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
    with av.open(str(path)) as stream:
        track = stream.streams.video[0]
        frames = track.frames
        if frames < 8:
            raise ValueError(f"Missing frames in {path.name}")
        decoded = 0
        for index, frame in enumerate(stream.decode(video=0)):
            decoded += 1
            if index % (frames // 8):
                continue
            rgb = frame.to_ndarray(format="rgb24")
            height, width = rgb.shape[:2]
            crop = rgb[height // 10 : int(height * 0.83), width // 4 : 3 * width // 4]
            r, g, b = crop.transpose(2, 0, 1)
            red = max(red, int(((r > 135) & (g < 100) & (b < 115)).sum()))
            sample = crop[::4, ::4].astype("int16")
            samples.append(sample)
            digest.update(sample.tobytes())
    if decoded != frames:
        raise ValueError(f"Incomplete decode of {path.name}")
    delta = np.abs(np.array(samples) - samples[0]).mean(axis=(1, 2, 3)).max()
    return path.name, digest.hexdigest(), red, delta


def main():
    seen = {}
    problems = []
    paths = sorted(MOTION.glob("*.mp4"))
    if not paths:
        raise SystemExit("No clips found")
    with ThreadPoolExecutor(3) as pool:
        for name, signature, red, delta in pool.map(inspect, paths):
            if signature in seen:
                problems.append(f"{name} shares sampled frames with {seen[signature]}")
            seen[signature] = name
            if red < 10 or delta < 0.5:
                problems.append(f"{name} needs review (red pixels {red}, movement {delta:.2f})")
    print(f"Decoded {len(paths)} videos. Found {len(seen)} distinct motion samples.")
    if problems:
        raise SystemExit("\n".join(problems))


if __name__ == "__main__":
    main()
