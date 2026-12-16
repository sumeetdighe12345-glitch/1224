import {Check, Copy, Download, Smartphone} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import type {AndroidExportConfig, ScreeningSettings} from '../types';
import {buildAndroidProjectFiles, downloadAndroidProjectZip} from '../utils/androidProject';
import {validatePackageId} from '../utils/screening';
import {PWAInstallButton} from './PWAInstallButton';

interface AndroidApkViewProps {
  config: AndroidExportConfig;
  settings: ScreeningSettings;
  onUpdateConfig: (patch: Partial<AndroidExportConfig>) => void;
  onDownloaded: (filename: string) => void;
}

const BUILD_STEPS = [
  'Install Android Studio (recent version) and Android SDK Platform 35.',
  'Unzip and open the sumya-auto-accept-android folder in Android Studio.',
  'Allow Gradle sync to complete.',
  'Select Build > Build Bundle(s) / APK(s) > Build APK(s).',
  'Open the generated APK location shown by Android Studio.',
];

const GITHUB_BUILD_STEPS = [
  'Download the ZIP above and extract the sumya-auto-accept-android folder.',
  'Create a free GitHub repository and upload all extracted files (including .github/workflows/build-apk.yml).',
  'Open the Actions tab in your repository and wait for Build Debug APK to finish.',
  'Download the sumya-auto-accept-debug-apk artifact and install app-debug.apk on your Android phone.',
];

type PreviewTab = 'generated' | 'attached';
type BuildMethod = 'github' | 'studio';

