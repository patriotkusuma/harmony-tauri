import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from '../services/axios-instance';
import { toast } from 'react-toastify';
import { useMQTTRFID } from '../hooks/useMQTTRFID';

export const useRFIDManage = () => {
    const [activeMode, setActiveMode] = useState("attach"); // "attach" | "detach"
    const [searchQuery, setSearchQuery] = useState("");
    const [onlyUnlinked, setOnlyUnlinked] = useState(true);
    const [orders, setOrders] = useState([]);
    const [linkedOrders, setLinkedOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [autoAttach, setAutoAttach] = useState(true);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [loadingLinked, setLoadingLinked] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [manualUID, setManualUID] = useState("");
    const [recentActions, setRecentActions] = useState([]);
    const [errorModal, setErrorModal] = useState({ show: false, title: "", message: "" });

    const lastAutoAttemptRef = useRef("");
    const submittingRef = useRef(false);

    const showError = useCallback((title, message) => {
        setErrorModal({ show: true, title, message });
    }, []);
    const closeErrorModal = useCallback(() => {
        setErrorModal((prev) => ({ ...prev, show: false }));
    }, []);

    const {
        uid: scannedRFID, lastScan,
        connected: mqttConnected, connecting: mqttConnecting,
        clearUID: clearMqttUID,
    } = useMQTTRFID({
        enabled: true,
        onUID: (uid) => {
            setManualUID("");
            toast.info(`RFID terdeteksi: ${uid}`, { toastId: "rfid-scan-detected", autoClose: 2000 });
        },
    });

    const activeUID = (scannedRFID || manualUID).trim();

    const clearUID = useCallback(() => {
        lastAutoAttemptRef.current = "";
        setManualUID("");
        clearMqttUID();
    }, [clearMqttUID]);

    const applyManualUID = useCallback((raw) => {
        const cleaned = String(raw || "").trim();
        if (!cleaned) return;
        lastAutoAttemptRef.current = "";
        clearMqttUID();
        setManualUID(cleaned);
    }, [clearMqttUID]);

    const pushRecent = useCallback((type, orderCode, rfidCode, customerName) => {
        setRecentActions((prev) => [
            {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type,
                orderCode: orderCode || "-",
                rfidCode: rfidCode || "-",
                customerName: customerName || "",
                at: new Date(),
            },
            ...prev,
        ].slice(0, 5));
    }, []);

    const fetchLinkedOrders = useCallback(async () => {
        setLoadingLinked(true);
        try {
            const res = await axios.get("api/rfid/orders/linked");
            setLinkedOrders(res.data?.data || []);
        } catch (err) {
            console.error("[useRFIDManage] Error fetching linked orders:", err);
            toast.error("Gagal memuat daftar RFID terhubung");
        } finally {
            setLoadingLinked(false);
        }
    }, []);

    const fetchUnlinkedOrders = useCallback(async (query = "") => {
        setLoadingOrders(true);
        try {
            const res = await axios.get("api/pesanan/get-pesanan", {
                params: {
                    search: query,
                    page: 1,
                    rowPerPage: 50,
                },
            });
            setOrders(res.data?.data || []);
        } catch (err) {
            console.error("[useRFIDManage] Error fetching orders:", err);
            toast.error("Gagal memuat daftar pesanan");
        } finally {
            setLoadingOrders(false);
        }
    }, []);

    const refreshAll = useCallback(async (queryOverride) => {
        const q = typeof queryOverride === "string" ? queryOverride : searchQuery;
        await Promise.all([
            fetchLinkedOrders(),
            activeMode === "attach" ? fetchUnlinkedOrders(q) : Promise.resolve(),
        ]);
    }, [activeMode, fetchLinkedOrders, fetchUnlinkedOrders, searchQuery]);

    const linkedByOrderId = useMemo(() => {
        const map = new Map();
        linkedOrders.forEach((o) => {
            if (o.order_id != null) map.set(Number(o.order_id), o);
        });
        return map;
    }, [linkedOrders]);

    const linkedByRfidCode = useMemo(() => {
        const map = new Map();
        linkedOrders.forEach((o) => {
            if (o.rfid_code) map.set(String(o.rfid_code).trim(), o);
        });
        return map;
    }, [linkedOrders]);

    const matchedLinkedOrder = useMemo(() => {
        if (!activeUID) return null;
        return linkedByRfidCode.get(activeUID) || null;
    }, [activeUID, linkedByRfidCode]);

    const visibleAttachOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return orders.filter((order) => {
            const linked = linkedByOrderId.get(Number(order.id));
            if (onlyUnlinked && linked) return false;
            if (!q) return true;
            return (
                (order.kode_pesan || "").toLowerCase().includes(q) ||
                (order.customer?.nama || "").toLowerCase().includes(q) ||
                (order.customer?.telpon || "").toLowerCase().includes(q) ||
                (linked?.rfid_code || "").toLowerCase().includes(q)
            );
        });
    }, [orders, linkedByOrderId, onlyUnlinked, searchQuery]);

    const visibleLinkedOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return linkedOrders;
        return linkedOrders.filter((o) =>
            (o.order_code || "").toLowerCase().includes(q) ||
            (o.rfid_code || "").toLowerCase().includes(q) ||
            (o.customer_name || "").toLowerCase().includes(q) ||
            (o.customer_phone || "").toLowerCase().includes(q)
        );
    }, [linkedOrders, searchQuery]);

    const handleAttach = useCallback(async (rfidArg) => {
        if (submittingRef.current) return;
        const rfid = String(rfidArg ?? activeUID).trim();
        if (!selectedOrder) {
            showError("Pilih Pesanan Dulu", "Silakan pilih pesanan di daftar sebelah kiri sebelum memasang kartu RFID.");
            return;
        }
        if (!rfid) {
            showError("Kartu Belum Terbaca", "Tap kartu pada reader atau ketik UID manual terlebih dahulu.");
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);
        try {
            await axios.post("api/rfid/attach", {
                order_id: selectedOrder.id,
                rfid_code: rfid,
            });
            toast.success(`RFID ${rfid} terpasang ke ${selectedOrder.kode_pesan}`);
            pushRecent("attach", selectedOrder.kode_pesan, rfid, selectedOrder.customer?.nama);
            clearUID();
            setSelectedOrder(null);
            await Promise.all([fetchLinkedOrders(), fetchUnlinkedOrders(searchQuery)]);
        } catch (err) {
            const msg = err?.response?.data?.message || err?.response?.data?.error || "Terjadi kesalahan saat menyambungkan RFID.";
            showError("Gagal Pasang RFID", msg);
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }, [activeUID, selectedOrder, showError, pushRecent, clearUID, fetchLinkedOrders, fetchUnlinkedOrders, searchQuery]);

    const handleDetach = useCallback(async (order) => {
        if (submittingRef.current) return;
        const targetOrder = order || matchedLinkedOrder || selectedOrder;
        if (!targetOrder) {
            showError("Pilih Order Terhubung", "Tap kartu RFID atau klik tombol Lepas pada baris yang ingin diputuskan.");
            return;
        }

        const orderId = targetOrder.order_id || targetOrder.id;
        const orderCode = targetOrder.order_code || targetOrder.kode_pesan;
        const customerName = targetOrder.customer_name || targetOrder.customer?.nama;
        const rfidCode = targetOrder.rfid_code;

        submittingRef.current = true;
        setIsSubmitting(true);
        try {
            await axios.post("api/rfid/detach", {
                order_id: orderId,
                rfid_code: rfidCode,
            });
            toast.success(`RFID ${rfidCode || ""} dilepas dari ${orderCode || "pesanan"}`);
            pushRecent("detach", orderCode, rfidCode, customerName);
            clearUID();
            setSelectedOrder(null);
            await Promise.all([
                fetchLinkedOrders(),
                activeMode === "attach" ? fetchUnlinkedOrders(searchQuery) : Promise.resolve(),
            ]);
        } catch (err) {
            const msg = err?.response?.data?.message || err?.response?.data?.error || "Terjadi kesalahan saat melepas RFID.";
            showError("Gagal Lepas RFID", msg);
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }, [matchedLinkedOrder, selectedOrder, showError, pushRecent, clearUID, fetchLinkedOrders, fetchUnlinkedOrders, activeMode, searchQuery]);

    // Fetch both lists on mount so counts & already-linked badges are always accurate
    useEffect(() => {
        fetchLinkedOrders();
        fetchUnlinkedOrders("");
    }, [fetchLinkedOrders, fetchUnlinkedOrders]);

    // Refresh target list whenever mode switches
    useEffect(() => {
        lastAutoAttemptRef.current = "";
        setSelectedOrder(null);
        if (activeMode === "detach") {
            fetchLinkedOrders();
        } else {
            fetchUnlinkedOrders(searchQuery);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeMode]);

    // Auto-attach ONLY once per (order.id, scannedRFID) pair to avoid infinite retry loop on error
    useEffect(() => {
        if (!scannedRFID || activeMode !== "attach" || !autoAttach || !selectedOrder || submittingRef.current) {
            return;
        }
        const alreadyLinked = linkedByOrderId.get(Number(selectedOrder.id));
        if (alreadyLinked) return;

        const key = `${selectedOrder.id}:${scannedRFID}`;
        if (lastAutoAttemptRef.current === key) return;
        lastAutoAttemptRef.current = key;
        handleAttach(scannedRFID);
    }, [scannedRFID, activeMode, autoAttach, selectedOrder, linkedByOrderId, handleAttach]);

    const loading = activeMode === "detach" ? loadingLinked : loadingOrders;

    return {
        activeMode, setActiveMode,
        searchQuery, setSearchQuery,
        onlyUnlinked, setOnlyUnlinked,
        orders, linkedOrders,
        visibleAttachOrders, visibleLinkedOrders,
        linkedByOrderId, matchedLinkedOrder,
        selectedOrder, setSelectedOrder,
        autoAttach, setAutoAttach,
        loading, isSubmitting,
        errorModal, showError, closeErrorModal,
        scannedRFID, activeUID, lastScan, mqttConnected, mqttConnecting,
        clearUID, applyManualUID,
        recentActions,
        handleAttach, handleDetach,
        fetchUnlinkedOrders, fetchLinkedOrders, refreshAll,
    };
};
