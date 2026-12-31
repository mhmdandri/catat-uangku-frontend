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

function computeOtsuThreshold(histogram: Uint32Array, total: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i += 1) sum += i * histogram[i];
  let sumBackground = 0;
  let weightBackground = 0;
  let maxVariance = -1;
  let threshold = 127;

  for (let i = 0; i < 256; i += 1) {
    weightBackground += histogram[i];
    if (weightBackground === 0) continue;
    const weightForeground = total - weightBackground;
    if (weightForeground === 0) break;
    sumBackground += i * histogram[i];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sum - sumBackground) / weightForeground;
    const between =
      weightBackground *
      weightForeground *
      (meanBackground - meanForeground) *
      (meanBackground - meanForeground);
    if (between > maxVariance) {
      maxVariance = between;
      threshold = i;
    }
  }
  return threshold;
}

/**
 * Resize + enhance struk di browser canvas sebelum Tesseract:
 * - struk kecil di-upscale hingga ~1400px agar huruf lebih terbaca
 * - grayscale + peregangan kontras (percentile 1%-99%)
 * - mode "enhanced" memakai threshold Otsu untuk retry saat hasil pertama kosong
 */
async function preprocessReceiptImage(
  file: File,
  enhanced = false
): Promise<Blob> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar struk."));
      el.src = imageUrl;
    });

    const maxDim = 2000;
    const maxSide = Math.max(img.width, img.height);
    let scale = Math.min(1, maxDim / Math.max(1, maxSide));
    if (maxSide > 0 && maxSide < 1100) {
      scale = Math.min(2, 1400 / maxSide);
    }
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
    const histogram = new Uint32Array(256);
    const grays = new Uint8Array(width * height);

    for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
      const gray = Math.max(
        0,
        Math.min(255, Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]))
      );
      grays[p] = gray;
      histogram[gray] += 1;
    }

    const total = width * height;
    let mapped = grays;
    if (enhanced) {
      const threshold = computeOtsuThreshold(histogram, total);
      mapped = new Uint8Array(total);
      for (let p = 0; p < total; p += 1) {
        mapped[p] = grays[p] <= threshold ? 0 : 255;
      }
    } else {
      // Peregangan kontras berbasis percentile 1%-99% agar kertas tetap putih
      // dan tulisan struk lebih tegas tanpa membuang detail.
      let low = 0;
      let acc = 0;
      const lowTarget = total * 0.01;
      for (let i = 0; i < 256; i += 1) {
        acc += histogram[i];
        if (acc >= lowTarget) {
          low = i;
          break;
        }
      }
      let high = 255;
      acc = 0;
      for (let i = 255; i >= 0; i -= 1) {
        acc += histogram[i];
        if (acc >= lowTarget) {
          high = i;
          break;
        }
      }
      if (high - low >= 12) {
        mapped = new Uint8Array(total);
        const range = high - low;
        for (let p = 0; p < total; p += 1) {
          mapped[p] = Math.max(
            0,
            Math.min(255, Math.round(((grays[p] - low) * 255) / range))
          );
        }
      }
    }

    for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
      const v = mapped[p];
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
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

/**
 * Preprocess khusus retry struk panjang/termal: crop bagian bawah (mulai 40%
 * tinggi) agar area item+total lebih besar, upscale, contrast stretch, lalu
 * sharpening ringan. Dipakai bersama PSM SPARSE_TEXT.
 */