export function AndroidApkView({
  config,
  settings,
  onUpdateConfig,
  onDownloaded,
}: AndroidApkViewProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('generated');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [buildMethod, setBuildMethod] = useState<BuildMethod>('github');
  const [checkedSteps, setCheckedSteps] = useState<string[]>([]);
  const [attachedManifest, setAttachedManifest] = useState<string>('Loading attached AndroidManifest.xml...');
  const [attachedReadme, setAttachedReadme] = useState<string>('Loading attached README.md...');
  const [attachedFile, setAttachedFile] = useState<'manifest' | 'readme'>('manifest');

  useEffect(() => {
    let active = true;
    fetch('/assets/aistudio/AndroidManifest_61fc411b.xml')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Unavailable'))))
      .then((text) => {
        if (active) setAttachedManifest(text);
      })
      .catch(() => {
        if (active) setAttachedManifest('Attached AndroidManifest.xml is currently unavailable.');
      });

    fetch('/assets/aistudio/README_ac9e8b73.md')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Unavailable'))))
      .then((text) => {
        if (active) setAttachedReadme(text);
      })
      .catch(() => {
        if (active) setAttachedReadme('Attached README.md is currently unavailable.');
      });

    return () => {
      active = false;
    };
  }, []);

  const packageError = validatePackageId(config.packageId);
  const files = useMemo(() => buildAndroidProjectFiles(config, settings), [config, settings]);
  const currentFile = files[selectedIndex] ?? files[0];
  const displayedCode =
    previewTab === 'generated'
      ? currentFile.content
      : attachedFile === 'manifest'
        ? attachedManifest
        : attachedReadme;

  const handleDownload = async () => {
    if (packageError) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const filename = await downloadAndroidProjectZip(config, settings);
      onDownloaded(filename);
    } catch {
      setDownloadError('Could not generate the ZIP archive. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted frames.
    }
  };

  const activeSteps = buildMethod === 'github' ? GITHUB_BUILD_STEPS : BUILD_STEPS;

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F3F6FA]">Install &amp; Android APK</h1>
        <p className="mt-1 text-sm text-[#94A3B8] max-w-2xl">
          This web workspace cannot compile a signed APK binary directly. Install this dashboard
          straight to your phone as a PWA, or download the matching Android Studio starter project
          to build your own APK locally with SDK Platform 35.
        </p>
      </div>

      {/* Option 1: Install PWA directly */}
      <section className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#181E27] border border-[#222B38] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-[#22E584]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#F3F6FA]">
              Install on phone now (no APK needed)
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Opens fullscreen from your home screen and works offline with local storage. In
              Android Chrome, use the install button or tap menu <span className="text-[#F3F6FA]">⋮</span>{' '}
              and choose <span className="text-[#F3F6FA]">Add to Home screen</span>.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <PWAInstallButton variant="panel" />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Option 2: Configure & Download Android Studio ZIP */}
        <section className="lg:col-span-5 rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#F3F6FA]">Android Studio Starter ZIP</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Includes Kotlin MainActivity, dark-neon layout, ToneGenerator beep, your current
            screening defaults, and Gradle config for SDK 35.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="apk-label" className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                App label
              </label>
              <input
                id="apk-label"
                type="text"
                maxLength={40}
                value={config.appLabel}
                onChange={(e) => onUpdateConfig({appLabel: e.target.value})}
                className="w-full min-h-[46px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-sm text-[#F3F6FA]"
              />
            </div>

            <div>
              <label htmlFor="apk-package" className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                Package ID (applicationId)
              </label>
              <input
                id="apk-package"
                type="text"
                value={config.packageId}
                onChange={(e) => onUpdateConfig({packageId: e.target.value})}
                className="w-full min-h-[46px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-sm font-num text-[#F3F6FA]"
              />
              {packageError && (
                <p role="alert" className="mt-1 text-xs text-[#F43F5E]">
                  {packageError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="apk-ver-name" className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Version name
                </label>
                <input
                  id="apk-ver-name"
                  type="text"
                  maxLength={16}
                  value={config.versionName}
                  onChange={(e) => onUpdateConfig({versionName: e.target.value})}
                  className="w-full min-h-[46px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-sm font-num text-[#F3F6FA]"
                />
              </div>
              <div>
                <label htmlFor="apk-ver-code" className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Version code
                </label>
                <input
                  id="apk-ver-code"
                  type="number"
                  min={1}
                  step={1}
                  value={config.versionCode}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (Number.isInteger(parsed) && parsed >= 1) {
                      onUpdateConfig({versionCode: parsed});
                    }
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-sm font-num text-[#F3F6FA]"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F3F6FA]">Save history on device</p>
                <p className="text-xs text-[#94A3B8]">
                  Uses Android SharedPreferences instead of resetting on close.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.includePersistence}
                aria-label="Include SharedPreferences persistence in Android starter"
                onClick={() => onUpdateConfig({includePersistence: !config.includePersistence})}
                className={`w-12 h-7 rounded-full p-1 flex items-center shrink-0 transition-colors cursor-pointer ${
                  config.includePersistence
                    ? 'bg-[#22E584] justify-end'
                    : 'bg-[#181E27] border border-[#222B38] justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full transition-colors ${
                    config.includePersistence ? 'bg-[#05130B]' : 'bg-[#94A3B8]'
                  }`}
                />
              </button>
            </div>
          </div>

          {downloadError && (
            <p role="alert" className="mt-4 text-xs text-[#F43F5E]">
              {downloadError}
            </p>
          )}

          <button
            type="button"
            disabled={downloading || Boolean(packageError)}
            onClick={() => void handleDownload()}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#22E584] text-sm font-semibold text-[#05130B] hover:bg-[#36ec91] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-[transform,background-color] duration-150 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{downloading ? 'Building ZIP...' : 'Download Android Studio ZIP'}</span>
          </button>

          <p className="mt-3 text-xs text-[#94A3B8] font-num">
            {files.length} files · compileSdk 35 · targetSdk 35 · minSdk 26
          </p>

          {/* Build APK checklist */}
          <div className="mt-6 pt-5 border-t border-[#222B38]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#F3F6FA]">How to compile the APK</h3>
              <div
                role="group"
                aria-label="Choose APK build method"
                className="inline-flex p-0.5 rounded-lg bg-[#090B0E] border border-[#222B38]"
              >
                <button
                  type="button"
                  aria-pressed={buildMethod === 'github'}
                  onClick={() => setBuildMethod('github')}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    buildMethod === 'github'
                      ? 'bg-[#181E27] text-[#F3F6FA]'
                      : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                  }`}
                >
                  GitHub (No PC)
                </button>
                <button
                  type="button"
                  aria-pressed={buildMethod === 'studio'}
                  onClick={() => setBuildMethod('studio')}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    buildMethod === 'studio'
                      ? 'bg-[#181E27] text-[#F3F6FA]'
                      : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                  }`}
                >
                  Android Studio
                </button>
              </div>
            </div>
            <ol className="mt-3 space-y-2.5">
              {activeSteps.map((step, index) => {
                const key = `${buildMethod}-${index}`;
                const done = checkedSteps.includes(key);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => toggleStep(key)}
                      aria-pressed={done}
                      className="w-full text-left flex items-start gap-2.5 text-xs text-[#94A3B8] hover:text-[#F3F6FA] cursor-pointer py-0.5"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 font-num text-[11px] ${
                          done
                            ? 'bg-[#22E584] border-[#22E584] text-[#05130B]'
                            : 'bg-[#181E27] border-[#222B38] text-[#94A3B8]'
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" /> : index + 1}
                      </span>
                      <span className={done ? 'line-through text-[#94A3B8]/70' : ''}>{step}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Source Previewer */}
        <section className="lg:col-span-7 rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Preview file source"
              className="inline-flex p-1 rounded-xl bg-[#090B0E] border border-[#222B38]"
            >
              <button
                type="button"
                aria-pressed={previewTab === 'generated'}
                onClick={() => setPreviewTab('generated')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  previewTab === 'generated'
                    ? 'bg-[#181E27] text-[#F3F6FA]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                Generated project
              </button>
              <button
                type="button"
                aria-pressed={previewTab === 'attached'}
                onClick={() => setPreviewTab('attached')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  previewTab === 'attached'
                    ? 'bg-[#181E27] text-[#F3F6FA]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                Uploaded files
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#181E27] border border-[#222B38] text-xs font-semibold text-[#F3F6FA] hover:bg-[#222B38] whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#22E584]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy file</span>
                </>
              )}
            </button>
          </div>

          {previewTab === 'generated' ? (
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-2">
              {files.map((file, idx) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-num whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    idx === selectedIndex
                      ? 'bg-[#181E27] text-[#22E584] border border-[#222B38]'
                      : 'text-[#94A3B8] hover:text-[#F3F6FA] hover:bg-[#181E27]/60'
                  }`}
                >
                  {file.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex gap-1.5">
              <button
                type="button"
                onClick={() => setAttachedFile('manifest')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-num whitespace-nowrap cursor-pointer ${
                  attachedFile === 'manifest'
                    ? 'bg-[#181E27] text-[#22E584] border border-[#222B38]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                AndroidManifest.xml
              </button>
              <button
                type="button"
                onClick={() => setAttachedFile('readme')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-num whitespace-nowrap cursor-pointer ${
                  attachedFile === 'readme'
                    ? 'bg-[#181E27] text-[#22E584] border border-[#222B38]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                README.md
              </button>
            </div>
          )}

          <p className="mt-2 text-[11px] font-num text-[#94A3B8] truncate">
            {previewTab === 'generated'
              ? `sumya-auto-accept-android/${currentFile.path}`
              : attachedFile === 'manifest'
                ? 'Original attached AndroidManifest.xml (note: starter switches theme to Material3 Dark for AppCompatActivity)'
                : 'Original attached README.md'}
          </p>

          <pre className="mt-2 rounded-xl bg-[#090B0E] border border-[#222B38] p-4 text-xs font-num text-[#F3F6FA]/90 overflow-auto max-h-[500px] leading-relaxed">
            <code>{displayedCode}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
