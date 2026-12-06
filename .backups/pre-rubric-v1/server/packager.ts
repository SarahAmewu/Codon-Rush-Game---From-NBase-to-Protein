import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Response } from 'express';
import { GEMINI_MODEL } from './gemini.ts';

export interface PackagedFileEntry {
  relativePath: string;
  sizeBytes: number;
  category: 'launchers' | 'docs' | 'config' | 'server' | 'client' | 'assets';
  executable?: boolean;
}

export interface PackageManifest {
  packageName: string;
  archiveFilename: string;
  version: string;
  geminiModel: string;
  requiresApiKeyToPlay: boolean;
  totalFiles: number;
  totalBytes: number;
  groups: {
    id: PackagedFileEntry['category'];
    label: string;
    description: string;
    files: string[];
  }[];
}

const ARCHIVE_ROOT_FOLDER = 'ribosome-race';
export const ARCHIVE_FILENAME = 'ribosome-race-pc-package.zip';

/**
 * Strict allowlist of root files to include in the distributable PC / Google Drive ZIP.
 * Private secrets (.env, .env.local), build artifacts (dist/), dependencies (node_modules/),
 * and local caches are never packaged.
 */
const ALLOWED_ROOT_FILES: ReadonlyArray<string> = [
  'README.md',
  'TROUBLESHOOTING.md',
  'Ribosome_Race_Physical_Game_Guide.docx',
  'Ribosome_Race_Physical_Game_Guide.pdf',
  'Ribosome_Race_Printable_Kit.pdf',
  'start-windows.bat',
  'start-mac-linux.sh',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  'server.ts',
  'metadata.json',
  '.env.example',
  '.gitignore',
];

const ALLOWED_DIRECTORIES: ReadonlyArray<string> = ['src', 'server', 'scripts'];

const EXECUTABLE_FILES = new Set<string>(['start-mac-linux.sh', 'scripts/doctor.mjs']);

const BLOCKED_BASENAMES = new Set<string>([
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.DS_Store',
  'Thumbs.db',
  'node_modules',
  'dist',
  '.git',
  'bun.lock',
  'diagnostics-report.txt',
]);

// Precomputed standard IEEE 802.3 CRC-32 table
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

function buildZipBuffer(
  entries: Array<{ name: string; data: Buffer; mtime: Date; executable: boolean }>
): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 9 });
    const useDeflate = compressed.length < uncompressed.length;
    const payload = useDeflate ? compressed : uncompressed;
    const compressionMethod = useDeflate ? 8 : 0;
    const checksum = crc32(uncompressed);
    const { dosTime, dosDate } = toDosTimeDate(entry.mtime);

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(compressionMethod, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localParts.push(localHeader, nameBuf, payload);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE((3 << 8) | 20, 4); // Version made by: Unix (3) + ZIP 2.0
    centralHeader.writeUInt16LE(20, 6); // Version needed (2.0)
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 filename flag
    centralHeader.writeUInt16LE(compressionMethod, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra field length
    centralHeader.writeUInt16LE(0, 32); // File comment length
    centralHeader.writeUInt16LE(0, 34); // Disk number start
    centralHeader.writeUInt16LE(0, 36); // Internal file attributes
    const unixMode = entry.executable ? 0o100755 : 0o100644;
    centralHeader.writeUInt32LE((unixMode << 16) >>> 0, 38); // External file attributes
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
  eocd.writeUInt16LE(0, 4); // Disk number
  eocd.writeUInt16LE(0, 6); // Disk with central directory
  eocd.writeUInt16LE(entries.length, 8); // Entries on this disk
  eocd.writeUInt16LE(entries.length, 10); // Total entries
  eocd.writeUInt32LE(centralDirectory.length, 12);
  eocd.writeUInt32LE(offset, 16); // Offset of start of central directory
  eocd.writeUInt16LE(0, 20); // Comment length

  return Buffer.concat([...localParts, centralDirectory, eocd]);
}

function isSafeChildPath(baseDir: string, targetPath: string): boolean {
  const normalizedBase = path.resolve(baseDir);
  const normalizedTarget = path.resolve(targetPath);
  return normalizedTarget.startsWith(normalizedBase + path.sep);
}

function classifyFile(relativePath: string): PackagedFileEntry['category'] {
  if (
    relativePath === 'start-windows.bat' ||
    relativePath === 'start-mac-linux.sh' ||
    relativePath.startsWith('scripts/')
  ) {
    return 'launchers';
  }
  if (
    relativePath === 'README.md' ||
    relativePath === 'TROUBLESHOOTING.md' ||
    relativePath === 'Ribosome_Race_Physical_Game_Guide.docx' ||
    relativePath === 'Ribosome_Race_Physical_Game_Guide.pdf' ||
    relativePath === 'Ribosome_Race_Printable_Kit.pdf'
  ) {
    return 'docs';
  }
  if (relativePath === 'server.ts' || relativePath.startsWith('server/')) {
    return 'server';
  }
  if (relativePath.startsWith('src/assets/')) {
    return 'assets';
  }
  if (relativePath.startsWith('src/')) {
    return 'client';
  }
  return 'config';
}

function collectDirectoryFiles(
  projectRoot: string,
  dirRelative: string,
  out: PackagedFileEntry[]
): void {
  const dirAbs = path.resolve(projectRoot, dirRelative);
  if (!isSafeChildPath(projectRoot, dirAbs) || !fs.existsSync(dirAbs)) {
    return;
  }

  const dirStat = fs.lstatSync(dirAbs);
  if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
    return;
  }

  const entries = fs.readdirSync(dirAbs).sort();
  for (const name of entries) {
    if (
      BLOCKED_BASENAMES.has(name) ||
      name.endsWith('.log') ||
      name.endsWith('.pem') ||
      name.endsWith('.key')
    ) {
      continue;
    }
    if (name.startsWith('.') && name !== '.env.example' && name !== '.gitignore') {
      continue;
    }

    const childRel = path.posix.join(dirRelative.replace(/\\/g, '/'), name);
    const childAbs = path.resolve(projectRoot, childRel);
    if (!isSafeChildPath(projectRoot, childAbs)) {
      continue;
    }

    const stat = fs.lstatSync(childAbs);
    if (stat.isSymbolicLink()) {
      continue;
    }

    if (stat.isDirectory()) {
      collectDirectoryFiles(projectRoot, childRel, out);
    } else if (stat.isFile()) {
      out.push({
        relativePath: childRel,
        sizeBytes: stat.size,
        category: classifyFile(childRel),
        executable: EXECUTABLE_FILES.has(childRel),
      });
    }
  }
}

