import axios from "axios";

export type ErrorContext =
  | "general"
  | "auth-login"
  | "auth-register"
  | "auth-oauth"
  | "auth-google-setup"
  | "auth-forgot-password"
  | "auth-reset-password"
  | "auth-verify-email"
  | "auth-resend-verification"
  | "password-change"
  | "profile"
  | "avatar"
  | "account"
  | "category"
  | "transaction"
  | "transfer"
  | "group"
  | "invitation"
  | "notification";

export type FriendlyErrorOptions = {
  fallback: string;
  context?: ErrorContext;
  status?: number;
};

type ExtractedErrorInfo = {
  status?: number;
  rawText: string;
  isTimeout: boolean;
  isNetworkError: boolean;
};

function extractRawInfo(
  error: unknown,
  statusOverride?: number
): ExtractedErrorInfo {
  if (axios.isAxiosError(error)) {
    const status = statusOverride ?? error.response?.status;
    const data = error.response?.data as
      | { error?: unknown; message?: unknown }
      | string
      | undefined;

    let rawText = "";
    if (typeof data === "string") {
      rawText = data;
    } else if (data && typeof data === "object") {
      if (typeof data.error === "string") rawText = data.error;
      else if (typeof data.message === "string") rawText = data.message;
    }

    const isTimeout = error.code === "ECONNABORTED";
    const isNetworkError = !error.response && !isTimeout;
    return { status, rawText, isTimeout, isNetworkError };
  }

  if (typeof error === "string") {
    return {
      status: statusOverride,
      rawText: error,
      isTimeout: false,
      isNetworkError: false,
    };
  }

  return {
    status: statusOverride,
    rawText: "",
    isTimeout: false,
    isNetworkError: false,
  };
}

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

