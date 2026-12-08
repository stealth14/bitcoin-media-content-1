# bitcoin-media-content-1

Editorial draft for sv-001: SRI Resolution No. NAC-DGERCGC26-00000038.

- Video name: bitcoin-media-content-1
- Format: 1080 x 1920, 60 fps, approximately 1:17
- Production content language: Spanish
- Narration: Voice Studio draft; see guidelines/guide.md

This source folder is synchronized by OneDrive. This project owns its AGENTS.md, guidelines, .gitignore, onedrive-sync.json and PowerShell launcher. Do not run npm install here.

## OneDrive development

Run these commands from this project folder:

```powershell
.\Invoke-VideoProject.ps1 -Action Install
.\Invoke-VideoProject.ps1 -Action Dev
```

The launcher stages source into %LOCALAPPDATA%\BitcoinMedia\worktrees\bitcoin-media-content-1 by default. Configure the location in onedrive-sync.json. Run -Action Sync from another terminal to refresh a running Studio session. Use -Action Lint, Build or Render for other commands. Keep generated files and media in the local copy; OneDrive itself does not obey Git ignore rules.

Studio plays the continuous narration track assembled from the selected scene WAVs. Follow [the Voice Studio narration workflow](guidelines/workflow.md#voice-studio-narration-without-clipped-endings) to regenerate audio with complete sentence endings and retime the visuals and captions.

## Troubleshooting

`Error: Cannot find module './repro'` (or other missing modules under node_modules) means the dependency tree in this synced folder was installed partially or corrupted by OneDrive sync. Node modules installed here are unreliable: delete `node_modules` from this folder and run `.\Invoke-VideoProject.ps1 -Action Install` to install in the local worktree instead.
