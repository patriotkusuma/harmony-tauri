import React, { useEffect } from "react";
import { Modal, ModalBody, ModalFooter, Row, Col } from "reactstrap";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import CustomerAvatar from "components/atoms/CustomerAvatar";
import RupiahFormater from "utils/RupiahFormater";
import { useOrder } from "hooks/useOrder";
import "assets/css/order-status.css";

const STATUS_META = {
  cuci:    { label: "Dicuci",  cls: "riwayat-badge--cuci",    icon: "fas fa-soap" },
  setrika: { label: "Setrika", cls: "riwayat-badge--setrika", icon: "fas fa-tshirt" },
  selesai: { label: "Selesai", cls: "riwayat-badge--selesai", icon: "fas fa-check-double" },
  diambil: { label: "Diambil", cls: "riwayat-badge--diambil", icon: "fas fa-box-open" },
  batal:   { label: "Batal",   cls: "riwayat-badge--batal",   icon: "fas fa-ban" },
};

const OrderDetailsModal = () => {
  const {
    isDetailModalOpen,
    toggleDetailModal,
    selectedOrder,
    printName,
    printStrukFinal,
    printStrukCustomer,
    sendInvoice,
    sendNotification,
    sendingWaKeys,
  } = useOrder();

  const navigate = useNavigate();

  const isClosed = selectedOrder ? ["diambil", "batal"].includes(selectedOrder.status) : true;
  const isSendingInv = selectedOrder ? Boolean(sendingWaKeys?.[`${selectedOrder.kode_pesan}:invoice`]) : false;
  const isSendingNotif = selectedOrder ? Boolean(sendingWaKeys?.[`${selectedOrder.kode_pesan}:notif`]) : false;

  useEffect(() => {
    if (!isDetailModalOpen || !selectedOrder) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      const k = e.key.toLowerCase();
      if (k === "w" && !isClosed) {
        e.preventDefault();
        sendInvoice(selectedOrder.kode_pesan);
      } else if (k === "n" && !isClosed) {
        e.preventDefault();
        sendNotification(selectedOrder.kode_pesan);
      } else if (k === "p" && selectedOrder.status !== "batal") {
        e.preventDefault();
        printStrukCustomer(selectedOrder);
      } else if (k === "e") {
        e.preventDefault();
        toggleDetailModal(null);
        navigate(`/admin/riwayat/${selectedOrder.kode_pesan}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDetailModalOpen, selectedOrder, isClosed, sendInvoice, sendNotification, printStrukCustomer, toggleDetailModal, navigate]);

  if (!selectedOrder) return null;

  const meta = STATUS_META[selectedOrder.status] || {
    label: selectedOrder.status || "-",
    cls: "riwayat-badge--cuci",
    icon: "fas fa-info-circle",
  };
  const isPaid = selectedOrder.status_pembayaran === "Lunas";
  const details = Array.isArray(selectedOrder.detail_pesanans)
    ? selectedOrder.detail_pesanans
    : [];

  return (
    <Modal
      centered
      size="lg"
      isOpen={isDetailModalOpen}
      toggle={() => toggleDetailModal(null)}
      contentClassName="rw-det-modal"
    >
      <div className={`rw-det ${selectedOrder.status === "diambil" ? "is-diambil" : selectedOrder.status === "batal" ? "is-batal" : ""}`}>
        <header className="rw-det__head">
          <div>
            <div className="rw-det__title-row">
              <h4>Rincian Pesanan {selectedOrder.kode_pesan}</h4>
              <span className={`riwayat-badge ${meta.cls}`}>
                <i className={meta.icon} aria-hidden="true" />
                <span>{meta.label}</span>
              </span>
            </div>
            <p>Ringkasan lengkap pelanggan, waktu pengerjaan, dan item cucian.</p>
          </div>
          <button
            type="button"
            className="rw-det__close"
            onClick={() => toggleDetailModal(null)}
            aria-label="Tutup rincian pesanan"
          >
            <i className="fas fa-times" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </header>

        <ModalBody className="rw-det__body">
          <Row className="g-3">
            <Col md="5">
              {/* Info Pelanggan */}
              <div className="rw-det__card mb-3">
                <div className="rw-det__section-title">Pelanggan</div>
                <div className="d-flex align-items-center" style={{ gap: 12 }}>
                  <div className="rw-det__avatar">
                    <CustomerAvatar customer={selectedOrder.customer} fallbackType="initials" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="rw-det__cust-name">
                      {selectedOrder.customer?.nama || "—"}
                    </div>
                    {selectedOrder.customer?.telpon && (
                      <div className="rw-det__cust-phone">
                        <i className="fab fa-whatsapp me-1" aria-hidden="true" />
                        {selectedOrder.customer.telpon}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Waktu Pengerjaan */}
              <div className="rw-det__card">
                <div className="rw-det__section-title">Waktu Pengerjaan</div>
                <div className="rw-det__kv">
                  <span>Masuk</span>
                  <strong>{dayjs(selectedOrder.tanggal_pesan).format("DD/MM/YYYY, HH:mm")}</strong>
                </div>
                <div className="rw-det__kv">
                  <span>Estimasi Selesai</span>
                  <strong>{dayjs(selectedOrder.tanggal_selesai).format("DD/MM/YYYY, HH:mm")}</strong>
                </div>
                <div className="rw-det__kv">
                  <span>Pengambilan</span>
                  <strong>{selectedOrder.antar === 1 ? "Antar / Jemput Kurir" : "Ambil di Outlet"}</strong>
                </div>
                <div className="rw-det__kv">
                  <span>Pembayaran</span>
                  <span className={`riwayat-badge ${isPaid ? "riwayat-badge--lunas" : "riwayat-badge--belum"}`}>
                    <i className={`fas ${isPaid ? "fa-check-circle" : "fa-exclamation-circle"}`} aria-hidden="true" />
                    <span>{isPaid ? "Lunas" : "Belum Lunas"}</span>
                  </span>
                </div>
              </div>
            </Col>

            <Col md="7">
              <div className="rw-det__card h-100 d-flex flex-column">
                <div className="rw-det__section-title">
                  Layanan &amp; Item ({details.length})
                </div>

                <div className="rw-det__items">
                  {details.map((d, i) => (
                    <div key={i} className="rw-det__item">
                      <div>
                        <div className="rw-det__item-name">
                          {d.jenis_cuci?.nama || "Layanan"}
                        </div>
                        <div className="rw-det__item-sub">
                          {d.qty} × <RupiahFormater value={d.harga} />
                        </div>
                      </div>
                      <div className="rw-det__item-total">
                        <RupiahFormater value={d.total_harga} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rw-det__total">
                  <span>Total Tagihan</span>
                  <strong>
                    <RupiahFormater value={selectedOrder.total_harga} />
                  </strong>
                </div>
              </div>
            </Col>
          </Row>
        </ModalBody>

        <ModalFooter className="rw-det__footer">
          <div className="rw-det__prints">
            {selectedOrder.status !== "batal" && (
              <>
                <button
                  type="button"
                  className="rw-det__btn"
                  onClick={() => printName(selectedOrder)}
                  title="Label nama proses pencucian (tanpa pembulatan)"
                >
                  <i className="fas fa-user-tag text-primary" aria-hidden="true" />
                  <span>Print Nama</span>
                </button>
                <button
                  type="button"
                  className="rw-det__btn"
                  onClick={() => printStrukFinal(selectedOrder)}
                  title="Struk final untuk ditempel ke packing"
                >
                  <i className="fas fa-box-archive text-success" aria-hidden="true" />
                  <span>Packing</span>
                </button>
                <button
                  type="button"
                  className="rw-det__btn"
                  onClick={() => printStrukCustomer(selectedOrder)}
                  title="Struk untuk customer (dengan QR)"
                >
                  <i className="fas fa-receipt text-info" aria-hidden="true" />
                  <span>Struk Customer</span>
                </button>
              </>
            )}
          </div>

          <div className="rw-det__actions">
            {!isClosed && (
              <>
                <button
                  type="button"
                  className="rw-det__btn rw-det__btn--wa-inv"
                  disabled={isSendingInv}
                  onClick={() => sendInvoice(selectedOrder.kode_pesan)}
                  title="Kirim Invoice WA (tombol W)"
                >
                  <i className={`fas ${isSendingInv ? "fa-circle-notch fa-spin" : "fa-paper-plane"}`} aria-hidden="true" />
                  <span>{isSendingInv ? "Mengirim..." : "Invoice WA"}</span>
                </button>
                <button
                  type="button"
                  className="rw-det__btn rw-det__btn--wa-notif"
                  disabled={isSendingNotif}
                  onClick={() => sendNotification(selectedOrder.kode_pesan)}
                  title="Kirim Notif Selesai WA (tombol N)"
                >
                  <i className={`fas ${isSendingNotif ? "fa-circle-notch fa-spin" : "fa-bell"}`} aria-hidden="true" />
                  <span>{isSendingNotif ? "Mengirim..." : "Notif WA"}</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="rw-det__btn rw-det__btn--primary"
              onClick={() => {
                toggleDetailModal(null);
                navigate(`/admin/riwayat/${selectedOrder.kode_pesan}`);
              }}
              title="Edit detail pesanan (tombol E)"
            >
              <i className="fas fa-edit" aria-hidden="true" />
              <span>Edit Detail</span>
            </button>
            <button
              type="button"
              className="rw-det__btn"
              onClick={() => toggleDetailModal(null)}
            >
              Tutup
            </button>
          </div>
        </ModalFooter>
      </div>

      <style>{`
        .rw-det-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
          box-shadow: 0 24px 60px -16px rgba(15, 23, 42, 0.45) !important;
        }
        .rw-det { background: #ffffff; color: #0f172a; }
        .rw-det__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 15px 20px 13px;
          border-bottom: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .rw-det.is-diambil .rw-det__head {
          background: #1e3a5f;
          border-bottom-color: #1e3a5f;
        }
        .rw-det.is-batal .rw-det__head {
          background: #b91c1c;
          border-bottom-color: #b91c1c;
        }
        .rw-det.is-diambil .rw-det__head h4,
        .rw-det.is-batal .rw-det__head h4 { color: #ffffff; }
        .rw-det.is-diambil .rw-det__head p,
        .rw-det.is-batal .rw-det__head p { color: rgba(255, 255, 255, 0.85); }
        .rw-det.is-diambil .rw-det__head .riwayat-badge,
        .rw-det.is-batal .rw-det__head .riwayat-badge {
          background: rgba(255, 255, 255, 0.18);
          border-color: rgba(255, 255, 255, 0.4);
          color: #ffffff;
        }
        .rw-det.is-diambil .rw-det__close,
        .rw-det.is-batal .rw-det__close {
          background: rgba(255, 255, 255, 0.18);
          border-color: rgba(255, 255, 255, 0.42);
          color: #ffffff;
        }
        .rw-det__title-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .rw-det__head h4 {
          margin: 0;
          font-size: 1.0625rem;
          font-weight: 800;
          color: #0f172a;
        }
        .rw-det__head p {
          margin: 2px 0 0;
          font-size: 0.8rem;
          font-weight: 500;
          color: #475569;
        }
        .rw-det__close {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 12px;
          border: 1.5px solid #cbd5e1;
          border-radius: 9px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
        }
        .rw-det__body {
          padding: 18px 22px !important;
          background: #f1f5f9;
        }
        .rw-det__card {
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
          padding: 14px 16px;
        }
        .rw-det__section-title {
          font-size: 0.75rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #475569;
          margin-bottom: 10px;
        }
        .rw-det__avatar {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          border-radius: 50%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #dbeafe;
          color: #1e3a8a;
          font-weight: 800;
        }
        .rw-det__cust-name {
          font-size: 0.96rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .rw-det__cust-phone {
          font-size: 0.8rem;
          font-weight: 700;
          color: #334155;
          font-variant-numeric: tabular-nums;
        }
        .rw-det__cust-phone i { color: #15803d; }
        .rw-det__kv {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 6px 0;
          border-bottom: 1px dashed #cbd5e1;
          font-size: 0.8rem;
        }
        .rw-det__kv:last-child { border-bottom: 0; padding-bottom: 0; }
        .rw-det__kv span { color: #475569; font-weight: 600; }
        .rw-det__kv strong { color: #0f172a; font-weight: 800; font-variant-numeric: tabular-nums; text-align: right; }
        .rw-det__items {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .rw-det__item {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          padding-bottom: 8px;
          border-bottom: 1px dashed #cbd5e1;
        }
        .rw-det__item:last-child { border-bottom: 0; }
        .rw-det__item-name {
          font-size: 0.875rem;
          font-weight: 800;
          color: #0f172a;
        }
        .rw-det__item-sub {
          font-size: 0.76rem;
          font-weight: 600;
          color: #475569;
          font-variant-numeric: tabular-nums;
        }
        .rw-det__item-total {
          font-size: 0.875rem;
          font-weight: 800;
          color: #0f172a;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .rw-det__total {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 2px solid #cbd5e1;
        }
        .rw-det__total span {
          font-size: 0.86rem;
          font-weight: 800;
          color: #334155;
        }
        .rw-det__total strong {
          font-size: 1.25rem;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }
        .rw-det__footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding: 14px 22px !important;
          border-top: 1.5px solid #cbd5e1 !important;
          background: #ffffff;
        }
        .rw-det__prints,
        .rw-det__actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .rw-det__btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 36px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1.5px solid #94a3b8;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }
        .rw-det__btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .rw-det__btn:hover:not(:disabled) { background: #eff6ff; border-color: #1d4ed8; color: #1d4ed8; }
        .rw-det__btn--primary {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }
        .rw-det__btn--primary:hover { background: #1e40af; color: #ffffff; }
        .rw-det__btn--wa-inv {
          background: #fff7ed;
          border-color: #ea580c;
          color: #9a3412;
        }
        .rw-det__btn--wa-inv:hover { background: #ffedd5; border-color: #c2410c; color: #7c2d12; }
        .rw-det__btn--wa-notif {
          background: #ecfdf5;
          border-color: #059669;
          color: #065f46;
        }
        .rw-det__btn--wa-notif:hover { background: #d1fae5; border-color: #047857; color: #064e3b; }

        /* Dark mode */
        body.dark-mode .rw-det,
        body.dark-mode .rw-det__footer { background: #131b2c; color: #f1f5f9; border-top-color: #334155 !important; }
        body.dark-mode .rw-det__head { border-bottom-color: #334155; }
        body.dark-mode .rw-det__head h4,
        body.dark-mode .rw-det__cust-name,
        body.dark-mode .rw-det__kv strong,
        body.dark-mode .rw-det__item-name,
        body.dark-mode .rw-det__item-total,
        body.dark-mode .rw-det__total strong { color: #f8fafc; }
        body.dark-mode .rw-det__head p,
        body.dark-mode .rw-det__section-title,
        body.dark-mode .rw-det__cust-phone,
        body.dark-mode .rw-det__kv span,
        body.dark-mode .rw-det__item-sub,
        body.dark-mode .rw-det__total span { color: #cbd5e1; }
        body.dark-mode .rw-det__body { background: #0f172a; }
        body.dark-mode .rw-det__card { background: #1e293b; border-color: #475569; }
        body.dark-mode .rw-det__kv,
        body.dark-mode .rw-det__item { border-bottom-color: #475569; }
        body.dark-mode .rw-det__total { border-top-color: #475569; }
        body.dark-mode .rw-det__close,
        body.dark-mode .rw-det__btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-det__btn--primary {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .rw-det__btn--wa-inv {
          background: rgba(217, 119, 6, 0.28);
          border-color: #fbbf24;
          color: #fef3c7;
        }
        body.dark-mode .rw-det__btn--wa-notif {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
      `}</style>
    </Modal>
  );
};

export default OrderDetailsModal;
