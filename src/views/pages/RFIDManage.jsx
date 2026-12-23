import React, { useEffect, useRef, useState } from "react";
import { Container, Modal, Button } from "reactstrap";

// Styles
import "assets/css/rfid-manage.css";

// Hooks
import { useRFIDManage } from "hooks/useRFIDManage";

// Organisms & Molecules
import OrderListSection from "components/organisms/OrderListSection";
import RFIDControlPanel from "components/organisms/RFIDControlPanel";
import ShortcutHelpModal from "components/molecules/ShortcutHelpModal";

const SHORTCUT_GROUPS = [
  {
    title: "Navigasi & Mode",
    items: [
      { label: "Mode Pasang RFID", keys: ["1"] },
      { label: "Mode Lepas RFID", keys: ["2"] },
      { label: "Fokus kolom pencarian", keys: ["/"] },
      { label: "Pilih pesanan atas / bawah", keys: ["↑", "↓"] },
      { label: "Muat ulang data", keys: ["R"] },
    ],
  },
  {
    title: "Aksi Cepat",
    items: [
      { label: "Pasang / Lepas kartu aktif", keys: ["Enter"] },
      { label: "Reset hasil scan / batal pilih", keys: ["Esc"] },
      { label: "Buka / tutup bantuan ini", keys: ["?"] },
    ],
  },
];

