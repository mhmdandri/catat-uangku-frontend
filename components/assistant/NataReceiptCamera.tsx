"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ImagePlus,
  Loader2,
  RefreshCw,
  SwitchCamera,
  X,
  Zap,
  ZapOff,
} from "lucide-react";

type Props = {
  onCapture: (file: File) => void;
  onPickFile: () => void;
  onClose: () => void;
};

type CameraStatus = "starting" | "ready" | "error";

type FocusCapabilities = {
  pointsOfInterest: boolean;
  modes: string[];
};

function cameraErrorMessage(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Izin kamera ditolak. Aktifkan izin kamera di browser, atau pilih file dari galeri.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "Kamera tidak ditemukan di perangkat ini. Pilih file dari galeri ya.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.";
  }
  return "Gagal membuka kamera. Pilih file dari galeri ya.";
}

export function NataReceiptCamera({ onCapture, onPickFile, onClose }: Props) {
  const [status, setStatus] = useState<CameraStatus>("starting");
  const [errorMessage, setErrorMessage] = useState("");
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [attempt, setAttempt] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [tapFocusSupported, setTapFocusSupported] = useState(false);
  const [focusRing, setFocusRing] = useState<{
    x: number;
    y: number;
    id: number;
  } | null>(null);

  const focusCapsRef = useRef<FocusCapabilities | null>(null);
  const focusRingTimerRef = useRef<number | null>(null);
  const focusRevertTimerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    const videoEl = videoRef.current;

    const start = async () => {
      try {
        if (
          typeof navigator === "undefined" ||
          typeof navigator.mediaDevices?.getUserMedia !== "function"
        ) {
          throw new DOMException("unsupported", "NotFoundError");
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoEl) {
          videoEl.srcObject = stream;
          try {
            await videoEl.play();
          } catch {
            // Autoplay bisa ditunda; muted + playsInline tetap memutar preview.
          }
        }

        const track = stream.getVideoTracks()[0];
        let canTorch = false;
        let focusCaps: FocusCapabilities = {
          pointsOfInterest: false,
          modes: [],
        };
        try {
          const caps =
            typeof track?.getCapabilities === "function"
              ? (track.getCapabilities() as MediaTrackCapabilities & {
                  torch?: boolean;
                  focusMode?: string[];
                  pointsOfInterest?: boolean;
                })
              : null;
          canTorch = Boolean(caps?.torch);
          focusCaps = {
            pointsOfInterest: Boolean(caps?.pointsOfInterest),
            modes: Array.isArray(caps?.focusMode) ? caps.focusMode : [],
          };
        } catch {
          canTorch = false;
        }
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (!cancelled) {
            setHasMultipleCameras(
              devices.filter((d) => d.kind === "videoinput").length > 1
            );
          }
        } catch {
          // Abaikan kegagalan enumerateDevices.
        }
        if (cancelled) return;
        focusCapsRef.current = focusCaps;
        setTapFocusSupported(focusCaps.pointsOfInterest);
        setTorchSupported(canTorch);
        setTorchOn(false);
        setErrorMessage("");
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        stream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setStatus("error");
        setErrorMessage(cameraErrorMessage(err));
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (focusRingTimerRef.current) window.clearTimeout(focusRingTimerRef.current);
      if (focusRevertTimerRef.current) window.clearTimeout(focusRevertTimerRef.current);
      focusRingTimerRef.current = null;
      focusRevertTimerRef.current = null;
      focusCapsRef.current = null;
      const active = streamRef.current;
      streamRef.current = null;
      active?.getTracks().forEach((track) => track.stop());
      if (videoEl) {
        videoEl.srcObject = null;
      }
    };
  }, [facingMode, attempt]);

  function stopActiveStream() {
    const active = streamRef.current;
    streamRef.current = null;
    active?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function handleClose() {
    stopActiveStream();
    onClose();
  }

  function handlePickFile() {
    stopActiveStream();
    onPickFile();
  }

  function handleRetry() {
    setStatus("starting");
    setErrorMessage("");
    setAttempt((prev) => prev + 1);
  }

  function handleSwitchCamera() {
    stopActiveStream();
    setStatus("starting");
    setErrorMessage("");
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  }

  async function handleToggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next }],
      } as unknown as MediaTrackConstraints);
      setTorchOn(next);
    } catch {
      // Perangkat tidak mengizinkan torch berubah.
    }
  }

  function clearFocusFeedback() {
    if (focusRingTimerRef.current) window.clearTimeout(focusRingTimerRef.current);
    if (focusRevertTimerRef.current) window.clearTimeout(focusRevertTimerRef.current);
    focusRingTimerRef.current = null;
    focusRevertTimerRef.current = null;
    setFocusRing(null);
  }

  async function handleTapFocus(e: ReactPointerEvent<HTMLDivElement>) {
    if (status !== "ready") return;
    const video = videoRef.current;
    const container = containerRef.current;
    const caps = focusCapsRef.current;
    const track = streamRef.current?.getVideoTracks()[0];
    if (!video || !container || !track || !caps?.pointsOfInterest) return;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    const rect = container.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    const tapY = e.clientY - rect.top;
    if (tapX < 0 || tapY < 0 || tapX > rect.width || tapY > rect.height) {
      return;
    }

    // Preview memakai object-cover; petakan titik tap ke koordinat
    // video ternormalisasi 0..1 (format pointsOfInterest).
    const coverScale = Math.max(
      rect.width / video.videoWidth,
      rect.height / video.videoHeight
    );
    const offsetX = (rect.width - video.videoWidth * coverScale) / 2;
    const offsetY = (rect.height - video.videoHeight * coverScale) / 2;
    const x = Math.min(
      1,
      Math.max(0, (tapX - offsetX) / coverScale / video.videoWidth)
    );
    const y = Math.min(
      1,
      Math.max(0, (tapY - offsetY) / coverScale / video.videoHeight)
    );

    const advanced: Record<string, unknown> = {
      pointsOfInterest: [{ x, y }],
    };
    if (caps.modes.includes("single-shot")) {
      advanced.focusMode = "single-shot";
    } else if (caps.modes.includes("manual")) {
      advanced.focusMode = "manual";
    }

    clearFocusFeedback();
    setFocusRing({ x: tapX, y: tapY, id: Date.now() });
    focusRingTimerRef.current = window.setTimeout(() => {
      setFocusRing(null);
    }, 1000);

    try {
      await track.applyConstraints({
        advanced: [advanced],
      } as unknown as MediaTrackConstraints);
      if (
        caps.modes.includes("continuous") &&
        (advanced.focusMode === "single-shot" ||
          advanced.focusMode === "manual")
      ) {
        focusRevertTimerRef.current = window.setTimeout(() => {
          const activeTrack = streamRef.current?.getVideoTracks()[0];
          if (!activeTrack) return;
          void activeTrack
            .applyConstraints({
              advanced: [{ focusMode: "continuous" }],
            } as unknown as MediaTrackConstraints)
            .catch(() => {
              // Biarkan autofocus perangkat mengatur sendiri.
            });
        }, 1400);
      }
    } catch {
      // Perangkat menolak constraint fokus; tetap pakai autofocus bawaan.
    }
  }

  function handleCapture() {
    const video = videoRef.current;
    if (!video || status !== "ready" || video.videoWidth === 0) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    // Ambil hanya area di dalam bingkai panduan agar latar belakang di luar
    // bingkai tidak mengganggu OCR. Preview memakai object-cover, jadi
    // koordinat bingkai dipetakan ke piksel video yang sedang tampil.
    let sourceX = 0;
    let sourceY = 0;
    let sourceW = vw;
    let sourceH = vh;
    const container = containerRef.current;
    const frame = frameRef.current;
    if (container && frame) {
      const c = container.getBoundingClientRect();
      const f = frame.getBoundingClientRect();
      if (c.width > 0 && c.height > 0 && f.width > 0 && f.height > 0) {
        const coverScale = Math.max(c.width / vw, c.height / vh);
        const dispW = vw * coverScale;
        const dispH = vh * coverScale;
        const offsetX = (c.width - dispW) / 2;
        const offsetY = (c.height - dispH) / 2;
        const padX = f.width * 0.02;
        const padY = f.height * 0.02;
        const left = Math.max(0, f.left - c.left - offsetX - padX);
        const top = Math.max(0, f.top - c.top - offsetY - padY);
        const right = Math.min(
          dispW,
          f.right - c.left - offsetX + padX
        );
        const bottom = Math.min(
          dispH,
          f.bottom - c.top - offsetY + padY
        );
        sourceX = Math.max(0, left / coverScale);
        sourceY = Math.max(0, top / coverScale);
        sourceW = Math.max(1, Math.min(vw - sourceX, (right - left) / coverScale));
        sourceH = Math.max(1, Math.min(vh - sourceY, (bottom - top) / coverScale));
      }
    }

    const maxDim = 2000;
    const scale = Math.min(1, maxDim / Math.max(sourceW, sourceH));
    const width = Math.max(1, Math.round(sourceW * scale));
    const height = Math.max(1, Math.round(sourceH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, sourceX, sourceY, sourceW, sourceH, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `struk-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopActiveStream();
        onCapture(file);
      },
      "image/jpeg",
      0.92
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pindai struk dengan kamera"
      className="fixed inset-0 z-[120] flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white"
    >
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-3">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup kamera"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur transition active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
        <p className="text-sm font-semibold tracking-tight">Scan Struk</p>
        <button
          type="button"
          onClick={handleToggleTorch}
          disabled={!torchSupported || status !== "ready"}
          aria-label={torchOn ? "Matikan lampu kamera" : "Nyalakan lampu kamera"}
          title={
            torchSupported
              ? torchOn
                ? "Matikan lampu"
                : "Nyalakan lampu"
              : "Lampu kamera tidak didukung perangkat ini"
          }
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 ${
            torchOn
              ? "border-amber-300/60 bg-amber-400/25 text-amber-200"
              : "border-white/15 bg-black/45 text-white"
          }`}
        >
          {torchOn ? (
            <Zap className="h-5 w-5 fill-current" />
          ) : (
            <ZapOff className="h-5 w-5" />
          )}
        </button>
      </header>

      <div
        ref={containerRef}
        onPointerDown={handleTapFocus}
        className="relative min-h-0 flex-1 touch-manipulation overflow-hidden bg-[#050a08] select-none"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label="Preview kamera struk"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />

        {focusRing && (
          <span
            key={focusRing.id}
            data-focus-ring
            aria-hidden="true"
            className="pointer-events-none absolute z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-300/90 shadow-[0_0_0_1px_rgba(0,0,0,0.35)] transition-transform duration-300 starting:scale-125"
            style={{ left: focusRing.x, top: focusRing.y }}
          >
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-emerald-300/70" />
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-emerald-300/70" />
          </span>
        )}

        {status === "ready" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 py-2">
            <div
              ref={frameRef}
              data-receipt-frame
              className="relative h-[82%] w-[94%] max-w-[420px] rounded-2xl border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.48)]"
            >
              <span className="absolute -left-1 -top-1 h-7 w-7 rounded-tl-lg border-l-4 border-t-4 border-emerald-300" />
              <span className="absolute -right-1 -top-1 h-7 w-7 rounded-tr-lg border-r-4 border-t-4 border-emerald-300" />
              <span className="absolute -bottom-1 -left-1 h-7 w-7 rounded-bl-lg border-b-4 border-l-4 border-emerald-300" />
              <span className="absolute -bottom-1 -right-1 h-7 w-7 rounded-br-lg border-b-4 border-r-4 border-emerald-300" />
              <span className="absolute inset-x-3 top-1/2 -translate-y-1/2 border-t border-dashed border-white/25" />
            </div>
            <p className="mt-3 max-w-[330px] text-center text-xs leading-relaxed text-white/85">
              Isi bingkai dengan seluruh struk. Area di dalam bingkai yang
              dipindai — bagian di luarnya tidak ikut terbaca.
              {tapFocusSupported && (
                <span className="mt-1 block text-[11px] text-emerald-300/90">
                  Ketuk area struk pada preview untuk fokus.
                </span>
              )}
            </p>
          </div>
        )}

        {status === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
            <p className="text-xs">Membuka kamera...</p>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-7 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-rose-300">
              <X className="h-6 w-6" />
            </div>
            <p className="max-w-[300px] text-sm text-white/85">{errorMessage}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Coba Lagi
              </button>
              <button
                type="button"
                onClick={handlePickFile}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Pilih File / Galeri
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className="relative z-20 flex shrink-0 items-center justify-between gap-4 bg-black px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <button
          type="button"
          onClick={handlePickFile}
          aria-label="Pilih file struk dari galeri"
          className="inline-flex h-12 min-w-12 flex-col items-center justify-center gap-1 rounded-full px-2 text-[10px] font-medium text-white/80 transition hover:text-white"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10">
            <ImagePlus className="h-5 w-5" />
          </span>
          Galeri
        </button>

        <button
          type="button"
          onClick={handleCapture}
          disabled={status !== "ready"}
          aria-label="Ambil foto struk"
          title="Ambil foto struk"
          className="inline-flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/90 bg-white/15 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <span className="h-14 w-14 rounded-full bg-white shadow-lg" />
        </button>

        {hasMultipleCameras ? (
          <button
            type="button"
            onClick={handleSwitchCamera}
            disabled={status === "starting"}
            aria-label="Ganti kamera depan atau belakang"
            className="inline-flex h-12 min-w-12 flex-col items-center justify-center gap-1 rounded-full px-2 text-[10px] font-medium text-white/80 transition hover:text-white disabled:opacity-40"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10">
              <SwitchCamera className="h-5 w-5" />
            </span>
            Tukar
          </button>
        ) : (
          <div className="h-12 w-12" aria-hidden="true" />
        )}
      </footer>
    </div>
  );
}