function matchContextMessage(
  context: ErrorContext,
  status: number | undefined,
  lowerRaw: string
): string | null {
  switch (context) {
    case "auth-login": {
      if (
        includesAny(lowerRaw, [
          "belum diverifikasi",
          "email_not_verified",
          "verifikasi akun",
        ])
      ) {
        return "Email belum diverifikasi. Silakan cek kotak masuk email Anda untuk verifikasi akun.";
      }
      if (
        status === 403 ||
        includesAny(lowerRaw, ["verifikasi keamanan", "turnstile"])
      ) {
        return "Verifikasi keamanan gagal. Silakan selesaikan verifikasi lalu coba lagi.";
      }
      if (includesAny(lowerRaw, ["google", "oauth", "tanpa password"])) {
        return "Akun ini terdaftar menggunakan Google. Silakan masuk dengan Google.";
      }
      if (
        status === 400 ||
        status === 401 ||
        status === 404 ||
        includesAny(lowerRaw, [
          "invalid",
          "salah",
          "credential",
          "password",
          "email",
          "not found",
          "tidak ditemukan",
        ])
      ) {
        return "Email atau password yang Anda masukkan salah.";
      }
      return null;
    }

    case "auth-register": {
      if (
        status === 403 ||
        includesAny(lowerRaw, ["verifikasi keamanan", "turnstile"])
      ) {
        return "Verifikasi keamanan gagal. Silakan selesaikan verifikasi lalu coba lagi.";
      }
      if (
        status === 409 ||
        includesAny(lowerRaw, [
          "already",
          "exists",
          "sudah terdaftar",
          "sudah digunakan",
          "duplicate",
          "unique",
        ])
      ) {
        return "Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.";
      }
      if (includesAny(lowerRaw, ["email"])) {
        return "Format email tidak valid. Silakan periksa kembali.";
      }
      if (includesAny(lowerRaw, ["password"])) {
        return "Password minimal 6 karakter dan harus sesuai dengan konfirmasi.";
      }
      return null;
    }

    case "auth-oauth": {
      if (includesAny(lowerRaw, ["cancel", "access_denied", "batal"])) {
        return "Login dengan Google dibatalkan.";
      }
      if (
        status === 409 ||
        includesAny(lowerRaw, ["already", "exists", "sudah terdaftar", "conflict"])
      ) {
        return "Email ini sudah terdaftar dengan metode lain. Silakan masuk menggunakan email dan password.";
      }
      if (
        includesAny(lowerRaw, ["state", "expired", "kedaluwarsa", "invalid", "token"])
      ) {
        return "Sesi login Google tidak valid atau telah kedaluwarsa. Silakan coba lagi.";
      }
      return null;
    }

    case "auth-google-setup": {
      if (
        status === 409 ||
        includesAny(lowerRaw, ["already", "exists", "sudah terdaftar", "conflict"])
      ) {
        return "Akun dengan email ini sudah terdaftar. Silakan masuk langsung.";
      }
      if (
        status === 401 ||
        includesAny(lowerRaw, ["token", "expired", "kedaluwarsa", "sesi"])
      ) {
        return "Sesi pendaftaran Google tidak ditemukan atau telah kedaluwarsa. Silakan ulangi login dengan Google.";
      }
      if (includesAny(lowerRaw, ["password"])) {
        return "Password minimal 6 karakter dan harus sesuai dengan konfirmasi.";
      }
      if (includesAny(lowerRaw, ["name", "nama", "username"])) {
        return "Nama pengguna tidak valid. Silakan periksa kembali.";
      }
      return null;
    }

    case "auth-forgot-password": {
      if (includesAny(lowerRaw, ["email"])) {
        return "Format email tidak valid. Silakan periksa kembali.";
      }
      return null;
    }

    case "auth-reset-password": {
      if (
        status === 401 ||
        status === 404 ||
        includesAny(lowerRaw, [
          "token",
          "expired",
          "kedaluwarsa",
          "kadaluarsa",
          "used",
          "terpakai",
          "tidak valid",
          "invalid",
        ])
      ) {
        return "Link reset password tidak valid atau sudah kedaluwarsa. Silakan ajukan permintaan baru.";
      }
      if (includesAny(lowerRaw, ["password"])) {
        return "Password baru minimal 6 karakter dan harus sesuai dengan konfirmasi.";
      }
      return null;
    }

    case "auth-verify-email": {
      if (
        status === 400 ||
        status === 404 ||
        includesAny(lowerRaw, [
          "token",
          "expired",
          "kedaluwarsa",
          "kadaluarsa",
          "tidak valid",
          "invalid",
        ])
      ) {
        return "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Silakan kirim ulang email verifikasi.";
      }
      return null;
    }

    case "auth-resend-verification": {
      if (
        status === 429 ||
        includesAny(lowerRaw, ["tunggu", "cooldown", "terlalu cepat"])
      ) {
        return "Mohon tunggu 1 menit sebelum mengirim ulang email verifikasi.";
      }
      if (status === 400 && includesAny(lowerRaw, ["email tidak valid"])) {
        return "Format email tidak valid. Silakan periksa kembali.";
      }
      if (status !== undefined && status >= 500) {
        return "Gagal mengirim email verifikasi. Silakan coba lagi beberapa saat lagi.";
      }
      return null;
    }

    case "password-change": {
      if (
        includesAny(lowerRaw, ["same", "sama dengan password lama", "tidak boleh sama"])
      ) {
        return "Password baru tidak boleh sama dengan password saat ini.";
      }
      if (
        includesAny(lowerRaw, ["confirm", "konfirmasi", "tidak cocok", "mismatch"])
      ) {
        return "Konfirmasi password baru tidak sesuai.";
      }
      if (
        status === 401 ||
        includesAny(lowerRaw, [
          "old",
          "lama",
          "current",
          "salah",
          "wrong",
          "incorrect",
          "invalid password",
        ])
      ) {
        return "Password saat ini tidak sesuai.";
      }
      return null;
    }

    case "avatar": {
      if (
        status === 413 ||
        includesAny(lowerRaw, ["besar", "large", "size", "ukuran", "max", "limit"])
      ) {
        return "Ukuran file foto terlalu besar. Pilih gambar dengan ukuran lebih kecil.";
      }
      if (
        includesAny(lowerRaw, [
          "format",
          "tipe",
          "type",
          "mime",
          "ext",
          "image",
          "gambar",
          "jpg",
          "png",
          "webp",
        ])
      ) {
        return "Format file tidak didukung. Gunakan gambar berformat JPG, PNG, atau WebP.";
      }
      return null;
    }

    case "account": {
      if (
        includesAny(lowerRaw, [
          "transaksi",
          "transaction",
          "riwayat",
          "foreign key",
          "fk_",
        ])
      ) {
        return "Rekening tidak dapat dihapus karena masih memiliki riwayat transaksi.";
      }
      if (
        status === 409 ||
        includesAny(lowerRaw, [
          "sudah ada",
          "sudah terdaftar",
          "sudah digunakan",
          "duplicate",
          "already exists",
          "23505",
        ])
      ) {
        if (includesAny(lowerRaw, ["nomor", "number"])) {
          return "Nomor rekening sudah terdaftar. Silakan periksa kembali.";
        }
        return "Rekening dengan data tersebut sudah ada.";
      }
      if (status === 400 && includesAny(lowerRaw, ["nomor", "number"])) {
        return "Nomor rekening tidak valid (maksimal 50 karakter).";
      }
      if (status === 400 && includesAny(lowerRaw, ["nama", "name"])) {
        return "Nama rekening wajib diisi.";
      }
      if (status === 400 && includesAny(lowerRaw, ["tipe", "type"])) {
        return "Tipe rekening tidak valid.";
      }
      return null;
    }

    case "category": {
      if (
        includesAny(lowerRaw, [
          "transaksi",
          "transaction",
          "digunakan",
          "constraint",
          "foreign key",
        ])
      ) {
        return "Kategori tidak dapat dihapus karena masih digunakan pada transaksi.";
      }
      if (includesAny(lowerRaw, ["bawaan", "default"])) {
        return "Kategori bawaan tidak dapat dihapus.";
      }
      if (
        status === 409 ||
        includesAny(lowerRaw, ["sudah ada", "duplicate", "already exists"])
      ) {
        return "Kategori dengan nama tersebut sudah ada.";
      }
      return null;
    }

    case "transaction": {
      if (includesAny(lowerRaw, ["saldo", "balance", "insufficient", "tidak cukup"])) {
        return "Saldo rekening tidak mencukupi untuk transaksi ini.";
      }
      if (includesAny(lowerRaw, ["tidak aktif", "inactive"])) {
        return "Rekening yang dipilih sedang tidak aktif.";
      }
      if (includesAny(lowerRaw, ["kategori", "category"])) {
        return "Kategori yang dipilih tidak valid untuk transaksi ini.";
      }
      return null;
    }

    case "transfer": {
      if (includesAny(lowerRaw, ["sama", "same account"])) {
        return "Akun asal dan akun tujuan tidak boleh sama.";
      }
      if (includesAny(lowerRaw, ["currency", "mata uang"])) {
        return "Transfer hanya dapat dilakukan antar rekening dengan mata uang yang sama.";
      }
      if (includesAny(lowerRaw, ["saldo", "balance", "insufficient", "tidak cukup"])) {
        return "Saldo rekening asal tidak mencukupi untuk transfer ini.";
      }
      if (includesAny(lowerRaw, ["tidak aktif", "inactive"])) {
        return "Salah satu rekening yang dipilih sedang tidak aktif.";
      }
      if (includesAny(lowerRaw, ["kategori", "category"])) {
        return "Kategori tidak dapat digunakan untuk transfer ini.";
      }
      if (
        status === 403 ||
        includesAny(lowerRaw, ["akses", "forbidden", "member", "anggota"])
      ) {
        return "Anda tidak memiliki akses ke salah satu rekening pada transfer ini.";
      }
      return null;
    }

    case "invitation": {
      if (includesAny(lowerRaw, ["diri sendiri", "yourself", "sendiri"])) {
        return "Anda tidak dapat mengundang diri sendiri.";
      }
      if (
        includesAny(lowerRaw, [
          "sudah menjadi anggota",
          "already a member",
          "already member",
          "sudah bergabung",
        ])
      ) {
        return "Pengguna tersebut sudah menjadi anggota grup ini.";
      }
      if (
        status === 409 ||
        includesAny(lowerRaw, [
          "pending",
          "sudah diundang",
          "already invited",
          "duplicate",
          "masih aktif",
        ])
      ) {
        return "Pengguna tersebut sudah memiliki undangan yang masih aktif.";
      }
      if (
        includesAny(lowerRaw, [
          "token",
          "expired",
          "kedaluwarsa",
          "kadaluarsa",
          "tidak valid",
          "invalid",
        ])
      ) {
        return "Token undangan tidak valid atau sudah kedaluwarsa.";
      }
      if (
        status === 404 ||
        includesAny(lowerRaw, ["user tidak ditemukan", "not found", "tidak ditemukan"])
      ) {
        return "Email atau undangan tidak ditemukan. Pastikan email sudah terdaftar.";
      }
      return null;
    }

    case "group": {
      if (includesAny(lowerRaw, ["owner", "pemilik"])) {
        return "Pemilik grup tidak dapat keluar dari grup.";
      }
      if (
        includesAny(lowerRaw, ["transaksi", "transaction", "rekening", "account"])
      ) {
        return "Grup tidak dapat dihapus karena masih memiliki data rekening atau transaksi.";
      }
      return null;
    }

    case "notification": {
      if (
        status === 404 ||
        includesAny(lowerRaw, ["tidak ditemukan", "not found"])
      ) {
        return "Notifikasi tidak ditemukan atau sudah dihapus.";
      }
      return null;
    }

    default:
      return null;
  }
}

