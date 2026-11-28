import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Copy, QrCode, ScanLine, Upload } from 'lucide-preact';
import { impactLight, impactMedium, notifySuccess, notifyWarning } from '../lib/haptics';
import { getDict, lang } from '../lib/i18n';
import { decodeQrSyncCode, encodeQrSyncCode, generateQrDataUrl } from '../lib/qrSync';
import {
  applyQrSyncPayload,
  envelopes,
  jars,
  recurringRules,
  settings,
} from '../store/walletomyStore';
import { ModalSheet } from './ui/ModalSheet';

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

export function QrSyncPanel() {
  const dict = getDict(lang.value);
  const s = settings.value;
  const envList = envelopes.value;
  const jarList = jars.value;
  const ruleList = recurringRules.value;

  const syncCode = encodeQrSyncCode({
    settings: s,
    envelopes: envList,
    jars: jarList,
    recurringRules: ruleList,
  });

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [importErr, setImportErr] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void generateQrDataUrl(syncCode).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [syncCode]);

  const handleCopyCode = async () => {
    void impactLight();
    try {
      await navigator.clipboard.writeText(syncCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: open modal so user can copy manually if clipboard blocked
      setCodeDraft(syncCode);
      setImportOpen(true);
    }
  };

  const applyCodeText = async (raw: string) => {
    setImportErr(null);
    try {
      const payload = decodeQrSyncCode(raw);
      await applyQrSyncPayload(payload);
      void notifySuccess();
      setImportOpen(false);
      setCodeDraft('');
    } catch (err) {
      void notifyWarning();
      setImportErr(err instanceof Error ? err.message : dict.qrSync.invalidCodeErr);
    }
  };

  const handleQrImagePick = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setImportErr(null);
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (!DetectorCtor) {
      setImportErr(dict.qrSync.detectorUnsupported);
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      bitmap.close?.();
      const raw = results.find((r) => r.rawValue)?.rawValue;
      if (!raw) {
        setImportErr(dict.qrSync.invalidCodeErr);
        return;
      }
      await applyCodeText(raw);
    } catch {
      setImportErr(dict.qrSync.invalidCodeErr);
    }
  };

  return (
    <section data-tour="qr-sync" class="riso-card p-4 space-y-3">
      <div>
        <span class="riso-pill text-[10px] bg-lilac text-lilac-ink">
          <QrCode class="w-3 h-3" strokeWidth={2.25} />
          <span>{dict.qrSync.badge}</span>
        </span>
        <h2 class="font-display text-base font-bold text-ink mt-1.5">{dict.qrSync.title}</h2>
        <p class="text-xs text-ink-muted">{dict.qrSync.subtitle}</p>
      </div>

      <div class="riso-well p-3 flex flex-col sm:flex-row items-center gap-3.5">
        {qrDataUrl && (
          <div class="bg-surface border border-border rounded-2xl p-2 shrink-0">
            <img
              src={qrDataUrl}
              alt="Walletomy Offline QR Sync Code"
              class="w-36 h-36 block rounded-lg"
            />
          </div>
        )}

        <div class="w-full space-y-2">
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            class="riso-btn w-full bg-lilac text-lilac-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {copied ? <Check class="w-4 h-4" /> : <Copy class="w-4 h-4" />}
            <span>{copied ? dict.qrSync.copiedLabel : dict.qrSync.copyCodeBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void impactLight();
              setImportErr(null);
              setImportOpen(true);
            }}
            class="riso-btn w-full bg-surface border border-border text-ink py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <ScanLine class="w-4 h-4" strokeWidth={2.25} />
            <span>{dict.qrSync.importBtn}</span>
          </button>
        </div>
      </div>

      <ModalSheet
        open={importOpen}
        onClose={() => setImportOpen(false)}
        badge={dict.qrSync.modalBadge}
        badgeClass="bg-lilac text-lilac-ink"
        title={dict.qrSync.modalTitle}
      >
        <p class="text-xs text-ink-muted leading-relaxed">{dict.qrSync.modalHint}</p>

        <textarea
          rows={4}
          value={codeDraft}
          onInput={(e) => setCodeDraft((e.target as HTMLTextAreaElement).value)}
          placeholder={dict.qrSync.codePlaceholder}
          class="w-full bg-surface-soft border border-border rounded-2xl p-3 mono-num text-xs font-medium text-ink placeholder:text-ink-muted/65 focus:outline-none focus:bg-surface"
        />

        {importErr && (
          <div class="bg-terracotta rounded-2xl px-3 py-2 text-xs font-bold text-terracotta-ink">
            {importErr}
          </div>
        )}

        <div class="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              void impactLight();
              imageInputRef.current?.click();
            }}
            class="riso-btn px-3.5 py-2 rounded-full bg-porcelain text-porcelain-ink text-xs font-bold flex items-center gap-1.5"
          >
            <Upload class="w-3.5 h-3.5" />
            <span>{dict.qrSync.scanImageBtn}</span>
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleQrImagePick(e)}
            class="hidden"
          />

          <button
            type="button"
            onClick={() => {
              void impactMedium();
              void applyCodeText(codeDraft);
            }}
            class="riso-btn px-4 py-2 rounded-full bg-ink text-white text-xs font-bold"
          >
            {dict.qrSync.applyBtn}
          </button>
        </div>
      </ModalSheet>
    </section>
  );
}
