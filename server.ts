import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './server/roomManager.ts';
import { getPackageManifest, streamGameZip } from './server/packager.ts';
import { buildPhysicalGuidePdfBytes, buildPrintableKitPdfBytes } from './server/pdfBuilder.ts';
import { GEMINI_MODEL, isGeminiConfigured } from './server/gemini.ts';
import type { ClientWsMessage, ServerWsMessage } from './src/game/multiplayerTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_CLIENT_TYPES = new Set<ClientWsMessage['type']>([
  'CREATE_ROOM',
  'JOIN_ROOM',
  'RECONNECT_ROOM',
  'UPDATE_SETTINGS',
  'ADD_BOT',
  'REMOVE_BOT',
  'START_GAME',
  'DRAW_CARD',
  'MULLIGAN',
  'PLAY_BASE',
  'DECODE_CODON',
  'PLAY_FRAMESHIFT',
  'PLAY_POINT_MUTATION',
  'PLAY_REPAIR_ENZYME',
  'SEND_REACTION',
  'END_TURN',
  'DISCARD_CARD',
  'SHOUT_PROTEIN',
  'REMATCH',
  'LEAVE_ROOM',
  'PING',
]);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const roomManager = new RoomManager();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiModel: GEMINI_MODEL,
      geminiConfigured: isGeminiConfigured(),
    });
  });

  app.get('/api/package/manifest', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPackageManifest(__dirname));
  });

  app.get('/api/package/download', (_req, res) => {
    streamGameZip(__dirname, res);
  });

  app.get('/api/guide/:format', async (req, res) => {
    const format = req.params.format.toLowerCase();
    try {
      if (format === 'pdf') {
        const pdfBytes = await buildPhysicalGuidePdfBytes();
        const buf = Buffer.from(pdfBytes);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="Ribosome_Race_Physical_Game_Guide.pdf"',
        );
        res.setHeader('Content-Length', String(buf.length));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(buf);
        return;
      }

      if (format === 'docx') {
        const filename = 'Ribosome_Race_Physical_Game_Guide.docx';
        const resolved = path.resolve(__dirname, filename);
        if (!resolved.startsWith(__dirname + path.sep) || !fs.existsSync(resolved)) {
          res.status(404).json({ error: 'Word guide document not found.' });
          return;
        }
        const buf = fs.readFileSync(resolved);
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        );
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', String(buf.length));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(buf);
        return;
      }

      res.status(404).json({ error: 'Guide format not found.' });
    } catch (err) {
      console.error('Guide download error:', err);
      res.status(500).json({ error: 'Failed to generate guide document.' });
    }
  });

  app.get('/api/printable-kit/pdf', async (_req, res) => {
    try {
      const pdfBytes = await buildPrintableKitPdfBytes();
      const buf = Buffer.from(pdfBytes);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Ribosome_Race_Printable_Kit.pdf"',
      );
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(200).send(buf);
    } catch (err) {
      console.error('Printable kit PDF error:', err);
      res.status(500).json({ error: 'Failed to generate printable kit PDF.' });
    }
  });

  app.get('/api/rooms/:code', (req, res) => {
    const summary = roomManager.getRoomSummary(req.params.code);
    if (!summary.exists) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json(summary);
  });

  // WebSocket server mounted on /ws/rooms sharing port 3000
  const wss = new WebSocketServer({
    server,
    path: '/ws/rooms',
    maxPayload: 16 * 1024,
  });

  wss.on('connection', (ws: WebSocket) => {
    const connId = crypto.randomUUID();

    const safeSend = (payload: ServerWsMessage) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    roomManager.registerConnection({
      id: connId,
      roomCode: null,
      playerId: null,
      send: safeSend,
    });

    ws.on('message', (raw) => {
      try {
        const text = typeof raw === 'string' ? raw : raw.toString('utf8');
        const parsed = JSON.parse(text) as Partial<ClientWsMessage>;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          typeof parsed.type !== 'string' ||
          !ALLOWED_CLIENT_TYPES.has(parsed.type as ClientWsMessage['type'])
        ) {
          safeSend({ type: 'ERROR', message: 'Unsupported message format.' });
          return;
        }
        roomManager.handleMessage(connId, parsed as ClientWsMessage);
      } catch {
        safeSend({ type: 'ERROR', message: 'Invalid message payload.' });
      }
    });

    ws.on('close', () => {
      roomManager.unregisterConnection(connId);
    });

    ws.on('error', () => {
      roomManager.unregisterConnection(connId);
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ribosome Race server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
