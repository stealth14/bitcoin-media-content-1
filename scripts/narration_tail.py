"""Find the silent gap before a temporary spoken continuation."""
import re
import unicodedata

import numpy as np

CONTINUATION = "Prueba de micrófono."


def normalize(word):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", word.casefold()))


def trim_continuation(waveform, sample_rate, transcribe):
    # Whisper takes float32 PCM at 16 kHz. Interpolation here is for analysis
    # only. The trim below preserves the 24 kHz synthesis samples verbatim.
    analysis_positions = np.arange(round(len(waveform) * 16000 / sample_rate)) * sample_rate / 16000
    analysis = np.interp(analysis_positions, np.arange(len(waveform)), waveform).astype(np.float32)
    segments, _ = transcribe(analysis, language="es", word_timestamps=True, vad_filter=False)
    words = [word for segment in segments for word in segment.words]
    normalized = [normalize(word.word) for word in words]
    marker = [normalize(word) for word in CONTINUATION.split()]
    index = next((i for i in range(len(words) - len(marker), 0, -1)
                  if normalized[i:i + len(marker)] == marker), None)
    if index is None:
        raise ValueError("The temporary continuation could not be located.")

    # Whisper's final word end can precede the actual consonant. Search for
    # a genuinely quiet interval before the continuation and cut at a near-zero
    # sample inside it. Never apply a fade to spoken samples.
    half_window = round(sample_rate * .008)
    first = max(half_window, round((words[index - 1].end - .08) * sample_rate))
    last = min(len(waveform) - half_window, round((words[index].start - .012) * sample_rate))
    hop = round(sample_rate * .002)
    for center in range(last, first - 1, -hop):
        window = waveform[center - half_window:center + half_window]
        if np.sqrt(np.mean(window ** 2)) <= .002:
            nearby = waveform[center - hop:center + hop]
            cut = center - hop + int(np.argmin(np.abs(nearby)))
            return waveform[:cut]
    raise ValueError("No quiet gap was found before the temporary continuation.")
