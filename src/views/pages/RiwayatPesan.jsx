import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Container } from "reactstrap";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Pagination from "components/Pagination/Pagination";
import OrderFilter from "components/organisms/OrderFilter";
import OrderTableView, { confirmStatusChange } from "components/organisms/OrderTableView";
import OrderGridView from "components/organisms/OrderGridView";
import OrderDetailsModal from "components/organisms/OrderDetailsModal";
import OrderScannerModal from "components/organisms/OrderScannerModal";
import OrderInvoicePreviewModal from "components/organisms/OrderInvoicePreviewModal";
import ShortcutHelpModal from "components/molecules/ShortcutHelpModal";
import { useOrder } from "hooks/useOrder";
import { useOrderStream } from "hooks/useOrderStream";

const STATUS_SHORTCUTS = ["", "cuci", "selesai", "diambil", "batal"];

const RIWAYAT_SHORTCUT_GROUPS = [
  {
    title: "Navigasi & Pencarian",
    items: [
      { label: "Cari transaksi", keys: ["/"] },
      { label: "Pilih transaksi (atas / bawah)", keys: ["↑", "↓", "J", "K"] },
      { label: "Pindah kartu (mode Kartu)", keys: ["←", "→"] },
      { label: "Halaman sebelumnya / berikutnya", keys: ["[", "]"] },
      { label: "Filter status (Semua → Batal)", keys: ["1–5"] },
    ],
  },
  {
    title: "Aksi Transaksi Terpilih",
    items: [
      { label: "Lihat rincian pesanan", keys: ["Enter"] },
      { label: "Pratinjau nota", keys: ["Spasi"] },
      { label: "Kirim Invoice WA", keys: ["W"] },
      { label: "Kirim Notif Selesai WA", keys: ["N"] },
      { label: "Ubah status (Selesai / Diambil)", keys: ["S"] },
      { label: "Cetak Struk Customer", keys: ["P"] },
      { label: "Cetak Struk Packing / Nama", keys: ["Shift+P", "Alt+P"] },
      { label: "Buka halaman Edit Detail", keys: ["E"] },
    ],
  },
  {
    title: "Halaman & Modal",
    items: [
      { label: "Scan ambil barcode", keys: ["Alt+S"] },
      { label: "Muat ulang data", keys: ["R"] },
      { label: "Ganti Tabel / Kartu", keys: ["T"] },
      { label: "Tutup modal / keluar pencarian", keys: ["Esc"] },
      { label: "Buka panduan pintasan", keys: ["?"] },
    ],
  },
];

