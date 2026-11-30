# Ribosome Race — Build & Run Troubleshooting Guide

If you or someone downloading this game from Google Drive hits a build or startup error, run the built-in diagnostic script first:

```bash
npm run check
```

To save a shareable error summary file (`diagnostics-report.txt`):

```bash
node scripts/doctor.mjs --verify-build --report
```

---

## Common Issues & Instant Fixes

### 1. `'node' is not recognized` or `command not found: node`
- **Cause:** Node.js is not installed or the terminal was opened before installing it.
- **Fix:** Download and install **Node.js 22 LTS** from [https://nodejs.org](https://nodejs.org), close all terminal windows, open a fresh one, and run `npm install`.

### 2. `vite: not found`, `tsx: not found`, or `Cannot find module`
- **Cause:** Dependencies were not installed yet, or the archive wasn't fully extracted.
- **Fix:**
  1. Make sure you extracted the ZIP file into a normal folder (e.g., `Desktop/ribosome-race`).
  2. Run:
     ```bash
     npm install
     npm run check
     ```

### 3. `Error: listen EADDRINUSE: address already in use :::3000`
- **Cause:** Another app (or another Ribosome Race window) is already using port `3000`.
- **Fix:** Close the previous window, OR run on port `3001`:
  - **Windows (Command Prompt):**
    ```cmd
    set PORT=3001
    npm run dev
    ```
  - **Windows (PowerShell):**
    ```powershell
    $env:PORT=3001; npm run dev
    ```
  - **macOS / Linux:**
    ```bash
    PORT=3001 npm run dev
    ```
  Then open **http://localhost:3001**.

### 4. Windows PowerShell: `running scripts is disabled on this system`
- **Cause:** Windows PowerShell blocks `npm.ps1` by default on some PCs.
- **Fix:** Double-click `start-windows.bat` (uses Command Prompt instead of PowerShell), or run your commands in **Command Prompt (`cmd.exe`)**.

### 5. `npm start` fails with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` or TypeScript syntax error
- **Cause:** Your PC has an older Node.js version (`< 22.6`) that doesn't natively run `.ts` files with `node server.ts`.
- **Fix:** Either:
  - Use `npm run dev` (works on Node 20.19+ via `tsx`), OR
  - Upgrade to **Node.js 22 LTS** from [https://nodejs.org](https://nodejs.org), then run `npm run build` followed by `NODE_ENV=production npm start`.

### 6. `Build output not found.` when opening `http://localhost:3000`
- **Cause:** Production mode (`npm start`) was started before building the frontend.
- **Fix:** Run `npm run build` first, then run `npm start` (or simply use `npm run dev` for local play).

### 7. Clean Reset (fixes corrupted `node_modules` or cache issues)
If a build error persists after moving folders or switching Node versions:

- **macOS / Linux:**
  ```bash
  rm -rf node_modules dist
  npm install
  npm run check
  ```
- **Windows (Command Prompt):**
  ```cmd
  rmdir /s /q node_modules
  rmdir /s /q dist
  npm install
  npm run check
  ```

### 8. Playing Online Rooms with Friends on the Same Wi-Fi (LAN)
1. Start the game on the host PC (`start-windows.bat` or `npm run dev`).
2. Find the host PC's local IP address (`ipconfig` on Windows, `ipconfig getifaddr en0` on Mac).
3. Friends on the same Wi-Fi open `http://<HOST-IP>:3000` and join your 5-character Room Code!
