import React, { useEffect, useRef } from "react";
import {
  UncontrolledDropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from "reactstrap";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import CustomerAvatar from "components/atoms/CustomerAvatar";
import RupiahFormater from "utils/RupiahFormater";
import "assets/css/order-status.css";

const STATUS_META = {
  cuci:    { label: "Dicuci",  cls: "riwayat-badge--cuci",    icon: "fas fa-soap",         bar: "#2563eb", cardCls: "" },
  setrika: { label: "Setrika", cls: "riwayat-badge--setrika", icon: "fas fa-tshirt",       bar: "#d97706", cardCls: "" },
  selesai: { label: "Selesai", cls: "riwayat-badge--selesai", icon: "fas fa-check-double", bar: "#059669", cardCls: "" },
  diambil: { label: "Diambil", cls: "riwayat-badge--diambil", icon: "fas fa-box-open",     bar: "#64748b", cardCls: "is-done" },
  batal:   { label: "Batal",   cls: "riwayat-badge--batal",   icon: "fas fa-ban",          bar: "#dc2626", cardCls: "is-cancel" },
};

const OrderCard = ({
  pesan,
  isActive = false,
  onClick,
  onPrintName,
  onPrintStrukFinal,
  onPrintStrukCustomer,
  onSendInvoice,
  onSendNotification,
  isSendingInvoice = false,
  isSendingNotif = false,
  onUpdateStatus,
  onGoToDetail,
  onPreviewInvoice,
}) => {
  const cardRef = useRef(null);

  useEffect(() => {
    if (isActive && cardRef.current) {
      cardRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [isActive]);

  const meta = STATUS_META[pesan.status] || {
    label: pesan.status || "-",
    cls: "riwayat-badge--cuci",
    icon: "fas fa-info-circle",
    bar: "#2563eb",
    cardCls: "",
  };
  const isClosed = ["batal", "diambil"].includes(pesan.status);
  const isPaid = pesan.status_pembayaran === "Lunas";
  const details = Array.isArray(pesan.detail_pesanans) ? pesan.detail_pesanans : [];

  const handleConfirmStatus = async (nextStatus) => {
    const label = nextStatus === "selesai" ? "Selesai (Siap Diambil)" : "Sudah Diambil";
    const result = await Swal.fire({
      title: `Ubah status ke "${label}"?`,
      text: `Pesanan ${pesan.kode_pesan} atas nama ${pesan.customer?.nama || "pelanggan"}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: nextStatus === "selesai" ? "Ya, Tandai Selesai" : "Ya, Tandai Diambil",
      cancelButtonText: "Batal",
      confirmButtonColor: nextStatus === "selesai" ? "#047857" : "#1d4ed8",
      cancelButtonColor: "#475569",
      reverseButtons: true,
    });
    if (result.isConfirmed) {
      onUpdateStatus?.(pesan.kode_pesan, nextStatus);
    }
  };

  return (
    <article
      ref={cardRef}
      className={`rw-card ${meta.cardCls}${isActive ? " is-kb-active" : ""}`}
      style={{ "--rw-bar": meta.bar }}
      onClick={onClick}
    >
      {/* Header: kode + badges */}
      <div className="rw-card__head">
        <button
          type="button"
          className={`rw-kode-btn ${pesan.status === "batal" ? "is-strike" : ""}`}
          title="Klik untuk salin kode pesanan"
          onClick={(e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(pesan.kode_pesan);
            toast.success(`Kode disalin: ${pesan.kode_pesan}`, { autoClose: 1500 });
          }}
        >
          <span>{pesan.kode_pesan}</span>
          <i className="fas fa-copy" aria-hidden="true" />
        </button>

        <div className="rw-card__badges">
          <span className={`riwayat-badge ${meta.cls}`}>
            <i className={meta.icon} aria-hidden="true" />
            <span>{meta.label}</span>
          </span>
        </div>
      </div>

      {/* Customer */}
      <div className="rw-card__cust">
        <div className="rw-card__avatar">
          <CustomerAvatar customer={pesan.customer} fallbackType="initials" />
        </div>
        <div className="rw-card__cust-body">
          <div className="rw-card__cust-top">
            <h3 className="rw-card__name">{pesan.customer?.nama || "—"}</h3>
            {pesan.antar === 1 && (
              <span className="rw-card__antar">
                <i className="fas fa-truck" aria-hidden="true" /> Antar
              </span>
            )}
          </div>
          {pesan.customer?.telpon && (
            <div className="rw-card__phone">
              <i className="fab fa-whatsapp" aria-hidden="true" />
              <span>{pesan.customer.telpon}</span>
            </div>
          )}
          {pesan.customer?.keterangan && (
            <div className="rw-card__note">{pesan.customer.keterangan}</div>
          )}
        </div>
      </div>

      {/* Item */}
      <div className="rw-card__items">
        {details.slice(0, 3).map((d, i) => (
          <div key={i} className="rw-card__item">
            • {d.qty}× {d.jenis_cuci?.nama || "Layanan"}
          </div>
        ))}
        {details.length > 3 && (
          <div className="rw-card__item-more">+{details.length - 3} layanan lainnya</div>
        )}
      </div>

      {/* Tanggal & Status Bayar & Total */}
      <div className="rw-card__summary">
        <div>
          <div className="rw-card__date">
            Masuk {dayjs(pesan.tanggal_pesan).format("DD MMM YY, HH:mm")}
          </div>
          <div className="rw-card__total">
            <RupiahFormater value={pesan.total_harga} />
          </div>
        </div>

        <span className={`riwayat-badge ${isPaid ? "riwayat-badge--lunas" : "riwayat-badge--belum"}`}>
          <i className={`fas ${isPaid ? "fa-check-circle" : "fa-exclamation-circle"}`} aria-hidden="true" />
          <span>{isPaid ? "Lunas" : "Belum Lunas"}</span>
        </span>
      </div>

      {/* Quick status update & tombol WA langsung di luar */}
      {!isClosed && (
        <div className="rw-card__status-row" onClick={(e) => e.stopPropagation()}>
          {["cuci", "setrika"].includes(pesan.status) && (
            <button
              type="button"
              className="rw-card__status-btn is-done"
              onClick={() => handleConfirmStatus("selesai")}
              title="Tandai Selesai (tombol S)"
            >
              <i className="fas fa-check" aria-hidden="true" />
              <span>Tandai Selesai</span>
            </button>
          )}
          {pesan.status === "selesai" && (
            <button
              type="button"
              className="rw-card__status-btn is-pickup"
              onClick={() => handleConfirmStatus("diambil")}
              title="Tandai Diambil (tombol S)"
            >
              <i className="fas fa-box-open" aria-hidden="true" />
              <span>Tandai Diambil</span>
            </button>
          )}
          <button
            type="button"
            className="rw-card__status-btn is-wa"
            disabled={isSendingInvoice}
            onClick={onSendInvoice}
            title="Kirim Invoice WA (tombol W)"
          >
            <i className={`fas ${isSendingInvoice ? "fa-circle-notch fa-spin" : "fa-paper-plane"}`} aria-hidden="true" />
            <span>{isSendingInvoice ? "Mengirim..." : pesan.notify_pesan === 1 ? "Ulang Invoice" : "Invoice WA"}</span>
          </button>
          <button
            type="button"
            className="rw-card__status-btn is-notif"
            disabled={isSendingNotif}
            onClick={onSendNotification}
            title="Kirim Notif Selesai WA (tombol N)"
          >
            <i className={`fas ${isSendingNotif ? "fa-circle-notch fa-spin" : "fa-bell"}`} aria-hidden="true" />
            <span>{isSendingNotif ? "Mengirim..." : "Notif WA"}</span>
          </button>
        </div>
      )}

      {/* Footer tombol */}
      <div className="rw-card__foot" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="rw-card__btn is-primary" onClick={onPreviewInvoice}>
          <i className="fas fa-file-invoice" aria-hidden="true" />
          <span>Nota</span>
        </button>

        <button type="button" className="rw-card__btn" onClick={onGoToDetail}>
          <i className="fas fa-edit" aria-hidden="true" />
          <span>Detail</span>
        </button>

        {pesan.status !== "batal" && (
          <UncontrolledDropdown>
            <DropdownToggle tag="button" className="rw-card__btn">
              <i className="fas fa-print" aria-hidden="true" />
              <span>Cetak</span>
            </DropdownToggle>
            <DropdownMenu end className="rw-menu">
              <DropdownItem className="rw-menu-item" onClick={onPrintName}>
                <i className="fas fa-user-tag text-primary" aria-hidden="true" />
                <div><strong>Print Nama</strong><small>Label cuci</small></div>
              </DropdownItem>
              <DropdownItem className="rw-menu-item" onClick={onPrintStrukFinal}>
                <i className="fas fa-box-archive text-success" aria-hidden="true" />
                <div><strong>Struk Packing</strong><small>Tempel di paket</small></div>
              </DropdownItem>
              <DropdownItem className="rw-menu-item" onClick={onPrintStrukCustomer}>
                <i className="fas fa-receipt text-info" aria-hidden="true" />
                <div><strong>Struk Customer</strong><small>Lengkap + QR</small></div>
              </DropdownItem>
            </DropdownMenu>
          </UncontrolledDropdown>
        )}
      </div>

      <style>{`
        .rw-card {
          display: flex;
          flex-direction: column;
          gap: 9px;
          height: 100%;
          padding: 13px 14px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-left: 5px solid var(--rw-bar, #2563eb);
          border-radius: 12px;
          cursor: pointer;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .rw-card:hover {
          border-color: #2563eb;
          box-shadow: 0 8px 20px -10px rgba(15, 23, 42, 0.22);
        }
        .rw-card.is-kb-active {
          outline: 3px solid #2563eb;
          outline-offset: 2px;
          box-shadow: 0 10px 24px -10px rgba(37, 99, 235, 0.45);
        }
        .rw-card.is-done.is-kb-active,
        .rw-card.is-cancel.is-kb-active {
          outline-color: #facc15;
        }
        /* Status akhir kartu penuh agar langsung terlihat bedanya */
        .rw-card.is-done {
          background: #1e3a5f;
          border-color: #1e3a5f;
          border-left: 5px solid #60a5fa;
          color: #ffffff;
        }
        .rw-card.is-cancel {
          background: #b91c1c;
          border-color: #b91c1c;
          border-left: 5px solid #fca5a5;
          color: #ffffff;
        }
        .rw-card.is-done .rw-card__name,
        .rw-card.is-done .rw-card__total,
        .rw-card.is-cancel .rw-card__name,
        .rw-card.is-cancel .rw-card__total { color: #ffffff; }
        .rw-card.is-done .rw-card__phone,
        .rw-card.is-done .rw-card__note,
        .rw-card.is-done .rw-card__date,
        .rw-card.is-cancel .rw-card__phone,
        .rw-card.is-cancel .rw-card__note,
        .rw-card.is-cancel .rw-card__date { color: rgba(255, 255, 255, 0.85); }
        .rw-card.is-done .rw-card__phone i { color: #4ade80; }
        .rw-card.is-cancel .rw-card__phone i { color: #bbf7d0; }
        .rw-card.is-done .rw-kode-btn,
        .rw-card.is-cancel .rw-kode-btn {
          background: rgba(255, 255, 255, 0.16);
          border-color: rgba(255, 255, 255, 0.4);
          color: #ffffff;
        }
        .rw-card.is-done .rw-card__items,
        .rw-card.is-cancel .rw-card__items {
          background: rgba(255, 255, 255, 0.12);
        }
        .rw-card.is-done .rw-card__item,
        .rw-card.is-done .rw-card__item-more,
        .rw-card.is-cancel .rw-card__item,
        .rw-card.is-cancel .rw-card__item-more {
          color: rgba(255, 255, 255, 0.92);
        }
        .rw-card.is-done .rw-card__summary,
        .rw-card.is-cancel .rw-card__summary {
          border-top-color: rgba(255, 255, 255, 0.25);
        }
        .rw-card.is-done .riwayat-badge,
        .rw-card.is-cancel .riwayat-badge {
          background: rgba(255, 255, 255, 0.18);
          border-color: rgba(255, 255, 255, 0.36);
          color: #ffffff;
        }
        .rw-card.is-done .rw-card__btn:not(.is-primary),
        .rw-card.is-cancel .rw-card__btn:not(.is-primary) {
          background: rgba(255, 255, 255, 0.16);
          border-color: rgba(255, 255, 255, 0.42);
          color: #ffffff;
        }
        .rw-card.is-done .rw-card__btn.is-primary,
        .rw-card.is-cancel .rw-card__btn.is-primary {
          background: #ffffff;
          border-color: #ffffff;
          color: #0f172a;
        }
        .rw-card.is-cancel .rw-card__btn.is-primary { color: #991b1b; }
        .rw-card.is-done .rw-card__antar,
        .rw-card.is-cancel .rw-card__antar {
          background: rgba(255, 255, 255, 0.2);
          color: #ffffff;
        }
        .rw-card__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .rw-kode-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 8px;
          border-radius: 6px;
          border: 1px solid #bfdbfe;
          background: #eff6ff;
          color: #1e40af;
          font-size: 0.78rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
        }
        .rw-kode-btn.is-strike {
          text-decoration: line-through;
          color: #991b1b;
          background: #fee2e2;
          border-color: #fca5a5;
        }
        .rw-card__cust {
          display: flex;
          align-items: flex-start;
          gap: 11px;
        }
        .rw-card__avatar {
          width: 42px;
          height: 42px;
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
        .rw-card__cust-body { flex: 1; min-width: 0; }
        .rw-card__cust-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .rw-card__name {
          margin: 0;
          font-size: 0.92rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
          word-break: break-word;
        }
        .rw-card__antar {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 6px;
          background: #e0f2fe;
          color: #075985;
          font-size: 0.75rem;
          font-weight: 800;
          white-space: nowrap;
        }
        .rw-card__phone {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 2px;
          font-size: 0.8125rem;
          font-weight: 700;
          color: #334155;
          font-variant-numeric: tabular-nums;
        }
        .rw-card__phone i { color: #15803d; }
        .rw-card__note {
          margin-top: 2px;
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
        }
        .rw-card__items {
          padding: 8px 11px;
          background: #f1f5f9;
          border-radius: 9px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .rw-card__item {
          font-size: 0.78rem;
          font-weight: 600;
          color: #1e293b;
        }
        .rw-card__item-more {
          font-size: 0.75rem;
          font-weight: 700;
          color: #475569;
          font-style: italic;
        }
        .rw-card__summary {
          margin-top: auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding-top: 6px;
          border-top: 1px dashed #cbd5e1;
        }
        .rw-card__date {
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
          font-variant-numeric: tabular-nums;
        }
        .rw-card__total {
          font-size: 1.08rem;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }
        .rw-card__status-row {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .rw-card__status-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 34px;
          padding: 0 11px;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 800;
          cursor: pointer;
        }
        .rw-card__status-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .rw-card__status-btn.is-done {
          background: #ecfdf5;
          border: 1.5px solid #059669;
          color: #065f46;
        }
        .rw-card__status-btn.is-pickup {
          background: #eff6ff;
          border: 1.5px solid #1d4ed8;
          color: #1e3a8a;
        }
        .rw-card__status-btn.is-wa {
          background: #fff7ed;
          border: 1.5px solid #ea580c;
          color: #9a3412;
        }
        .rw-card__status-btn.is-notif {
          background: #ecfdf5;
          border: 1.5px solid #059669;
          color: #065f46;
        }
        .rw-card__foot {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }
        .rw-card__btn {
          flex: 1;
          min-width: 72px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 34px;
          padding: 0 9px;
          border-radius: 8px;
          border: 1.5px solid #94a3b8;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
        }
        .rw-card__btn:hover {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .rw-card__btn.is-primary {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }
        .rw-card__btn.is-primary:hover {
          background: #1e40af;
        }

        /* Dark mode */
        body.dark-mode .rw-card {
          background: #131b2c;
          border-color: #334155;
        }
        body.dark-mode .rw-card.is-done { background: #172b4d; border-color: #172b4d; border-left-color: #60a5fa; }
        body.dark-mode .rw-card.is-cancel { background: #991b1b; border-color: #991b1b; border-left-color: #fca5a5; }
        body.dark-mode .rw-card__name,
        body.dark-mode .rw-card__total { color: #f8fafc; }
        body.dark-mode .rw-card__phone,
        body.dark-mode .rw-card__note,
        body.dark-mode .rw-card__date { color: #cbd5e1; }
        body.dark-mode .rw-card__items { background: #0f172a; }
        body.dark-mode .rw-card__item { color: #e2e8f0; }
        body.dark-mode .rw-card__item-more { color: #94a3b8; }
        body.dark-mode .rw-card__summary { border-top-color: #475569; }
        body.dark-mode .rw-card__btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-card__btn.is-primary {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .rw-card__status-btn.is-done {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .rw-card__status-btn.is-pickup {
          background: rgba(37, 99, 235, 0.28);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .rw-card__status-btn.is-wa {
          background: rgba(217, 119, 6, 0.28);
          border-color: #fbbf24;
          color: #fef3c7;
        }
        body.dark-mode .rw-card__status-btn.is-notif {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .rw-card.is-kb-active {
          outline-color: #60a5fa;
        }
      `}</style>
    </article>
  );
};

export default OrderCard;
