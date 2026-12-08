"""Write word timestamps for finished scene WAVs with faster-whisper."""
import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio_directory", type=Path)
    parser.add_argument("model", type=Path)
    args = parser.parse_args()
    tracks = sorted(args.audio_directory.glob("sv-001-voicestudio-scene-*-audio-first.wav"))
    if not tracks:
        parser.error("No scene WAVs found.")

    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio

    model = WhisperModel(str(args.model), device="cpu", compute_type="int8", cpu_threads=4)
    for track in tracks:
        pause_file = track.with_suffix(".pauses.json")
        pauses = json.loads(pause_file.read_text(encoding="utf-8")) if pause_file.exists() else []
        if pauses:
            # Decode passages independently so short speech after a long pause
            # is recognized, then return timestamps on the full WAV timeline.
            sample_rate = 16000
            waveform = decode_audio(str(track), sampling_rate=sample_rate)
            starts = [0] + [round(pause["end"] * sample_rate) for pause in pauses]
            ends = [round(pause["start"] * sample_rate) for pause in pauses] + [len(waveform)]
            passages = [(waveform[start:end], start / sample_rate) for start, end in zip(starts, ends)]
        else:
            passages = [(str(track), 0)]
        words = []
        for audio, offset in passages:
            segments, _ = model.transcribe(
                audio, language="es", word_timestamps=True, vad_filter=not pauses
            )
            words.extend({"word": word.word, "start": offset + word.start, "end": offset + word.end}
                         for segment in segments for word in segment.words)
        track.with_suffix(".json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
        print(f"{track.name}: {len(words)} words", flush=True)


if __name__ == "__main__":
    main()
