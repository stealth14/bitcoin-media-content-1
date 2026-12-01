# Video production workflow

1. Keep the assigned code as the folder and package name. Record the editorial title, format, audience language, and approved voice settings in the video guide.
2. Draft scenes using the [brief template](guide-template.md). Use the references file to map factual narration to source passages. Record printed and PDF page numbers separately when applicable.
3. Plan the focal action, animation beats, transitions, and caption clearance. Keep scene components independently editable and derive motion from the frame.
4. When adding narration, synthesize the approved text continuously per scene and measure the resulting WAV at 1×. Keep narration duration separate from frame-rounded scene duration. Align captions to measured word timings and preserve fixed visual cues during audio-only retiming.
5. Run npm run lint and npm run build. In Studio, review the opening, key motion beats, and final frame. Check readability and deterministic seeking. Export video when requested.

The starter uses a single composition registered in src/Root.tsx. Production narration and caption tooling can be added when the brief requires it.
