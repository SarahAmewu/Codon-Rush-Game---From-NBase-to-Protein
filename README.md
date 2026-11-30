# Ribosome Race

A tactile tabletop card & bead game teaching **The Central Dogma of Molecular Biology** (DNA Transcription, mRNA Codon Translation, and Polypeptide Synthesis).

- **100% Free to Run & Share (Google Drive Ready):** No API keys or paid accounts are required to play Solo vs Bots, Pass & Play, or Online Rooms.
- **Built-in Build Troubleshooter:** Includes 1-click PC launchers and an automatic `npm run doctor` diagnostic tool.
- **Optional Free-Tier Gemini Config:** `server/gemini.ts` is pre-configured to use `gemini-4-hydrogen` (free tier) if you ever add optional AI features later.

---

## Quick Start on Your PC (Windows, Mac, Linux)

### 1. Install Node.js (one-time)
Install **Node.js 22 LTS** (or 20.19+) from [https://nodejs.org](https://nodejs.org).

### 2. Extract the ZIP Completely
Right-click `ribosome-race-pc-package.zip` and choose **Extract All...** (do **not** double-click scripts from inside a compressed ZIP preview window).

### 3. Launch the Game
- **Windows:** Double-click `start-windows.bat`
- **macOS / Linux:** Double-click `start-mac-linux.sh` (or run `chmod +x start-mac-linux.sh && ./start-mac-linux.sh` in Terminal)

Or launch manually from a terminal inside the `ribosome-race` folder:

```bash
npm install
npm run dev
```

Then open **http://localhost:3000** in your browser.

---

## Project Folder Structure

```text
ribosome-race/
├── start-windows.bat       # 1-click Windows launcher + auto-install
├── start-mac-linux.sh      # 1-click Mac/Linux launcher + auto-install
├── README.md               # Setup, Google Drive & GitHub guide
├── TROUBLESHOOTING.md      # Fast fixes for build & startup errors
├── package.json            # Scripts & dependencies
├── server.ts               # Express + WebSocket multiplayer server
├── scripts/
│   └── doctor.mjs          # Automatic build & environment troubleshooter
├── server/
│   ├── roomManager.ts      # Server-authoritative online rooms & timers
│   ├── gemini.ts           # Optional server-side Gemini helper (gemini-4-hydrogen)
│   └── packager.ts         # Clean ZIP package generator
└── src/
    ├── App.tsx             # Main tabletop game board & turn engine
    ├── index.css           # 4 switchable themes + print stylesheet
    ├── assets/images/      # Game tabletop & felt artwork
    ├── components/         # Cards, DNA strip, Decoder, Printable Kit, Walkthrough
    └── game/               # Rules, bot AI, Web Audio music/SFX, online client
```

---

## Useful Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the live game + multiplayer server at `http://localhost:3000` |
| `npm run doctor` | Checks Node version, packages, port 3000, and TypeScript errors |
| `npm run check` | Runs full diagnostics + TypeScript check + production Vite build test |
| `npm run build` | Builds the production web bundle into `dist/` |
| `npm start` | Runs the production server (`NODE_ENV=production node server.ts`) |

If anything fails to build or start, run `npm run check` and check **`TROUBLESHOOTING.md`**.

---

## Sharing for Free on Google Drive

1. Upload `ribosome-race-pc-package.zip` directly to Google Drive.
2. Right-click the file in Google Drive -> **Share** -> **Anyone with the link (Viewer)**.
3. Anyone who downloads it only needs Node.js installed and can double-click `start-windows.bat` or `start-mac-linux.sh` — **zero API keys, zero subscriptions, and no secrets are included in the ZIP**.

---

## Updating Your GitHub Repository

Extract `ribosome-race-pc-package.zip` into your local GitHub repo folder (or initialize a new one), then run:

```bash
git status
git add .
git commit -m "Update Ribosome Race: repair enzyme, themes, challenge mode, printable kit & PC package"
git push origin main
```

If you are connecting a brand-new folder to an existing GitHub repository:

```bash
git init
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
git add .
git commit -m "Update Ribosome Race with all latest features and PC package"
git push -u origin main
```

*(Note: `.gitignore` automatically keeps `node_modules/`, `dist/`, and any local `.env` files out of your Git commits.)*

---

## Optional Gemini API Configuration

Ribosome Race does **not** call any paid or external AI APIs during gameplay. If you later choose to use the optional helper in `server/gemini.ts`, it is configured for **`gemini-4-hydrogen`** (free tier):

1. Copy `.env.example` to `.env`.
2. Add your free-tier key to `GEMINI_API_KEY=...` (never commit `.env` to GitHub or upload `.env` to Google Drive).