async function preprocessReceiptImageRetry(file: File): Promise<Blob> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar struk."));
      el.src = imageUrl;
    });

    const srcX = 0;
    const srcY = Math.floor(img.height * 0.4);
    const srcW = img.width;
    const srcH = Math.max(1, img.height - srcY);
    const maxDim = 2400;
    const scale = Math.min(2, maxDim / Math.max(1, Math.max(srcW, srcH)));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung pemrosesan gambar.");
    }
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    const total = width * height;
    const grays = new Uint8Array(total);
    const histogram = new Uint32Array(256);

    for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
      const gray = Math.max(
        0,
        Math.min(255, Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]))
      );
      grays[p] = gray;
      histogram[gray] += 1;
    }

    // Percentile stretch 0.5% - 99.5%
    const clip = 0.005;
    let low = 0;
    let acc = 0;
    const lowTarget = total * clip;
    for (let i = 0; i < 256; i += 1) {
      acc += histogram[i];
      if (acc >= lowTarget) {
        low = i;
        break;
      }
    }
    let high = 255;
    acc = 0;
    for (let i = 255; i >= 0; i -= 1) {
      acc += histogram[i];
      if (acc >= lowTarget) {
        high = i;
        break;
      }
    }
    const stretched = new Uint8Array(total);
    if (high - low >= 12) {
      const range = high - low;
      for (let p = 0; p < total; p += 1) {
        stretched[p] = Math.max(
          0,
          Math.min(255, Math.round(((grays[p] - low) * 255) / range))
        );
      }
    } else {
      stretched.set(grays);
    }

    // Sharpening ringan 3x3: center*5 - kiri - kanan - atas - bawah.
    const sharpened = new Uint8Array(total);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = y * width + x;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
          sharpened[idx] = stretched[idx];
          continue;
        }
        const v =
          5 * stretched[idx] -
          stretched[idx - 1] -
          stretched[idx + 1] -
          stretched[idx - width] -
          stretched[idx + width];
        sharpened[idx] = Math.max(0, Math.min(255, v));
      }
    }

    for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
      const v = sharpened[p];
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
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
    await worker.setParameters({
      preserve_interword_spaces: "1",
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
const OCR_RETRY_TIMEOUT_MS = 15_000;
const RECEIPT_KEYWORD_RE =
  /(?:^|[^a-z])(total|subtotal|grand|jumlah|bayar|tunai|cash(?:less)?|kembali|change|sale|qris|gopay|debit)(?:$|[^a-z])/i;
const OCR_TIMEOUT_MESSAGE =
  "Proses baca struk terlalu lama (koneksi agak lambat). Coba lagi nanti atau ketik catat manual ke Nata ya.";

/**
 * Merapikan teks OCR tanpa memotong isi struk:
 * - spasi/tab berlebih diringkas menjadi satu spasi, mis. "jeruk     bali" -> "jeruk bali"
 * - baris kosong dibuang
 * - isi pembelian tetap utuh (tidak ada bagian tengah/akhir yang dipotong)
 */
export function compactOcrText(raw: string): string {
  return raw
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

function mergeOcrTexts(primary: string, extra: string): string {
  const baseLines = primary
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const seen = new Set(baseLines);
  const merged = [...baseLines];
  for (const rawLine of extra.split("\n")) {
    const line = rawLine.trim();
    if (!line || seen.has(line)) continue;
    merged.push(line);
  }
  return merged.join("\n");
}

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
    let cleaned = compactOcrText(result.data.text ?? "");

    // Retry sekali dengan versi kontras tinggi (threshold Otsu) bila hasil
    // pertama kosong, terlalu pendek, tidak memuat angka, atau tidak memuat
    // kata kunci nominal struk (total/bayar/tunai/pajak/etc).
    const scoreText = (text: string) => text.length + (/\d/.test(text) ? 100 : 0);
    const hasReceiptKeyword = RECEIPT_KEYWORD_RE.test(cleaned);
    if (cleaned.length < 25 || !/\d/.test(cleaned) || !hasReceiptKeyword) {
      onProgress?.({ status: "Memindai ulang bagian bawah struk...", progress: 90 });
      try {
        const enhancedBlob = await preprocessReceiptImageRetry(file);
        const { PSM } = await import("tesseract.js");
        let retryText = "";
        try {
          await worker.setParameters({
            preserve_interword_spaces: "1",
            tessedit_pageseg_mode: PSM.SPARSE_TEXT,
          });
          const retry = await withTimeout(
            worker.recognize(enhancedBlob),
            OCR_RETRY_TIMEOUT_MS,
            OCR_TIMEOUT_MESSAGE
          );
          retryText = compactOcrText(retry.data.text ?? "");
        } finally {
          try {
            await worker.setParameters({
              preserve_interword_spaces: "1",
              tessedit_pageseg_mode: PSM.AUTO,
            });
          } catch {
            // Abaikan kegagalan restore parameter.
          }
        }
        const retryScore = scoreText(retryText);
        if (
          retryScore > scoreText(cleaned) ||
          (hasReceiptKeyword === false && RECEIPT_KEYWORD_RE.test(retryText))
        ) {
          cleaned = mergeOcrTexts(cleaned, retryText);
        }
      } catch (err) {
        console.warn("[OCR] percobaan crop bawah gagal:", err);
      }
    }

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
