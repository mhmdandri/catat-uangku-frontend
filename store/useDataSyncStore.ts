import { create } from "zustand";

interface DataSyncState {
  dataVersion: number;
  bumpDataVersion: () => void;
}

/**
 * Lightweight global signal so pages (Dashboard, Transaksi, Rekening, Laporan)
 * automatically refetch when a transaction is created outside their own modal
 * (e.g., from Nata AI Assistant's Approval Card).
 */
export const useDataSyncStore = create<DataSyncState>((set) => ({
  dataVersion: 0,
  bumpDataVersion: () => set((state) => ({ dataVersion: state.dataVersion + 1 })),
}));