export const RiwayatPesan = () => {
  const navigate = useNavigate();
  const {
    pesanan,
    viewMode,
    setViewMode,
    filters,
    setFilters,
    isFetching,
    refreshData,
    toggleScannerModal,
    toggleDetailModal,
    toggleInvoicePreviewModal,
    isDetailModalOpen,
    isScannerModalOpen,
    isInvoicePreviewModalOpen,
    updateStatus,
    sendInvoice,
    sendNotification,
    printName,
    printStrukFinal,
    printStrukCustomer,
  } = useOrder();

  const { isConnected } = useOrderStream();
  const [activeIndex, setActiveIndex] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  const rows = useMemo(() => (Array.isArray(pesanan?.data) ? pesanan.data : []), [pesanan]);
  const total = Number(pesanan?.total || 0);
  const currentPage = Number(pesanan?.current_page || 1);
  const perPage = Number(pesanan?.per_page || filters.rowPerPage || 10);
  const lastPage = Math.max(1, Math.ceil(total / perPage));

  useEffect(() => {
    setActiveIndex(0);
  }, [filters.page, filters.status, filters.search, filters.dateFrom, filters.dateTo, viewMode]);

  useEffect(() => {
    if (rows.length === 0) {
      setActiveIndex(-1);
    } else if (activeIndex < 0 || activeIndex >= rows.length) {
      setActiveIndex(0);
    }
  }, [rows.length, activeIndex]);

  const pageChange = useCallback((page) => {
    setFilters({ page });
  }, [setFilters]);

  const previousPage = useCallback(() => {
    if (currentPage > 1) {
      setFilters({ page: currentPage - 1 });
    }
  }, [currentPage, setFilters]);

  const nextPage = useCallback(() => {
    if (currentPage < lastPage) {
      setFilters({ page: currentPage + 1 });
    }
  }, [currentPage, lastPage, setFilters]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = document.activeElement;
      const tag = target?.tagName;
      const isTyping =
        ["INPUT", "TEXTAREA", "SELECT"].includes(tag) || Boolean(target?.isContentEditable);
      const isSearchFocused = target?.id === "search-input";

      if (e.key === "Escape" && helpOpen) {
        e.preventDefault();
        setHelpOpen(false);
        return;
      }

      if (isSearchFocused) {
        if (e.key === "ArrowDown" || e.key === "Enter") {
          e.preventDefault();
          target.blur();
          if (rows.length > 0) setActiveIndex(0);
        } else if (e.key === "Escape") {
          e.preventDefault();
          if (filters.search) {
            setFilters({ search: "", page: 1 });
          } else {
            target.blur();
          }
        }
        return;
      }

      const anyOverlayOpen =
        isDetailModalOpen ||
        isScannerModalOpen ||
        isInvoicePreviewModalOpen ||
        helpOpen ||
        Boolean(document.querySelector(".swal2-container"));

      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        toggleScannerModal();
        return;
      }

      if (isTyping) return;

      if (e.key === "?" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
        return;
      }

      if (anyOverlayOpen) return;

      const lower = e.key.toLowerCase();

      if (e.altKey && lower === "p") {
        const currentOrder = rows[activeIndex];
        if (currentOrder && currentOrder.status !== "batal") {
          e.preventDefault();
          printName(currentOrder);
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("search-input")?.focus();
        return;
      }

      if (e.key === "ArrowDown" || lower === "j") {
        if (rows.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev < 0 ? 0 : Math.min(rows.length - 1, prev + 1)));
        return;
      }
      if (e.key === "ArrowUp" || lower === "k") {
        if (rows.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev < 0 ? 0 : Math.max(0, prev - 1)));
        return;
      }
      if (viewMode === "grid" && e.key === "ArrowRight") {
        if (rows.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev < 0 ? 0 : Math.min(rows.length - 1, prev + 1)));
        return;
      }
      if (viewMode === "grid" && e.key === "ArrowLeft") {
        if (rows.length === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev < 0 ? 0 : Math.max(0, prev - 1)));
        return;
      }

      if (e.key === "[" || e.key === "PageUp") {
        if (currentPage > 1) {
          e.preventDefault();
          previousPage();
        }
        return;
      }
      if (e.key === "]" || e.key === "PageDown") {
        if (currentPage < lastPage) {
          e.preventDefault();
          nextPage();
        }
        return;
      }

      if (["1", "2", "3", "4", "5"].includes(e.key)) {
        e.preventDefault();
        setFilters({ status: STATUS_SHORTCUTS[Number(e.key) - 1], page: 1 });
        return;
      }

      if (lower === "r") {
        e.preventDefault();
        refreshData();
        return;
      }
      if (lower === "t") {
        e.preventDefault();
        setViewMode(viewMode === "list" ? "grid" : "list");
        return;
      }

      const activeOrder = rows[activeIndex];
      if (!activeOrder) return;
      const isClosed = ["diambil", "batal"].includes(activeOrder.status);

      if (e.key === "Enter") {
        e.preventDefault();
        toggleDetailModal(activeOrder);
      } else if (e.key === " ") {
        e.preventDefault();
        toggleInvoicePreviewModal(activeOrder);
      } else if (lower === "w") {
        e.preventDefault();
        if (isClosed) {
          toast.info("Transaksi sudah diambil atau dibatalkan.", { autoClose: 1800 });
        } else {
          sendInvoice(activeOrder.kode_pesan);
        }
      } else if (lower === "n") {
        e.preventDefault();
        if (isClosed) {
          toast.info("Transaksi sudah diambil atau dibatalkan.", { autoClose: 1800 });
        } else {
          sendNotification(activeOrder.kode_pesan);
        }
      } else if (lower === "s") {
        e.preventDefault();
        if (["cuci", "setrika"].includes(activeOrder.status)) {
          confirmStatusChange(activeOrder, "selesai", updateStatus);
        } else if (activeOrder.status === "selesai") {
          confirmStatusChange(activeOrder, "diambil", updateStatus);
        } else {
          toast.info("Status transaksi ini sudah final.", { autoClose: 1800 });
        }
      } else if (lower === "p") {
        e.preventDefault();
        if (activeOrder.status === "batal") {
          toast.info("Pesanan dibatalkan tidak bisa dicetak.", { autoClose: 1800 });
        } else if (e.shiftKey) {
          printStrukFinal(activeOrder);
        } else {
          printStrukCustomer(activeOrder);
        }
      } else if (lower === "e") {
        e.preventDefault();
        navigate(`/admin/riwayat/${activeOrder.kode_pesan}`);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    rows,
    activeIndex,
    currentPage,
    lastPage,
    viewMode,
    filters.search,
    helpOpen,
    isDetailModalOpen,
    isScannerModalOpen,
    isInvoicePreviewModalOpen,
    setFilters,
    setViewMode,
    refreshData,
    toggleScannerModal,
    toggleDetailModal,
    toggleInvoicePreviewModal,
    previousPage,
    nextPage,
    sendInvoice,
    sendNotification,
    updateStatus,
    printName,
    printStrukFinal,
    printStrukCustomer,
    navigate,
  ]);

  const shownCount = rows.length;
  const fromIdx = total > 0 && shownCount > 0 ? (currentPage - 1) * perPage + 1 : 0;
  const toIdx = fromIdx > 0 ? fromIdx + shownCount - 1 : 0;

  return (
    <>
      <div className="header bg-gradient-info pb-6 pt-5 pt-md-6" />

      <Container className="mt--6 pb-4 position-relative" style={{ zIndex: 5 }} fluid>
        <div className="rw-shell">
          {/* Header halaman tegas, jelas & tidak silau */}
          <header className="rw-head">
            <div className="rw-head__left">
              <div className="rw-head__icon" aria-hidden="true">
                <i className="fas fa-history" />
              </div>
              <div>
                <div className="rw-head__title-row">
                  <h1 className="rw-head__title">Riwayat Transaksi</h1>
                  {isConnected && (
                    <span className="rw-live" title="Data otomatis diperbarui secara langsung">
                      <span className="rw-live__dot" aria-hidden="true" />
                      Live
                    </span>
                  )}
                </div>
                <p className="rw-head__sub">
                  {total > 0
                    ? `Menampilkan ${fromIdx.toLocaleString("id-ID")}–${toIdx.toLocaleString("id-ID")} dari ${total.toLocaleString("id-ID")} transaksi`
                    : isFetching
                      ? "Memuat daftar transaksi..."
                      : "Belum ada transaksi yang sesuai filter"}
                </p>
              </div>
            </div>

            <div className="rw-head__actions">
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="rw-btn rw-btn--neutral"
                title="Lihat panduan pintasan keyboard (?)"
              >
                <i className="fas fa-keyboard" aria-hidden="true" />
                <span>Pintasan</span>
              </button>

              <button
                type="button"
                onClick={refreshData}
                disabled={isFetching}
                className="rw-btn rw-btn--neutral"
                title="Muat ulang data transaksi"
              >
                <i className={`fas fa-sync-alt ${isFetching ? "fa-spin" : ""}`} aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>

              <button
                type="button"
                onClick={toggleScannerModal}
                className="rw-btn rw-btn--primary"
                title="Scan barcode nota untuk pengambilan (Alt + S)"
              >
                <i className="fas fa-barcode" aria-hidden="true" />
                <span>Scan Ambil</span>
              </button>

              <div className="rw-view-toggle" role="group" aria-label="Pilih mode tampilan">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`rw-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                >
                  <i className="fas fa-list" aria-hidden="true" />
                  <span>Tabel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={`rw-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                >
                  <i className="fas fa-th-large" aria-hidden="true" />
                  <span>Kartu</span>
                </button>
              </div>
            </div>
          </header>

          {/* Filter & Konten */}
          <div className="rw-body">
            <OrderFilter />

            {viewMode === "list" ? (
              <OrderTableView activeIndex={activeIndex} onSelectIndex={setActiveIndex} />
            ) : (
              <OrderGridView activeIndex={activeIndex} onSelectIndex={setActiveIndex} />
            )}

            <div className="rw-kb-bar" aria-label="Ringkasan pintasan keyboard">
              <span><kbd>↑↓</kbd> Pilih</span>
              <span><kbd>Enter</kbd> Rincian</span>
              <span><kbd>Spasi</kbd> Nota</span>
              <span><kbd>W</kbd> Invoice WA</span>
              <span><kbd>N</kbd> Notif WA</span>
              <span><kbd>S</kbd> Status</span>
              <span><kbd>P</kbd> Cetak</span>
              <span><kbd>/</kbd> Cari</span>
              <button type="button" className="rw-kb-bar__more" onClick={() => setHelpOpen(true)}>
                <kbd>?</kbd> Semua Pintasan
              </button>
            </div>

            {pesanan && total > 0 && (
              <div className="rw-foot">
                <span className="rw-foot__info">
                  Halaman <strong>{currentPage}</strong> · Total{" "}
                  <strong>{total.toLocaleString("id-ID")}</strong> transaksi
                </span>
                <Pagination
                  currentPage={pesanan.current_page}
                  rowPerPage={pesanan.per_page}
                  totalPosts={pesanan.total}
                  onPageChange={pageChange}
                  previousPage={previousPage}
                  nextPage={nextPage}
                />
              </div>
            )}
          </div>
        </div>
      </Container>

      <OrderDetailsModal />
      <OrderScannerModal />
      <OrderInvoicePreviewModal />
      <ShortcutHelpModal
        isOpen={helpOpen}
        toggle={() => setHelpOpen((prev) => !prev)}
        title="Pintasan Keyboard — Riwayat Transaksi"
        groups={RIWAYAT_SHORTCUT_GROUPS}
      />

      <style>{`
        .rw-shell {
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 16px;
          box-shadow: 0 8px 24px -12px rgba(15, 23, 42, 0.14);
          overflow: hidden;
          color: #0f172a;
        }
        .rw-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 13px 18px;
          border-bottom: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .rw-head__left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .rw-head__icon {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 1rem;
        }
        .rw-head__title-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .rw-head__title {
          margin: 0;
          font-size: 1.2rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.2;
          letter-spacing: -0.01em;
        }
        .rw-head__sub {
          margin: 2px 0 0;
          font-size: 0.8rem;
          font-weight: 600;
          color: #475569;
          font-variant-numeric: tabular-nums;
        }
        .rw-live {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 9px;
          border-radius: 999px;
          background: #d1fae5;
          border: 1.5px solid #34d399;
          color: #065f46;
          font-size: 0.72rem;
          font-weight: 800;
        }
        .rw-live__dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #059669;
        }
        .rw-head__actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .rw-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 36px;
          padding: 0 13px;
          border-radius: 9px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .rw-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .rw-btn--neutral {
          background: #f8fafc;
          border: 1.5px solid #94a3b8;
          color: #0f172a;
        }
        .rw-btn--neutral:hover:not(:disabled) {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .rw-btn--primary {
          background: #1d4ed8;
          border: 1.5px solid #1d4ed8;
          color: #ffffff;
        }
        .rw-btn--primary:hover:not(:disabled) {
          background: #1e40af;
        }
        .rw-view-toggle {
          display: inline-flex;
          border: 1.5px solid #94a3b8;
          border-radius: 9px;
          overflow: hidden;
          background: #f8fafc;
        }
        .rw-view-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 33px;
          padding: 0 11px;
          border: 0;
          background: transparent;
          color: #334155;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
        }
        .rw-view-btn + .rw-view-btn {
          border-left: 1.5px solid #94a3b8;
        }
        .rw-view-btn.is-active {
          background: #1d4ed8;
          color: #ffffff;
        }
        .rw-body {
          padding: 13px 16px 16px;
          background: #f1f5f9;
        }
        .rw-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 12px;
          padding: 10px 14px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
        }
        .rw-foot__info {
          font-size: 0.8rem;
          font-weight: 600;
          color: #334155;
          font-variant-numeric: tabular-nums;
        }
        .rw-kb-bar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px 14px;
          margin-top: 10px;
          padding: 7px 12px;
          border-radius: 10px;
          background: #e2e8f0;
          color: #334155;
          font-size: 0.74rem;
          font-weight: 600;
        }
        .rw-kb-bar kbd {
          display: inline-block;
          padding: 1px 5px;
          margin-right: 4px;
          border-radius: 4px;
          background: #ffffff;
          border: 1px solid #94a3b8;
          color: #0f172a;
          font-size: 0.72rem;
          font-weight: 800;
          font-family: inherit;
          line-height: 1.2;
        }
        .rw-kb-bar__more {
          margin-left: auto;
          border: 0;
          background: transparent;
          color: #1d4ed8;
          font-size: 0.74rem;
          font-weight: 800;
          cursor: pointer;
          padding: 0;
        }
        .rw-kb-bar__more:hover { text-decoration: underline; }

        /* Fokus keyboard jelas */
        .rw-shell button:focus-visible,
        .rw-shell input:focus-visible,
        .rw-shell select:focus-visible {
          outline: 3px solid #2563eb;
          outline-offset: 2px;
        }

        /* Dark mode */
        body.dark-mode .rw-shell {
          background: #131b2c;
          border-color: #334155;
          color: #f1f5f9;
        }
        body.dark-mode .rw-head {
          background: #131b2c;
          border-bottom-color: #334155;
        }
        body.dark-mode .rw-head__title { color: #f8fafc; }
        body.dark-mode .rw-head__sub { color: #cbd5e1; }
        body.dark-mode .rw-live {
          background: rgba(5, 150, 105, 0.25);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .rw-btn--neutral {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-btn--neutral:hover:not(:disabled) {
          background: #26354d;
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .rw-view-toggle {
          background: #1e293b;
          border-color: #475569;
        }
        body.dark-mode .rw-view-btn { color: #e2e8f0; }
        body.dark-mode .rw-view-btn + .rw-view-btn { border-left-color: #475569; }
        body.dark-mode .rw-view-btn.is-active {
          background: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .rw-body { background: #0f172a; }
        body.dark-mode .rw-foot {
          background: #131b2c;
          border-color: #334155;
        }
        body.dark-mode .rw-foot__info { color: #e2e8f0; }
        body.dark-mode .rw-kb-bar {
          background: #1e293b;
          color: #cbd5e1;
        }
        body.dark-mode .rw-kb-bar kbd {
          background: #0f172a;
          border-color: #475569;
          color: #f8fafc;
        }
        body.dark-mode .rw-kb-bar__more { color: #93c5fd; }

        @media (max-width: 767.98px) {
          .rw-head { padding: 14px; }
          .rw-body { padding: 12px; }
          .rw-head__title { font-size: 1.1875rem; }
          .rw-btn { height: 38px; padding: 0 12px; font-size: 0.8125rem; }
        }
      `}</style>
    </>
  );
};
