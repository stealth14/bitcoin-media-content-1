# Video production workflow

Keep the assigned code as the folder and package name. Record the editorial title, format, audience language, and voice settings in the video guide. Keep scene components independently editable and derive motion from the frame.

## Narration sets the timeline

Generate and approve the narration before setting scene lengths, animation cues, transitions, or caption timings. Every new take can change the pacing. Measure the selected WAVs and rebuild the timeline from those measurements. Keep playback at 1x. Leave stretching, pitch shifts, extra holds, music, and effects out of the narration assembly.

1. Copy the exact populated Voiceover passages from the [video guide](guide.md), including their punctuation. Keep one continuous passage per scene by default. Use [pause: 600ms] between spoken phrases when the script calls for a timed pause. Use the declared language, model, voice reference or preset, uniform synthesis rate, and pitch. Keep the source mapping in [references.md](references.md).
2. Generate a WAV per scene in the local worktree outside OneDrive. For sv-001, use the installed Voice Studio OmniVoice runtime and the existing synthetic voice reference with the original Hook text as its reference transcript. The original sv-001 Voice Studio scene 1 WAV contains that synthetic reference after its first 12,000 samples. The selected take used seed 417. Set language to Spanish, speed to 1.0 and pitch to its native setting. Leave target duration unset. Export mono PCM WAV at 24 kHz. Add exactly 12,000 silent samples at the start of each scene once.
3. Check each take for script omissions, repeats, or unclear pronunciation. Measure the exact sample count divided by sample rate from each selected WAV and record its duration, including the lead-in, in the guide. Record the chosen voice reference, synthesis settings, and take or seed. A new generation can produce different timings.
4. Run Spanish word transcription on each selected WAV, including the lead-in. The current draft uses faster-whisper large-v3-turbo with word timestamps. Match transcript timestamps to the approved text, review mismatches, and correct timing against the audio where recognition is uncertain. Build caption phrases from the approved wording. Use the same timestamps for the spoken phrases that trigger each visual cut.
5. Update src/narration.json with each WAV name, exact duration, scene-relative visual cuts, and caption text/start/end. Round the scene duration up to frames for Remotion. Use scripts/Join-PreviewNarration.ps1 with the worktree's public/narration directory and the local FFmpeg executable. The script adds only the sub-frame padding needed for each scene to start on a frame boundary. Store the assembled file as public/narration/sv-001-audio-first.wav for this composition.
6. Run npm run lint and npm run build in the local worktree. Review the selected audio, the opening, cue changes, captions, scene transitions, and final frame. Verify the 500 ms lead-in, the exact text, and 1x playback. Export the video when requested. Keep generated audio and renders out of Git.

## Scripted pauses

Put a cue between complete spoken phrases, for example:

    - **Voiceover:** La resolución actual cambia todo por completo. [pause: 600ms] Ahora, tus activos digitales…

Use a positive duration such as [pause: 800ms], [pause: 1s] or [pause: 1.25s]. Durations resolve to whole milliseconds. Leading, trailing and consecutive cues are invalid. The duration is the silent interval at the join, replacing the model's padding there. OmniVoice receives each spoken passage separately with the same reference, language and rate. The 500 ms scene lead-in applies once per scene. A scene without cues uses one synthesis call.

## Voice Studio narration without clipped endings

Use scripts/generate_narration.py as the production entry point. Launch it with the Python interpreter from the installed Voice Studio OmniVoice runtime. On this Windows setup that interpreter is normally under %APPDATA%\VoiceStudio\runtime\project\.venv\Scripts\python.exe. Use the installed local snapshots of k2-fsa/OmniVoice and the faster-whisper large-v3-turbo model, the approved synthetic reference WAV, and the exact UTF-8 transcript of that WAV. Keep Spanish, synthesis speed 1.0, native pitch, and seed 417 for the current edition unless the video guide records an approved change.

For sv-001, recover the synthetic voice reference from the [original scene 1 WAV](https://chatgpt.com/library?file_id=libfile_dc96a6d48c60819183b5d74e95c63a9a&account_id=personal) by removing its first 12,000 samples at 24 kHz. Use this original transcript even when the current Hook in guide.md differs.

    ¿Tienes bitcoin en Binance? Desde el 4 de noviembre, Ecuador amplió el reglamento. Si compraste bitcoin y lo dejaste en Binance, ¿podría el SRI saber cuánto tienes? ¿Tendrías que hacer algún trámite?

1. Synthesize each pause-delimited passage with a temporary spoken continuation, “Prueba de micrófono.” The continuation gives the model room to finish the preceding word instead of ending generation on its final consonant. For a scene with no pause markers, use this process once for the entire scene.
2. Disable OmniVoice's output silence trimming and bypass its unconditional edge-fade helper for synthesis. Changing only the postprocess_output flag leaves the runtime's edge fade active. Keep the reference-based gain and preserve the synthesized speech samples. Leave fade ramps, threshold-based speech trimming, and time stretching out of narration assembly.
3. Use scripts/narration_tail.py to locate the temporary words with Whisper word timestamps. Search for a low-energy window before those words, then cut at a near-zero sample inside that window. This keeps the quiet end of the final consonant and the natural decay. If the continuation or a quiet cut cannot be located, reject that take and regenerate it before proceeding.
4. Insert exact digital silence for each guide pause after the quiet cut. Keep one 12,000-sample lead-in per scene. At 24 kHz a 1.2-second declared pause is exactly 28,800 zero samples. A pause sidecar records the measured join boundaries for caption and visual alignment.
5. Listen around every join and at the end of each scene for complete consonants, a natural stop, and clean silence. Confirm in the finished transcript that “Prueba de micrófono” is absent. Review other transcription mismatches against the audio. Verify that the final few milliseconds before each cut are quiet and that exact pause samples are all zero. If the editor sounds stale, compare its active worktree WAV with the preview WAV, sync the worktree used by Studio, and refresh the browser.

Run the following from the project root using the Python executable from Voice Studio's OmniVoice runtime. Point the arguments at the local model snapshots, the synthetic reference WAV and its matching UTF-8 transcript, and a fresh local output directory outside OneDrive.

    & $voicePython scripts/generate_narration.py guidelines/guide.md $narrationDirectory $omniVoiceModel $referenceWav $referenceText --whisper-model $whisperModel
    & $voicePython scripts/transcribe_narration.py $narrationDirectory $whisperModel
    & $voicePython scripts/align_narration.py $narrationDirectory guidelines/guide.md

The generator writes one WAV and a .pauses.json sidecar per populated scene. Alignment for this composition requires all three scenes. Each pause-delimited passage gets a distinct visual beat starting at the measured end of its preceding pause. Scenes without markers use the cue phrases in align_narration.py. Keep the number and order of illustrations in Explainer.tsx and ProblemIllustration.tsx in sync with the guide. Listen at each join and review transcript mismatches. If a short passage comes out incorrectly, retry with another seed or move the cue to a nearby phrase boundary. Then copy the generated narration.json to src/narration.json and assemble the combined track with Join-PreviewNarration.ps1. Captions contain the spoken text and clear during declared pauses.