const RFIDManage = () => {
  const {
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
    activeUID, lastScan, mqttConnected, mqttConnecting,
    clearUID, applyManualUID,
    recentActions,
    handleAttach, handleDetach,
    fetchUnlinkedOrders, refreshAll,
  } = useRFIDManage();

  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const searchInputRef = useRef(null);

  // Global keyboard shortcuts (disabled when typing in inputs or when modals are open)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target?.tagName || "").toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;

      if (e.key === "?") {
        if (isTyping) return;
        e.preventDefault();
        setShortcutHelpOpen((v) => !v);
        return;
      }

      if (errorModal.show || shortcutHelpOpen) {
        if (e.key === "Escape") {
          setShortcutHelpOpen(false);
          closeErrorModal();
        }
        return;
      }

      if (e.key === "Escape") {
        if (isTyping) {
          e.target.blur();
          return;
        }
        clearUID();
        setSelectedOrder(null);
        return;
      }

      if (isTyping) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === "1") {
        e.preventDefault();
        setActiveMode("attach");
        setSearchQuery("");
        clearUID();
        return;
      }

      if (e.key === "2") {
        e.preventDefault();
        setActiveMode("detach");
        setSearchQuery("");
        clearUID();
        return;
      }

      if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        refreshAll();
        return;
      }

      const list = activeMode === "attach" ? visibleAttachOrders : visibleLinkedOrders;
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && list.length > 0) {
        e.preventDefault();
        const keyField = activeMode === "attach" ? "id" : "order_id";
        const currIdx = selectedOrder
          ? list.findIndex((item) => item[keyField] === selectedOrder[keyField])
          : -1;
        const nextIdx =
          e.key === "ArrowDown"
            ? Math.min(list.length - 1, currIdx + 1)
            : Math.max(0, currIdx <= 0 ? 0 : currIdx - 1);
        setSelectedOrder(list[nextIdx]);
        return;
      }

      if (e.key === "Enter") {
        if (activeMode === "attach" && selectedOrder && activeUID && !isSubmitting) {
          e.preventDefault();
          handleAttach();
        } else if (activeMode === "detach" && (matchedLinkedOrder || selectedOrder) && !isSubmitting) {
          e.preventDefault();
          handleDetach(matchedLinkedOrder || selectedOrder);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeMode, activeUID, errorModal.show, shortcutHelpOpen,
    visibleAttachOrders, visibleLinkedOrders, selectedOrder, matchedLinkedOrder,
    isSubmitting, clearUID, closeErrorModal, setActiveMode, setSearchQuery,
    setSelectedOrder, refreshAll, handleAttach, handleDetach,
  ]);

  const connClass = mqttConnected
    ? "rfid-conn--ok"
    : mqttConnecting
      ? "rfid-conn--wait"
      : "rfid-conn--err";
  const connLabel = mqttConnected
    ? "Reader Terhubung"
    : mqttConnecting
      ? "Menghubungkan..."
      : "Reader Terputus";

  return (
    <>
      <div className="header bg-gradient-info pb-6 pt-5 pt-md-6" />

      <Container className="mt--6 pb-4 position-relative" style={{ zIndex: 5 }} fluid>
        <div className="rfid-page">
      {/* Compact Header */}
      <header className="rfid-head">
        <div className="rfid-head__brand">
          <div className="rfid-head__icon" aria-hidden="true">
            <i className="fas fa-id-card" />
          </div>
          <div>
            <h1 className="rfid-head__title">RFID Attach / Detach</h1>
            <p className="rfid-head__sub">
              Pasangkan atau lepaskan kartu RFID keranjang laundry dengan cepat.
            </p>
          </div>
        </div>

        <div className="rfid-head__right">
          <span className={`rfid-conn ${connClass}`} role="status">
            <span className="rfid-conn__dot" aria-hidden="true" />
            {connLabel}
          </span>
          <span className="rfid-stat-chip">
            <i className="fas fa-link text-success" aria-hidden="true" />
            Terhubung: <strong>{linkedOrders.length}</strong>
          </span>
          <button
            type="button"
            className="rfid-head__btn"
            onClick={() => refreshAll()}
            disabled={loading}
            title="Muat ulang daftar (R)"
          >
            <i className={`fas ${loading ? "fa-spinner fa-spin" : "fa-sync-alt"}`} aria-hidden="true" />
            <span>Muat Ulang</span>
            <kbd className="rfid-kbd">R</kbd>
          </button>
          <button
            type="button"
            className="rfid-head__btn"
            onClick={() => setShortcutHelpOpen(true)}
            title="Bantuan pintasan keyboard (?)"
          >
            <i className="fas fa-keyboard" aria-hidden="true" />
            <kbd className="rfid-kbd">?</kbd>
          </button>
        </div>
      </header>

      {/* 1-Line Keyboard Hint Bar */}
      <div className="rfid-hints" aria-label="Petunjuk pintasan keyboard">
        <span className="rfid-hints__item"><kbd className="rfid-kbd">1</kbd> Pasang</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">2</kbd> Lepas</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">/</kbd> Cari</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">↑</kbd><kbd className="rfid-kbd">↓</kbd> Pilih</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">Enter</kbd> Proses</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">Esc</kbd> Reset</span>
        <span className="rfid-hints__item"><kbd className="rfid-kbd">?</kbd> Panduan</span>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="rfid-grid">
        <OrderListSection
          activeMode={activeMode}
          setActiveMode={setActiveMode}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onlyUnlinked={onlyUnlinked}
          setOnlyUnlinked={setOnlyUnlinked}
          orders={orders}
          linkedOrders={linkedOrders}
          visibleAttachOrders={visibleAttachOrders}
          visibleLinkedOrders={visibleLinkedOrders}
          linkedByOrderId={linkedByOrderId}
          selectedOrder={selectedOrder}
          setSelectedOrder={setSelectedOrder}
          loading={loading}
          isSubmitting={isSubmitting}
          fetchUnlinkedOrders={fetchUnlinkedOrders}
          handleDetach={handleDetach}
          activeUID={activeUID}
          clearUID={clearUID}
          searchInputRef={searchInputRef}
        />

        <RFIDControlPanel
          activeMode={activeMode}
          activeUID={activeUID}
          lastScan={lastScan}
          selectedOrder={selectedOrder}
          setSelectedOrder={setSelectedOrder}
          linkedByOrderId={linkedByOrderId}
          matchedLinkedOrder={matchedLinkedOrder}
          autoAttach={autoAttach}
          setAutoAttach={setAutoAttach}
          isSubmitting={isSubmitting}
          recentActions={recentActions}
          handleAttach={handleAttach}
          handleDetach={handleDetach}
          clearUID={clearUID}
          applyManualUID={applyManualUID}
          showError={showError}
        />
      </div>

      {/* Error Modal (Dark Mode Friendly) */}
      <Modal
        isOpen={errorModal.show}
        toggle={closeErrorModal}
        centered
        contentClassName="rfid-modal-content"
      >
        <div className="rfid-modal__head">
          <span>
            <i className="fas fa-exclamation-triangle me-2" aria-hidden="true" />
            {errorModal.title || "Notifikasi Sistem"}
          </span>
          <button
            type="button"
            onClick={closeErrorModal}
            aria-label="Tutup"
            style={{ border: 0, background: "transparent", color: "#fff", cursor: "pointer", fontSize: "1.1rem" }}
          >
            <i className="fas fa-times" aria-hidden="true" />
          </button>
        </div>
        <div className="rfid-modal__body">
          <p className="mb-0" style={{ fontSize: "1rem", fontWeight: 700, lineHeight: 1.5 }}>
            {errorModal.message}
          </p>
        </div>
        <div className="rfid-modal__foot">
          <Button color="primary" onClick={closeErrorModal} className="px-4 fw-bold">
            Dimengerti
          </Button>
        </div>
      </Modal>

      {/* Shared Keyboard Shortcuts Modal */}
      <ShortcutHelpModal
        isOpen={shortcutHelpOpen}
        toggle={() => setShortcutHelpOpen((v) => !v)}
        title="Pintasan Keyboard — RFID Attach / Detach"
        groups={SHORTCUT_GROUPS}
      />
        </div>
      </Container>
    </>
  );
};

export default RFIDManage;
