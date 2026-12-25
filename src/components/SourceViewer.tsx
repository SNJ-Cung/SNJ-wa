import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import type { AppConfig, GeneratedFile } from '../types';
import { downloadSingleFile, generateFiles } from '../utils/generators';

interface SourceViewerProps {
  config: AppConfig;
  isDownloading: boolean;
  onDownloadZip: () => void;
}

export function SourceViewer({
  config,
  isDownloading,
  onDownloadZip,
}: SourceViewerProps) {
  const files = useMemo(() => generateFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [copied, setCopied] = useState(false);

  const activeFile: GeneratedFile | undefined =
    files.find((f) => f.path === selectedPath) ?? files[0];

  const groups: { id: GeneratedFile['group']; label: string }[] = [
    { id: 'portable', label: 'Windows Portable (Tanpa Node.js)' },
    { id: 'electron', label: 'Windows Electron (.exe)' },
    { id: 'android', label: 'Android Native (Kotlin / APK)' },
    { id: 'docs', label: 'Dokumentasi' },
  ];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111820] sm:text-3xl dark:text-[#F1F5F9]">
            Kode Sumber Windows &amp; Android
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Seluruh file di bawah dibuat otomatis sesuai pengaturan Anda di tab
            Konfigurasi. Periksa, salin, atau unduh langsung file yang diperlukan.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isDownloading}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-[#0F7A53] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C6544] sm:self-auto dark:bg-[#22A06B] dark:text-[#0B1210]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isDownloading ? 'Menyiapkan...' : 'Unduh Semua (.zip)'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#D4DAE1] bg-[#FFFFFF] lg:grid-cols-[290px_minmax(0,1fr)] dark:border-[#242B35] dark:bg-[#151A22]">
        {/* File explorer */}
        <aside className="border-b border-[#E2E6EA] bg-[#FAFBFB] p-4 lg:border-r lg:border-b-0 dark:border-[#242B35] dark:bg-[#10141B]">
          <div className="space-y-5">
            {groups.map((grp) => {
              const items = files.filter((f) => f.group === grp.id);
              if (items.length === 0) return null;
              return (
                <div key={grp.id}>
                  <p className="mb-2 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {grp.label}
                  </p>
                  <ul className="space-y-1">
                    {items.map((file) => {
                      const active = activeFile?.path === file.path;
                      return (
                        <li key={file.path}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPath(file.path);
                              setCopied(false);
                            }}
                            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'bg-[#E9F5EF] font-semibold text-[#0F7A53] dark:bg-[#142B22] dark:text-[#22A06B]'
                                : 'text-[#334155] hover:bg-[#EFF2F5] dark:text-[#CBD5E1] dark:hover:bg-[#1A2029]'
                            }`}
                          >
                            <FileCode2
                              className="h-3.5 w-3.5 shrink-0 opacity-75"
                              aria-hidden="true"
                            />
                            <span className="font-mono truncate">{file.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Code display */}
        <section className="flex min-w-0 flex-col">
          {activeFile && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EA] bg-[#FFFFFF] px-4 py-3 dark:border-[#242B35] dark:bg-[#151A22]">
                <div className="min-w-0">
                  <p className="font-mono truncate text-xs font-semibold text-[#111820] dark:text-[#F1F5F9]">
                    {activeFile.path}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {activeFile.description}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EA] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#EFF2F5] dark:border-[#2E3744] dark:bg-[#1A2029] dark:text-[#CBD5E1] dark:hover:bg-[#242B35]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0F7A53] dark:text-[#22A06B]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSingleFile(activeFile)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EA] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#EFF2F5] dark:border-[#2E3744] dark:bg-[#1A2029] dark:text-[#CBD5E1] dark:hover:bg-[#242B35]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh</span>
                  </button>
                </div>
              </div>

              <div className="thin-scroll max-h-[600px] overflow-auto bg-[#0F1419] p-5 text-[#E6EDF3]">
                <pre className="font-mono text-xs leading-relaxed">
                  <code>{activeFile.content}</code>
                </pre>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
