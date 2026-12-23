import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'services/axios-instance';

const CATEGORY_QUERY_KEY = ['categories'];
const CACHE_KEY_LOCAL = 'harmony_categories_cache';

const fetchCategories = async () => {
    const res = await axios.get('api/category-packet');
    if (res.data?.data) {
        localStorage.setItem(CACHE_KEY_LOCAL, JSON.stringify(res.data.data));
    }
    return res.data?.data || [];
};

const useCategory = (authenticated) => {
    const queryClient = useQueryClient();

    // Ambil seluruh katalog sekali saja; pencarian dilakukan lokal (0 ms) di OrderPackageGrid.
    const {
        data: category,
        isLoading,
        isError,
        refetch
    } = useQuery({
        queryKey: CATEGORY_QUERY_KEY,
        queryFn: fetchCategories,
        enabled: !!authenticated,
        staleTime: 10 * 60 * 1000,
        // Tampilkan cache localStorage segera sambil tetap menyegarkan dari server di latar belakang
        initialData: () => {
            try {
                const cached = localStorage.getItem(CACHE_KEY_LOCAL);
                return cached ? JSON.parse(cached) : undefined;
            } catch {
                return undefined;
            }
        },
        initialDataUpdatedAt: 0,
    });

    // Dipertahankan sebagai no-op agar kompatibel jika ada pemanggil lama
    const searchCategory = useCallback(() => {}, []);

    const refreshCategories = useCallback(
        () => queryClient.invalidateQueries({ queryKey: CATEGORY_QUERY_KEY }),
        [queryClient]
    );

    return useMemo(() => ({
        category,
        isLoading,
        isError,
        getCategory: refetch,
        searchCategory,
        refreshCategories,
    }), [category, isLoading, isError, refetch, searchCategory, refreshCategories]);
};

export default useCategory;