export function collectDistributableFiles(projectRoot: string): PackagedFileEntry[] {
  const files: PackagedFileEntry[] = [];

  for (const rootFile of ALLOWED_ROOT_FILES) {
    const absPath = path.resolve(projectRoot, rootFile);
    if (!isSafeChildPath(projectRoot, absPath) || !fs.existsSync(absPath)) {
      continue;
    }
    const stat = fs.lstatSync(absPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      continue;
    }
    files.push({
      relativePath: rootFile,
      sizeBytes: stat.size,
      category: classifyFile(rootFile),
      executable: EXECUTABLE_FILES.has(rootFile),
    });
  }

  for (const dir of ALLOWED_DIRECTORIES) {
    collectDirectoryFiles(projectRoot, dir, files);
  }

  return files;
}

export function getPackageManifest(projectRoot: string): PackageManifest {
  const files = collectDistributableFiles(projectRoot);
  let version = '1.2.0';
  try {
    const pkgPath = path.resolve(projectRoot, 'package.json');
    if (isSafeChildPath(projectRoot, pkgPath) && fs.existsSync(pkgPath)) {
      const parsed = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
      if (parsed.version) {
        version = parsed.version;
      }
    }
  } catch {
    // Fallback to default version string
  }

  const groupMeta: Array<{
    id: PackagedFileEntry['category'];
    label: string;
    description: string;
  }> = [
    {
      id: 'launchers',
      label: '1-Click Launchers & Build Doctor',
      description: 'Double-click PC starters (Windows/Mac/Linux) plus automatic build diagnostics.',
    },
    {
      id: 'docs',
      label: 'Setup, Google Drive & Troubleshooting Guides',
      description: 'Plain-English setup steps, GitHub sync commands, and instant build-error fixes.',
    },
    {
      id: 'server',
      label: 'Multiplayer Server & Free-Tier Gemini Config',
      description: `Express + WebSocket online room engine and optional ${GEMINI_MODEL} helper.`,
    },
    {
      id: 'client',
      label: 'Game UI, Rules, Audio & Themes',
      description: 'React components, DNA/mRNA engine, bot AI, sound synth, printable kit & 4 themes.',
    },
    {
      id: 'assets',
      label: 'Tabletop Artwork',
      description: 'Bundled visual assets for the title banner and tabletop background.',
    },
    {
      id: 'config',
      label: 'Clean Project Configuration',
      description: 'package.json, TypeScript, Vite config, .env.example (zero secrets), and .gitignore.',
    },
  ];

  const groups = groupMeta.map((meta) => ({
    ...meta,
    files: files.filter((f) => f.category === meta.id).map((f) => f.relativePath),
  }));

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);

  return {
    packageName: 'Ribosome Race — Clean PC & Google Drive Package',
    archiveFilename: ARCHIVE_FILENAME,
    version,
    geminiModel: GEMINI_MODEL,
    requiresApiKeyToPlay: false,
    totalFiles: files.length,
    totalBytes,
    groups: groups.filter((g) => g.files.length > 0),
  };
}

export function createGameZipBuffer(projectRoot: string): Buffer {
  const files = collectDistributableFiles(projectRoot);
  const zipEntries: Array<{ name: string; data: Buffer; mtime: Date; executable: boolean }> = [];

  for (const entry of files) {
    const absPath = path.resolve(projectRoot, entry.relativePath);
    if (!isSafeChildPath(projectRoot, absPath)) {
      continue;
    }
    const stat = fs.lstatSync(absPath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      continue;
    }
    zipEntries.push({
      name: `${ARCHIVE_ROOT_FOLDER}/${entry.relativePath}`,
      data: fs.readFileSync(absPath),
      mtime: stat.mtime,
      executable: Boolean(entry.executable),
    });
  }

  return buildZipBuffer(zipEntries);
}

export function streamGameZip(projectRoot: string, res: Response): void {
  try {
    const zipBuffer = createGameZipBuffer(projectRoot);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${ARCHIVE_FILENAME}"`);
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(zipBuffer);
  } catch (err) {
    console.error('ZIP packaging error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate downloadable package.' });
    }
  }
}
