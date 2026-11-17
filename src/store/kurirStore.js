import { create } from 'zustand';
import { toast } from 'react-toastify';
import axios from '../services/axios-instance';

const initialPage = { items: [], total: 0, page: 1, limit: 20 };

/**
 * Store fitur kurir: uang COD yang dibawa kurir, setoran ke kasir, dan saldo
 * per kurir. Owner memakai ini untuk melacak uang tunai yang ada di tangan
 * kurir dan yang sudah masuk laci.
 */
export const useKurirStore = create((set, get) => ({
  saldo: [],
  cod: initialPage,
  setoran: initialPage,
  loadingSaldo: false,
  loadingCod: false,
  loadingSetoran: false,
  submitting: false,
  filterCod: { status: '', page: 1, limit: 20 },
  filterSetoran: { status: 'Pending', page: 1, limit: 20 },

  setFilterCod: (patch) => set((s) => ({ filterCod: { ...s.filterCod, ...patch } })),
  setFilterSetoran: (patch) => set((s) => ({ filterSetoran: { ...s.filterSetoran, ...patch } })),

  fetchSaldo: async () => {
    set({ loadingSaldo: true });
    try {
      const res = await axios.get('api/v2/kurir/saldo-semua');
      set({ saldo: res.data?.data || [] });
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Gagal memuat saldo kurir');
    } finally {
      set({ loadingSaldo: false });
    }
  },

  fetchCod: async () => {
    set({ loadingCod: true });
    const f = get().filterCod;
    try {
      const res = await axios.get('api/v2/kurir/cod', {
        params: { status: f.status || undefined, page: f.page, limit: f.limit },
      });
      set({ cod: res.data || initialPage });
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Gagal memuat daftar COD');
    } finally {
      set({ loadingCod: false });
    }
  },

  fetchSetoran: async () => {
    set({ loadingSetoran: true });
    const f = get().filterSetoran;
    try {
      const res = await axios.get('api/v2/kurir/setoran', {
        params: { status: f.status || undefined, page: f.page, limit: f.limit },
      });
      set({ setoran: res.data || initialPage });
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Gagal memuat daftar setoran');
    } finally {
      set({ loadingSetoran: false });
    }
  },

  verifySetoran: async (id, accept, keterangan) => {
    set({ submitting: true });
    try {
      await axios.post(`api/v2/kurir/setoran/${id}/verify`, { accept, keterangan });
      toast.success(accept ? 'Setoran diterima, uang masuk laci kasir' : 'Setoran ditolak');
      await Promise.all([get().fetchSetoran(), get().fetchSaldo(), get().fetchCod()]);
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Gagal memverifikasi setoran');
      return false;
    } finally {
      set({ submitting: false });
    }
  },
}));
