"""Generate scene WAVs from guide.md using Voice Studio's OmniVoice runtime."""
import argparse
import json
from decimal import Decimal
import re
from pathlib import Path
from unittest.mock import patch

HEADINGS = ("THE HOOK", "THE PROBLEM", "THE SOLUTION")
PAUSE = re.compile(r"\[pause:\s*([0-9]+(?:\.[0-9]{1,3})?)(ms|s)\]", re.IGNORECASE)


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
    chunks = [field.strip() for field in fields[::3]]
    if any(not chunk or re.search(r"\[\s*pause\b", chunk, re.IGNORECASE) for chunk in chunks):
        raise ValueError("Use [pause: 600ms] between two spoken passages.")
    milliseconds = [Decimal(amount) * (1000 if unit.lower() == "s" else 1)
                    for amount, unit in zip(fields[1::3], fields[2::3], strict=True)]
    if any(value <= 0 or value != value.to_integral_value() for value in milliseconds):
        raise ValueError("A pause must be a positive whole number of milliseconds.")
    return chunks, [int(value) for value in milliseconds]


def assemble(chunks, pauses, sample_rate):
    import numpy as np

    output = [np.zeros(sample_rate // 2, dtype=np.float32)]
    boundaries = []
    cursor = len(output[0])
    for index, chunk in enumerate(chunks):
        if not np.isfinite(chunk).all() or not np.any(chunk):
            raise ValueError("OmniVoice returned invalid or silent speech.")
        # Preserve quiet consonants and every nonzero sample. Only trim
        # digital silence at scripted joins before inserting the exact pause.
        speech = chunk
        if index:
            speech = np.trim_zeros(speech, trim="f")
        if index < len(pauses):
            speech = np.trim_zeros(speech, trim="b")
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
    parser.add_argument("--whisper-model", type=Path, required=True)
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
    from omnivoice.models import omnivoice
    from faster_whisper import WhisperModel
    from narration_tail import CONTINUATION, trim_continuation

    torch.manual_seed(args.seed)
    model = omnivoice.OmniVoice.from_pretrained(str(args.model), device_map="cuda", dtype=torch.float16)
    reference = model.create_voice_clone_prompt(
        str(args.reference_wav), args.reference_text.read_text(encoding="utf-8-sig").strip()
    )
    if model.sampling_rate != 24000:
        raise ValueError(f"Expected 24 kHz audio, got {model.sampling_rate} Hz.")
    whisper = WhisperModel(str(args.whisper_model), device="cpu", compute_type="int8", cpu_threads=4)
    args.output.mkdir(parents=True, exist_ok=True)
    for index, chunks, pauses in scenes:
        # This runtime applies its edge fade even with postprocess_output off.
        # Bypass the helper for this synthesis call without changing the runtime.
        signals = []
        with patch.object(omnivoice, "fade_and_pad_audio", lambda audio, **_: audio):
            for part, text in enumerate(chunks, 1):
                prompt = text if text.endswith((".", "?", "!", "…")) else text + "."
                result = model.generate(text=f"{prompt} {CONTINUATION}", language="es", speed=1.0,
                                        postprocess_output=False, voice_clone_prompt=reference)[0]
                waveform = np.asarray(result, dtype=np.float32).reshape(-1)
                try:
                    signals.append(trim_continuation(waveform, model.sampling_rate, whisper.transcribe))
                except ValueError as error:
                    raise ValueError(f"Scene {index}, passage {part}: {error}") from error
                print(f"Scene {index}, passage {part}: speech tail preserved", flush=True)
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
