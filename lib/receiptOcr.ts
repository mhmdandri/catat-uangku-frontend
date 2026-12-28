export type OcrProgress = {
  status: string;
  progress: number; // 0 to 100
};

type ProgressCallback = (info: OcrProgress) => void;

type TesseractWorker = Awaited<
  ReturnType<(typeof import("tesseract.js"))["createWorker"]>
>;

let cachedWorker: TesseractWorker | null = null;
let cachedWorkerPromise: Promise<TesseractWorker> | null = null;
let activeProgressCallback: ProgressCallback | null = null;
let activeMaxProgress = 15;

/**
 * Resize and lightly enhance contrast (grayscale) in browser canvas
 * so thermal receipts read much more accurately with Tesseract.js.
 */
async function preprocessReceiptImage(file: File): Promise<Blob> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar struk."));
      el.src = imageUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung pemrosesan gambar.");
    }

    ctx.drawImage(img, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;

    // Subtle grayscale + contrast boost for faded thermal receipts
    const contrast = 1.25;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const boosted = Math.max(0, Math.min(255, (gray - 128) * contrast + 128));
      d[i] = boosted;
      d[i + 1] = boosted;
      d[i + 2] = boosted;
    }
    ctx.putImageData(imgData, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gagal mengonversi gambar struk."));
        },
        "image/png",
        0.92
      );
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function getSharedWorker(): Promise<TesseractWorker> {
  if (cachedWorker) return cachedWorker;
  if (cachedWorkerPromise) return cachedWorkerPromise;

  cachedWorkerPromise = (async () => {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker(["ind", "eng"], undefined, {
      logger: (msg) => {
        if (typeof msg.progress !== "number" || !activeProgressCallback) return;
        const p = Math.max(0, Math.min(1, msg.progress));
        let mapped = activeMaxProgress;
        let label = "Menyiapkan mesin OCR...";

        switch (msg.status) {
          case "loading tesseract core":
          case "initializing tesseract":
            mapped = Math.round(15 + p * 15);
            label = "Memuat mesin OCR lokal...";
            break;
          case "loading language traineddata":
          case "loading language traineddata (from cache)":
            mapped = Math.round(30 + p * 20);
            label = "Menyiapkan data bahasa...";
            break;
          case "initializing api":
            mapped = Math.round(50 + p * 10);
            label = "Menyiapkan pembaca struk...";
            break;
          case "recognizing text":
            mapped = Math.round(60 + p * 39);
            label = "Membaca teks struk...";
            break;
          default:
            mapped = Math.round(15 + p * 45);
            break;
        }

        // Guarantee strictly monotonic progress (never jumps backward)
        activeMaxProgress = Math.min(99, Math.max(activeMaxProgress, mapped));
        activeProgressCallback({ status: label, progress: activeMaxProgress });
      },
    });
    cachedWorker = worker;
    return worker;
  })().catch((err) => {
    cachedWorkerPromise = null;
    throw err;
  });

  return cachedWorkerPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const OCR_INIT_TIMEOUT_MS = 25_000;
const OCR_RECOGNIZE_TIMEOUT_MS = 20_000;
const OCR_TIMEOUT_MESSAGE =
  "Proses baca struk terlalu lama (koneksi agak lambat). Coba lagi nanti atau ketik catat manual ke Nata ya.";

export async function extractReceiptText(
  file: File,
  onProgress?: ProgressCallback
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar (JPG, PNG, atau WebP).");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Ukuran gambar maksimal 8 MB.");
  }

  activeProgressCallback = onProgress ?? null;
  activeMaxProgress = 10;

  try {
    onProgress?.({ status: "Menyiapkan gambar struk...", progress: 5 });
    const processedBlob = await preprocessReceiptImage(file);

    if (cachedWorker) {
      activeMaxProgress = 58;
      onProgress?.({ status: "Membaca teks struk...", progress: 58 });
    } else {
      activeMaxProgress = 15;
      onProgress?.({ status: "Memuat mesin OCR lokal...", progress: 15 });
    }

    const worker = await withTimeout(
      getSharedWorker(),
      OCR_INIT_TIMEOUT_MS,
      OCR_TIMEOUT_MESSAGE
    );
    const result = await withTimeout(
      worker.recognize(processedBlob),
      OCR_RECOGNIZE_TIMEOUT_MS,
      OCR_TIMEOUT_MESSAGE
    );
    const cleaned = (result.data.text ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join("\n")
      .slice(0, 1200);

    if (!cleaned) {
      throw new Error(
        "Teks struk tidak terbaca. Coba foto ulang atau ketik catat manual ke Nata ya."
      );
    }

    onProgress?.({ status: "Selesai!", progress: 100 });
    return cleaned;
  } finally {
    activeProgressCallback = null;
  }
}
