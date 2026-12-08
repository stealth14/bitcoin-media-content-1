import argparse
import difflib
import json
import pathlib
import re
from itertools import accumulate
import unicodedata
import wave

from generate_narration import HEADINGS, parse_voiceover, read_voiceovers

parser = argparse.ArgumentParser(description="Align captions and visual cues to finished narration.")
parser.add_argument("audio_directory", type=pathlib.Path)
parser.add_argument("guide", type=pathlib.Path)
args = parser.parse_args()
root = args.audio_directory
guide = args.guide.read_text(encoding="utf-8-sig")
passages = read_voiceovers(guide)
beat_phrases = [
    ["", "Desde el 4 de noviembre"],
    ["", "Antes de la reforma", "Esto implicaba", "La resolución actual",
     "Ahora tus activos digitales", "Las plataformas como Binance", "Ese es el cambio real",
     "Ahora se entera automáticamente", "La buena noticia", "Tu actividad antes del 2026"],
    [""],
]


def normalize(word):
    return "".join(c for c in unicodedata.normalize("NFD", word.casefold()) if c.isalnum())

result = []
for i, heading in enumerate(HEADINGS, 1):
    chunks, pause_lengths = parse_voiceover(passages[heading])
    text = " ".join(" ".join(chunk.split()) for chunk in chunks)
    stem = f"sv-001-voicestudio-scene-{i}-audio-first"
    with wave.open(str(root / f"{stem}.wav")) as wav:
        duration = wav.getnframes() / wav.getframerate()
    pause_file = root / f"{stem}.pauses.json"
    pauses = json.loads(pause_file.read_text(encoding="utf-8")) if pause_file.exists() else []
    word_breaks = list(accumulate(len(chunk.split()) for chunk in chunks[:-1]))
    measured_pauses = [(p["afterWord"], round((p["end"] - p["start"]) * 1000)) for p in pauses]
    if measured_pauses != list(zip(word_breaks, pause_lengths)):
        raise ValueError(f"{heading}: regenerate audio and pause metadata from this guide.")
    transcript = json.loads((root / f"{stem}.json").read_text(encoding="utf-8"))
    matches = list(re.finditer(r"\S+", text))
    tokens = [m[0] for m in matches]
    matcher = difflib.SequenceMatcher(None, list(map(normalize, tokens)),
        [normalize(entry["word"]) for entry in transcript], autojunk=False)
    timing = []
    for operation, a, b, c, d in matcher.get_opcodes():
        if operation == "equal":
            timing.extend((max(0.5, w["start"]), min(duration, w["end"])) for w in transcript[c:d])
            continue
        print(f"Scene {i} {operation}: {' '.join(tokens[a:b])!r} vs "
              f"{''.join(w['word'] for w in transcript[c:d])!r}")
        if a == b:
            continue
        start = max(0.5, transcript[c]["start"] if c < len(transcript) else duration)
        end = max(start, min(duration, transcript[d - 1]["end"])) if d > c else start
        step = (end - start) / (b - a)
        timing.extend((start + step * j, start + step * (j + 1)) for j in range(b - a))
    assert len(timing) == len(tokens)
    if pauses:
        beat_indices = [0, *word_breaks]
        cuts = [0, *(pause["end"] for pause in pauses)]
    else:
        beat_indices = [0] + [next(j for j, m in enumerate(matches) if m.start() == text.index(phrase))
                              for phrase in beat_phrases[i - 1][1:]]
        cuts = [0] + [timing[j][0] for j in beat_indices[1:]]
    if not all(a < b for a, b in zip(cuts, cuts[1:] + [duration])):
        raise ValueError(f"{heading}: visual cues must be in order within the scene.")
    captions = []
    pause_at = {p["afterWord"]: p for p in pauses}
    boundaries = sorted(set(beat_indices) | set(pause_at) | {len(tokens)})
    for a, b in zip(boundaries, boundaries[1:]):
        left = a
        for j in range(a, b):
            words = tokens[left:j + 1]
            if j + 1 == b or len(words) >= 6 or (len(words) >= 3 and words[-1].endswith((".", "?", "!", ":"))):
                start, end = timing[left][0], timing[j][1]
                if j + 1 < len(timing):
                    end = min(timing[j + 1][0], max(end, min(end + 0.15, start + 0.8)))
                if left in pause_at:
                    start = max(start, pause_at[left]["end"])
                if j + 1 in pause_at:
                    end = min(end, pause_at[j + 1]["start"])
                if end <= start:
                    raise ValueError(f"Unresolved caption timing for {words}")
                captions.append(dict(text=" ".join(words), start=round(start, 4), end=round(end, 4)))
                left = j + 1
    result.append(dict(file=f"{stem}.wav", duration=duration, cuts=cuts, captions=captions))
    print(f"Scene {i}: {duration:.6f}s, {matcher.ratio():.1%} token match, cuts {cuts}")
(root / "narration.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
