import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderArchive,
  FolderOpen,
  GitBranch,
  HardDrive,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';

interface PackageGroup {
  id: string;
  label: string;
  description: string;
  files: string[];
}

interface PackageManifestResponse {
  packageName: string;
  archiveFilename: string;
  version: string;
  geminiModel: string;
  requiresApiKeyToPlay: boolean;
  totalFiles: number;
  totalBytes: number;
  groups: PackageGroup[];
}

interface DownloadPackageModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GITHUB_COMMANDS = `git add .
git commit -m "Update Ribosome Race: repair enzyme, themes, challenge mode & PC package"
git push origin main`;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DownloadPackageModal({ isOpen, onClose }: DownloadPackageModalProps) {
  const [manifest, setManifest] = useState<PackageManifestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copiedGit, setCopiedGit] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch('/api/package/manifest')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load package manifest.');
        return res.json() as Promise<PackageManifestResponse>;
      })
      .then((data) => {
        if (!cancelled) {
          setManifest(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load package details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const downloadBinary = async (
    url: string,
    filename: string,
    expectedTypeFragment: string,
  ) => {
    setDownloading(true);
    setError(null);
    try {
      const response = await fetch(url, { credentials: 'same-origin' });
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.includes(expectedTypeFragment)) {
        throw new Error(`Could not download ${filename}. Please try again.`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadZip = () =>
    downloadBinary(
      '/api/package/download',
      manifest?.archiveFilename ?? 'ribosome-race-pc-package.zip',
      'application/zip',
    );

  const handleCopyGit = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_COMMANDS);
      setCopiedGit(true);
      window.setTimeout(() => setCopiedGit(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-pkg-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DFD5BE] bg-[#FAF6EC] text-[#17221E] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E2D8C2] bg-[#133830] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <FolderArchive className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
            <div>
              <h2 id="download-pkg-title" className="font-display text-lg font-extrabold leading-tight">
                Download PC &amp; Google Drive Package
              </h2>
              <p className="text-xs text-[#CBE0D9]">
                Clean source archive · 1-click launchers · built-in build troubleshooter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="rounded-lg p-1.5 text-[#CBE0D9] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
            >
              {error}
            </div>
          )}

          {/* Highlights Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#DFD5BE] bg-white p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#133830]">
                <HardDrive className="h-4 w-4 shrink-0" aria-hidden="true" />
                Free for Google Drive
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#4C5C57]">
                Zero API keys or secrets inside. Recipients unzip and double-click{' '}
                <code className="font-mono font-semibold text-[#17221E]">start-windows.bat</code> or{' '}
                <code className="font-mono font-semibold text-[#17221E]">start-mac-linux.sh</code>.
              </p>
            </div>

            <div className="rounded-xl border border-[#DFD5BE] bg-white p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#133830]">
                <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                Built-In Troubleshooter
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#4C5C57]">
                Includes <code className="font-mono font-semibold text-[#17221E]">npm run doctor</code>,{' '}
                <code className="font-mono font-semibold text-[#17221E]">npm run check</code>, and{' '}
                <code className="font-mono font-semibold text-[#17221E]">TROUBLESHOOTING.md</code>.
              </p>
            </div>

            <div className="rounded-xl border border-[#DFD5BE] bg-white p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#133830]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Gemini 4 Hydrogen Ready
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#4C5C57]">
                Game plays 100% free with no key. Optional{' '}
                <code className="font-mono font-semibold text-[#17221E]">server/gemini.ts</code> is set
                to free-tier{' '}
                <code className="font-mono font-semibold text-[#133830]">
                  {manifest?.geminiModel ?? 'gemini-4-hydrogen'}
                </code>
                .
              </p>
            </div>
          </div>

          {/* Primary Download Box */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border-2 border-[#133830]/20 bg-[#EFE9D8] p-4 sm:flex-row sm:items-center">
            <div>
              <div className="font-display text-base font-bold text-[#14201C]">
                {manifest?.archiveFilename ?? 'ribosome-race-pc-package.zip'}
              </div>
              <p className="mt-0.5 text-xs text-[#4C5C57] tabular-nums">
                {loading
                  ? 'Inspecting clean project files...'
                  : manifest
                    ? `v${manifest.version} · ${manifest.totalFiles} organized files · ${formatSize(manifest.totalBytes)} uncompressed (excludes node_modules, dist & secrets)`
                    : 'Clean organized source package ready for PC & Google Drive'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#133830] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1B4D42] disabled:opacity-55 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {downloading ? 'Building ZIP...' : 'Download ZIP'}
            </button>
          </div>

          {/* Physical Edition Game Guide (Word & PDF) */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#DFD5BE] bg-white p-4 sm:flex-row sm:items-center">
            <div>
              <div className="font-display text-sm font-bold text-[#14201C]">
                Physical Edition Game Guide (Word &amp; PDF)
              </div>
              <p className="mt-0.5 text-xs text-[#4C5C57]">
                Non-technical manual with every card, exact deck counts, DNA strips, rules, and
                UNO-style box specs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={downloading}
                onClick={() =>
                  void downloadBinary(
                    '/api/guide/docx',
                    'Ribosome_Race_Physical_Game_Guide.docx',
                    'wordprocessingml',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#133830] bg-[#FAF6EC] px-3.5 py-2 text-xs font-bold text-[#133830] hover:bg-[#EFE8D6] disabled:opacity-55 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Word (.docx)
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() =>
                  void downloadBinary(
                    '/api/guide/pdf',
                    'Ribosome_Race_Physical_Game_Guide.pdf',
                    'application/pdf',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB308] px-3.5 py-2 text-xs font-extrabold text-[#1E1A08] hover:bg-[#FACC15] disabled:opacity-55 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                PDF (.pdf)
              </button>
            </div>
          </div>

          {/* Organized Contents Preview */}
          {manifest && (
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4C5C57]">
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Organized Folder Contents (ribosome-race/)
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {manifest.groups.map((group) => (
                  <div
                    key={group.id}
                    className="rounded-xl border border-[#DFD5BE] bg-white p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#14201C]">{group.label}</span>
                      <span className="font-mono text-[10px] font-semibold text-[#55645F] tabular-nums">
                        {group.files.length} files
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#55645F]">{group.description}</p>
                    <ul className="mt-2 max-h-28 space-y-0.5 overflow-y-auto border-t border-[#F0E9D8] pt-2 font-mono text-[11px] text-[#2B3A35]">
                      {group.files.map((filePath) => (
                        <li key={filePath} className="truncate">
                          {filePath}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GitHub Update Instructions */}
          <div className="rounded-xl border border-[#DFD5BE] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#14201C]">
                <GitBranch className="h-4 w-4 text-[#133830]" aria-hidden="true" />
                Update Your GitHub Repository
              </div>
              <button
                type="button"
                onClick={handleCopyGit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4C8AE] bg-[#FAF6EC] px-2.5 py-1 text-[11px] font-semibold text-[#17221E] hover:bg-[#EFE8D6] cursor-pointer"
              >
                {copiedGit ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Commands
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#4C5C57]">
              Use the <strong>Save to GitHub</strong> button in the AI Studio toolbar to push directly,
              or unzip this package into your local repo folder and run:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[#14201C] px-3.5 py-2.5 font-mono text-[11px] text-[#E6F2EE]">
              {GITHUB_COMMANDS}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[#E2D8C2] bg-[#F3EDE0] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4C8AE] bg-white px-4 py-2 text-xs font-bold text-[#17221E] hover:bg-[#FAF6EC] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#EAB308] px-4 py-2 text-xs font-extrabold text-[#1E1A08] hover:bg-[#FACC15] disabled:opacity-55 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {downloading ? 'Building ZIP...' : 'Download PC ZIP'}
          </button>
        </div>
      </div>
    </div>
  );
}
