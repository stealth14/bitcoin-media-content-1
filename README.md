# bitcoin-media-content-1

Starter for editorial code sv-001: SRI Resolution No. NAC-DGERCGC26-00000038.

- Composition: Starter
- Format: 1080 x 1920, 60 fps, 180 frames
- Production content language: Spanish
- Narration: pending synthesis; see guidelines/guide.md

This source folder is synchronized by OneDrive. This project owns its AGENTS.md, guidelines, .gitignore, onedrive-sync.json and PowerShell launcher. Do not run npm install here.

## OneDrive development

Run these commands from this project folder:

```powershell
.\Invoke-VideoProject.ps1 -Action Install
.\Invoke-VideoProject.ps1 -Action Dev
```

The launcher stages source into %LOCALAPPDATA%\BitcoinMedia\worktrees\bitcoin-media-content-1 by default. Configure the location in onedrive-sync.json. Run -Action Sync from another terminal to refresh a running Studio session. Use -Action Lint, Build or Render for other commands. Keep generated files and media in the local copy; OneDrive itself does not obey Git ignore rules.

In a normal Git clone outside OneDrive, use npm ci followed by npm run dev. Validate with npm run lint and npm run build. The current starter contains no generated narration or media.