/**
 * Maps any API/network/runtime error into a curated, user-friendly Indonesian message.
 * Never returns raw backend error text or technical Axios/JavaScript error strings.
 */
export function getFriendlyErrorMessage(
  error: unknown,
  options: FriendlyErrorOptions
): string {
  const { fallback, context = "general", status: statusOverride } = options;
  const { status, rawText, isTimeout, isNetworkError } = extractRawInfo(
    error,
    statusOverride
  );

  if (isTimeout) {
    return "Permintaan memakan waktu terlalu lama. Silakan coba lagi.";
  }
  if (isNetworkError) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.";
  }

  const lowerRaw = rawText.toLowerCase();
  const contextMatch = matchContextMessage(context, status, lowerRaw);
  if (contextMatch) {
    return contextMatch;
  }

  if (status === 401) {
    return "Sesi Anda telah berakhir. Silakan masuk kembali.";
  }
  if (status === 403) {
    return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
  }
  if (status === 404) {
    return "Data yang diminta tidak ditemukan.";
  }
  if (status === 409) {
    return "Data sudah ada atau terjadi konflik. Silakan periksa kembali.";
  }
  if (status === 413) {
    return "Ukuran file terlalu besar. Silakan pilih file yang lebih kecil.";
  }
  if (status === 429) {
    return "Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba lagi.";
  }
  if (typeof status === "number" && status >= 500) {
    return "Terjadi gangguan pada server. Silakan coba beberapa saat lagi.";
  }

  return fallback;
}

/** Maps OAuth callback/redirect error query params to a user-friendly message. */
export function getFriendlyOAuthErrorMessage(rawError?: string | null): string {
  return getFriendlyErrorMessage(rawError ?? "", {
    context: "auth-oauth",
    fallback: "Gagal masuk dengan Google. Silakan coba lagi.",
  });
}
