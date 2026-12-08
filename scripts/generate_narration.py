"""Generate scene WAVs from guide.md using Voice Studio's OmniVoice runtime."""
import argparse
import json
import re
from pathlib import Path

HEADINGS = ("THE HOOK", "THE PROBLEM", "THE SOLUTION")
PAUSE = re.compile(r"\[pause:\s*([1-9][0-9]*)ms\]", re.IGNORECASE)


def read_voiceovers(guide):
    sections = re.split(r"(?m)^## (THE HOOK|THE PROBLEM|THE SOLUTION)[ \t]*$", guide)
    voiceovers = {}
    for heading, section in zip(sections[1::2], sections[2::2]):
        match = re.search(r"(?ms)^- \*\*Voiceover:\*\*[ \t]*(.*?)(?=^- \*\*Main text:|\Z)", section)
        if not match or heading in voiceovers:
            raise ValueError(f"Missing Voiceover or duplicate heading in {heading}")
        voiceovers[heading] = match[1].strip()
    return voiceovers


def parse_voiceover(text):
    fields = PAUSE.split(text)
    chunks = [field.strip() for field in fields[::2]]
    if any(not chunk or re.search(r"\[\s*pause\b", chunk, re.IGNORECASE) for chunk in chunks):
        raise ValueError("Use [pause: 600ms] between two spoken passages.")
    return chunks, [int(field) for field in fields[1::2]]


def assemble(chunks, pauses, sample_rate):
    import numpy as np

    output = [np.zeros(sample_rate // 2, dtype=np.float32)]
    boundaries = []
    cursor = len(output[0])
    for index, chunk in enumerate(chunks):
        # Remove the model's edge padding only at scripted joins. Keep quiet
        # consonants by trimming at a low threshold and tapering the cut.
        active = np.flatnonzero(np.abs(chunk) >= 0.001)
        if not active.size or not np.isfinite(chunk).all():
            raise ValueError("OmniVoice returned invalid or silent speech.")
        start = active[0] if index else 0
        end = active[-1] + 1 if index < len(pauses) else len(chunk)
        speech = chunk[start:end].copy()
        ramp = min(sample_rate // 200, len(speech) // 2)
        if ramp and index:
            speech[:ramp] *= np.linspace(0, 1, ramp)
        if ramp and index < len(pauses):
            speech[-ramp:] *= np.linspace(1, 0, ramp)
        output.append(speech)
        cursor += len(speech)
        if index < len(pauses):
            silence = round(pauses[index] * sample_rate / 1000)
            boundaries.append({"start": cursor / sample_rate, "end": (cursor + silence) / sample_rate})
            output.append(np.zeros(silence, dtype=np.float32))
            cursor += silence
    return np.concatenate(output), boundaries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("guide", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("model", type=Path)
    parser.add_argument("reference_wav", type=Path)
    parser.add_argument("reference_text", type=Path)
    parser.add_argument("--seed", type=int, default=417)
    args = parser.parse_args()
    passages = read_voiceovers(args.guide.read_text(encoding="utf-8-sig"))
    scenes = [(i, *parse_voiceover(passages[heading]))
              for i, heading in enumerate(HEADINGS, 1) if passages.get(heading)]
    if not scenes:
        parser.error("The guide has no populated voiceovers.")

    import numpy as np
    import soundfile as sf
    import torch
    from omnivoice.models.omnivoice import OmniVoice

    torch.manual_seed(args.seed)
    model = OmniVoice.from_pretrained(str(args.model), device_map="cuda", dtype=torch.float16)
    reference = model.create_voice_clone_prompt(
        str(args.reference_wav), args.reference_text.read_text(encoding="utf-8-sig").strip()
    )
    if model.sampling_rate != 24000:
        raise ValueError(f"Expected 24 kHz audio, got {model.sampling_rate} Hz.")
    args.output.mkdir(parents=True, exist_ok=True)
    for index, chunks, pauses in scenes:
        signals = [
            np.asarray(model.generate(text=text, language="es", speed=1.0,
                                      voice_clone_prompt=reference)[0], dtype=np.float32).reshape(-1)
            for text in chunks
        ]
        audio, boundaries = assemble(signals, pauses, model.sampling_rate)
        words = 0
        for chunk, boundary in zip(chunks, boundaries):
            words += len(chunk.split())
            boundary["afterWord"] = words
        stem = args.output / f"sv-001-voicestudio-scene-{index}-audio-first"
        sf.write(stem.with_suffix(".wav"), audio, model.sampling_rate, subtype="PCM_16")
        stem.with_suffix(".pauses.json").write_text(json.dumps(boundaries, indent=2) + "\n", encoding="utf-8")
        print(f"{stem.name}: {len(audio) / model.sampling_rate:.6f} seconds", flush=True)


if __name__ == "__main__":
    main()
