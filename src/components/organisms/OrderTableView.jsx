import React, { memo, useCallback, useEffect, useRef } from "react";
import {
  UncontrolledDropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from "reactstrap";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import CustomerAvatar from "components/atoms/CustomerAvatar";
import TableSkeleton from "components/molecules/TableSkeleton";
import EmptyState from "components/molecules/EmptyState";
import RupiahFormater from "utils/RupiahFormater";
import { useOrder } from "hooks/useOrder";
import { useOrderStore } from "store/orderStore";
import "assets/css/order-status.css";

const STATUS_META = {
  cuci:    { label: "Dicuci",  cls: "riwayat-badge--cuci",    icon: "fas fa-soap",         rowCls: "order-row-cuci" },
  setrika: { label: "Setrika", cls: "riwayat-badge--setrika", icon: "fas fa-tshirt",       rowCls: "order-row-setrika" },
  selesai: { label: "Selesai", cls: "riwayat-badge--selesai", icon: "fas fa-check-double", rowCls: "order-row-selesai" },
  diambil: { label: "Diambil", cls: "riwayat-badge--diambil", icon: "fas fa-box-open",     rowCls: "order-row-diambil" },
  batal:   { label: "Batal",   cls: "riwayat-badge--batal",   icon: "fas fa-ban",          rowCls: "order-row-batal" },
};

const getStatusMeta = (status) =>
  STATUS_META[status] || {
    label: status || "-",
    cls: "riwayat-badge--cuci",
    icon: "fas fa-info-circle",
    rowCls: "",
  };

const buildInvoiceMessage = (p) => {
  const hour = new Date().getHours();
  let greeting = "Malam";
  if (hour < 11) greeting = "Pagi";
  else if (hour < 15) greeting = "Siang";
  else if (hour < 18) greeting = "Sore";

  const customerName = p.customer?.nama || "";
  const paymentStatus = p.status_pembayaran === "Lunas" ? "Lunas" : "Belum Lunas";
  const total = new Intl.NumberFormat("id-ID").format(p.total_harga || 0);

  let items = "";
  if (Array.isArray(p.detail_pesanans)) {
    items = p.detail_pesanans
      .map((d, i) => {
        const nama = d.jenis_cuci?.nama || "Layanan";
        const qty = d.qty || 0;
        const estimasi = dayjs(p.tanggal_selesai).format("HH:mm, DD MMMM YYYY");
        return `${i + 1}. *${nama}*\n   • Qty: ${qty}\n   • Estimasi: *${estimasi}*`;
      })
      .join("\n");
  }

  return `Selamat ${greeting} kak *${customerName}* 👋\n\nPesanan laundry Anda telah kami terima. Berikut detailnya:\n\n📄 *Kode Pesanan:* ${p.kode_pesan}\n💳 *Pembayaran:* ${paymentStatus}\n💲 *Total:* Rp *${total}*\n\n🧺 *Detail Cucian:*\n${items}\n\n-------------------------\n🔗 Informasi Selengkapnya:\nhttps://harmonylaundrys.com/${p.kode_pesan}\n\n🙏 Terima kasih telah menggunakan layanan kami 🙏\n*Harmony Laundry*`;
};

const buildSelesaiMessage = (p) => {
  const hour = new Date().getHours();
  let greeting = "Malam";
  if (hour < 11) greeting = "Pagi";
  else if (hour < 15) greeting = "Siang";
  else if (hour < 18) greeting = "Sore";

  const customerName = p.customer?.nama || "";
  const paymentStatus = p.status_pembayaran === "Lunas" ? "Lunas" : "Belum Lunas";
  const total = new Intl.NumberFormat("id-ID").format(p.total_harga || 0);

  return `Halo selamat ${greeting} kak *${customerName}* 👋\n\nPesanan laundry Anda *${p.kode_pesan}* sudah *SELESAI* dan siap ${p.antar === 1 ? "diantar" : "diambil"}!\n\nStatus Pembayaran: *${paymentStatus}*\nTotal: *Rp ${total}*\n\nTerima kasih telah mempercayakan pakaian Anda di *Harmony Laundry*!`;
};

export const confirmStatusChange = async (pesan, nextStatus, updateStatus) => {
  const targetLabel = nextStatus === "selesai" ? "Selesai (Siap Diambil)" : "Sudah Diambil";
  const customerName = pesan.customer?.nama || "pelanggan ini";
  const result = await Swal.fire({
    title: `Ubah status ke "${targetLabel}"?`,
    text: `Pesanan ${pesan.kode_pesan} atas nama ${customerName}.`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: nextStatus === "selesai" ? "Ya, Tandai Selesai" : "Ya, Tandai Diambil",
    cancelButtonText: "Batal",
    confirmButtonColor: nextStatus === "selesai" ? "#047857" : "#1d4ed8",
    cancelButtonColor: "#475569",
    reverseButtons: true,
  });

  if (result.isConfirmed) {
    updateStatus(pesan.kode_pesan, nextStatus);
  }
};

const OrderRow = memo(({
  pesan,
  index,
  currentPage,
  perPage,
  isActive,
  onSelectIndex,
  toggleDetailModal,
  updateStatus,
  printName,
  printStrukFinal,
  printStrukCustomer,
  sendInvoice,
  sendNotification,
  isSendingInvoice = false,
  isSendingNotif = false,
  toggleInvoicePreviewModal,
  onCopyInvoice,
  onCopySelesai,
  onOpenChat,
}) => {
  const rowRef = useRef(null);
  const rowNumber = (currentPage - 1) * perPage + index + 1;
  const meta = getStatusMeta(pesan.status);
  const details = Array.isArray(pesan?.detail_pesanans) ? pesan.detail_pesanans : [];
  const isClosed = ["diambil", "batal"].includes(pesan.status);
  const isPaid = pesan.status_pembayaran === "Lunas";

  useEffect(() => {
    if (isActive && rowRef.current) {
      rowRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [isActive]);

  const waState =
    pesan.notify_pesan === 1
      ? { label: "WA Terkirim", cls: "riwayat-badge--wa-ok", icon: "fas fa-check" }
      : pesan.notify_pesan_error === 1
        ? { label: "WA Gagal", cls: "riwayat-badge--wa-err", icon: "fas fa-exclamation-triangle" }
        : { label: "WA Belum", cls: "riwayat-badge--wa-pending", icon: "fas fa-clock" };

  return (
    <tr
      ref={rowRef}
      data-rw-index={index}
      className={`align-middle ${meta.rowCls}${isActive ? " is-kb-active" : ""}`}
      onClick={() => {
        onSelectIndex?.(index);
        toggleDetailModal(pesan);
      }}
      style={{ cursor: "pointer" }}
    >
      <td className="text-center rw-td-num">{rowNumber}</td>

      {/* Pesanan */}
      <td className="rw-td-order">
        <div className="rw-order-top">
          <button
            type="button"
            className="rw-kode-btn riwayat-kode"
            title="Klik untuk menyalin kode pesanan"
            onClick={(e) => {
              e.stopPropagation();
              navigator.clipboard.writeText(pesan.kode_pesan);
              toast.success(`Kode disalin: ${pesan.kode_pesan}`, { autoClose: 1500 });
            }}
          >
            <span>{pesan.kode_pesan}</span>
            <i className="fas fa-copy" aria-hidden="true" />
          </button>

          {pesan.antar === 1 && (
            <span className="rw-tag-antar" title="Pesanan antar/jemput">
              <i className="fas fa-truck" aria-hidden="true" /> Antar
            </span>
          )}
        </div>

        <div className="rw-items">
          {details.slice(0, 3).map((detail, idx) => (
            <div key={idx} className="rw-item-line">
              • {detail.jenis_cuci?.nama || "Layanan"}
            </div>
          ))}
          {details.length > 3 && (
            <div className="rw-item-more">+{details.length - 3} layanan lainnya</div>
          )}
        </div>
      </td>

      {/* Pelanggan */}
      <td className="rw-td-cust">
        <div className="rw-cust">
          <div className="rw-cust__avatar">
            <CustomerAvatar customer={pesan.customer} fallbackType="initials" />
          </div>
          <div className="rw-cust__info">
            <div className="rw-cust__name">{pesan.customer?.nama || "—"}</div>
            {pesan.customer?.keterangan && (
              <div className="rw-cust__note">{pesan.customer.keterangan}</div>
            )}
          </div>
        </div>

        <div className="rw-cust__tags" onClick={(e) => e.stopPropagation()}>
          {pesan.customer?.telpon && (
            <button
              type="button"
              className="rw-wa-btn"
              onClick={() => onOpenChat(pesan.customer.telpon)}
              title="Buka chat WhatsApp pelanggan"
            >
              <i className="fab fa-whatsapp" aria-hidden="true" />
              <span>{pesan.customer.telpon}</span>
            </button>
          )}

          <span className={`riwayat-badge ${waState.cls}`} title="Status pengiriman invoice WhatsApp">
            <i className={waState.icon} aria-hidden="true" />
            <span>{waState.label}</span>
          </span>
        </div>
      </td>

      {/* Tagihan */}
      <td className="rw-td-total">
        <div className="rw-total">
          <RupiahFormater value={pesan.total_harga} />
        </div>
        <span className={`riwayat-badge ${isPaid ? "riwayat-badge--lunas" : "riwayat-badge--belum"}`}>
          <i className={`fas ${isPaid ? "fa-check-circle" : "fa-exclamation-circle"}`} aria-hidden="true" />
          <span>{isPaid ? "Lunas" : "Belum Lunas"}</span>
        </span>
      </td>

      {/* Status & Waktu */}
      <td className="rw-td-status" onClick={(e) => e.stopPropagation()}>
        <div className="rw-status-stack">
          <span className={`riwayat-badge ${meta.cls}`}>
            <i className={meta.icon} aria-hidden="true" />
            <span>{meta.label}</span>
          </span>

          <div className="rw-dates">
            <div><span>Masuk:</span> {dayjs(pesan.tanggal_pesan).format("DD MMM, HH:mm")}</div>
            <div><span>Selesai:</span> {dayjs(pesan.tanggal_selesai).format("DD MMM, HH:mm")}</div>
          </div>

          {!isClosed && (
            <div className="rw-quick-status">
              {["cuci", "setrika"].includes(pesan.status) && (
                <button
                  type="button"
                  className="rw-status-btn rw-status-btn--done"
                  onClick={() => confirmStatusChange(pesan, "selesai", updateStatus)}
                >
                  <i className="fas fa-check" aria-hidden="true" />
                  <span>Tandai Selesai</span>
                </button>
              )}
              {pesan.status === "selesai" && (
                <button
                  type="button"
                  className="rw-status-btn rw-status-btn--pickup"
                  onClick={() => confirmStatusChange(pesan, "diambil", updateStatus)}
                >
                  <i className="fas fa-box-open" aria-hidden="true" />
                  <span>Tandai Diambil</span>
                </button>
              )}
            </div>
          )}
        </div>
      </td>

      {/* Aksi */}
      <td className="rw-td-action" onClick={(e) => e.stopPropagation()}>
        <div className="rw-actions-stack">
          <div className="rw-actions">
            <button
              type="button"
              className="rw-act-btn rw-act-btn--primary"
              onClick={() => toggleInvoicePreviewModal(pesan)}
              title="Lihat pratinjau nota customer (tombol Spasi)"
            >
              <i className="fas fa-file-invoice" aria-hidden="true" />
              <span>Nota</span>
            </button>

            {pesan.status !== "batal" && (
              <UncontrolledDropdown>
                <DropdownToggle
                  tag="button"
                  className="rw-act-btn"
                  title="Pilihan cetak struk (tombol P)"
                  aria-label={`Menu cetak pesanan ${pesan.kode_pesan}`}
                >
                  <i className="fas fa-print" aria-hidden="true" />
                  <span>Cetak</span>
                  <i className="fas fa-chevron-down rw-act-caret" aria-hidden="true" />
                </DropdownToggle>

                <DropdownMenu end className="rw-menu">
                  <DropdownItem className="rw-menu-item" onClick={() => printName(pesan)}>
                    <i className="fas fa-user-tag text-primary" aria-hidden="true" />
                    <div>
                      <strong>Print Nama</strong>
                      <small>Label cuci (tanpa pembulatan)</small>
                    </div>
                  </DropdownItem>
                  <DropdownItem className="rw-menu-item" onClick={() => printStrukFinal(pesan)}>
                    <i className="fas fa-box-archive text-success" aria-hidden="true" />
                    <div>
                      <strong>Struk Packing</strong>
                      <small>Tempel di paket laundry</small>
                    </div>
                  </DropdownItem>
                  <DropdownItem className="rw-menu-item" onClick={() => printStrukCustomer(pesan)}>
                    <i className="fas fa-receipt text-info" aria-hidden="true" />
                    <div>
                      <strong>Struk Customer</strong>
                      <small>Format lengkap + kode QR</small>
                    </div>
                  </DropdownItem>
                </DropdownMenu>
              </UncontrolledDropdown>
            )}

            <UncontrolledDropdown>
              <DropdownToggle
                tag="button"
                className="rw-act-btn"
                title="Aksi lainnya (Detail & Salin Teks)"
                aria-label={`Aksi lainnya pesanan ${pesan.kode_pesan}`}
              >
                <i className="fas fa-ellipsis-h" aria-hidden="true" />
                <span>Lainnya</span>
              </DropdownToggle>

              <DropdownMenu end className="rw-menu">
                <DropdownItem className="rw-menu-item" onClick={() => toggleDetailModal(pesan)}>
                  <i className="fas fa-eye text-primary" aria-hidden="true" />
                  <div>
                    <strong>Lihat Rincian</strong>
                    <small>Buka ringkasan pesanan (Enter)</small>
                  </div>
                </DropdownItem>
                <DropdownItem divider />
                <DropdownItem className="rw-menu-item" onClick={() => onCopyInvoice(pesan)}>
                  <i className="fas fa-copy text-secondary" aria-hidden="true" />
                  <div>
                    <strong>Salin Teks Invoice</strong>
                    <small>Untuk kirim manual via WA</small>
                  </div>
                </DropdownItem>
                <DropdownItem className="rw-menu-item" onClick={() => onCopySelesai(pesan)}>
                  <i className="fas fa-comment-dots text-secondary" aria-hidden="true" />
                  <div>
                    <strong>Salin Teks Selesai</strong>
                    <small>Pesan pengingat siap ambil</small>
                  </div>
                </DropdownItem>
              </DropdownMenu>
            </UncontrolledDropdown>
          </div>

          {!isClosed && (
            <div className="rw-actions rw-actions--wa">
              <button
                type="button"
                className="rw-act-btn rw-act-btn--wa-inv"
                disabled={isSendingInvoice}
                onClick={() => sendInvoice(pesan.kode_pesan)}
                title={
                  pesan.notify_pesan === 1
                    ? "Kirim ulang invoice ke WhatsApp (tombol W)"
                    : "Kirim invoice ke WhatsApp (tombol W)"
                }
              >
                <i className={`fas ${isSendingInvoice ? "fa-circle-notch fa-spin" : "fa-paper-plane"}`} aria-hidden="true" />
                <span>{isSendingInvoice ? "Mengirim..." : pesan.notify_pesan === 1 ? "Ulang Invoice" : "Invoice WA"}</span>
              </button>
              <button
                type="button"
                className="rw-act-btn rw-act-btn--wa-notif"
                disabled={isSendingNotif}
                onClick={() => sendNotification(pesan.kode_pesan)}
                title="Kirim notifikasi cucian selesai ke WhatsApp (tombol N)"
              >
                <i className={`fas ${isSendingNotif ? "fa-circle-notch fa-spin" : "fa-bell"}`} aria-hidden="true" />
                <span>{isSendingNotif ? "Mengirim..." : "Notif WA"}</span>
              </button>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
});

const OrderTableView = ({ activeIndex = -1, onSelectIndex }) => {
  const {
    pesanan,
    isLoading,
    toggleDetailModal,
    updateStatus,
    printName,
    printStrukFinal,
    printStrukCustomer,
    sendInvoice,
    sendNotification,
    sendingWaKeys,
    toggleInvoicePreviewModal,
  } = useOrder();

  const resetFilters = useOrderStore((state) => state.resetFilters);
  const navigate = useNavigate();

  const onOpenChat = useCallback((telpon) => {
    navigate("/admin/messages", { state: { phone: telpon } });
  }, [navigate]);

  const copyInvoiceMessage = useCallback((p) => {
    navigator.clipboard.writeText(buildInvoiceMessage(p))
      .then(() => toast.success("Pesan invoice berhasil disalin"))
      .catch(() => toast.error("Gagal menyalin pesan invoice"));
  }, []);

  const copySelesaiMessage = useCallback((p) => {
    navigator.clipboard.writeText(buildSelesaiMessage(p))
      .then(() => toast.success("Pesan selesai berhasil disalin"))
      .catch(() => toast.error("Gagal menyalin pesan selesai"));
  }, []);

  const rows = Array.isArray(pesanan?.data) ? pesanan.data : [];

  return (
    <div className="rw-table-wrap">
      <div className="table-responsive">
        <table className="table riwayat-table align-middle mb-0">
          <thead>
            <tr>
              <th className="text-center" style={{ width: 52 }}>No</th>
              <th>Pesanan</th>
              <th>Pelanggan</th>
              <th>Tagihan</th>
              <th>Status &amp; Waktu</th>
              <th style={{ width: 248 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton
                rows={6}
                cols={6}
                colWidths={["36px", "72%", "78%", "64%", "70%", "84%"]}
              />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <EmptyState
                    icon="fas fa-receipt"
                    title="Tidak ada transaksi ditemukan"
                    description="Coba ubah kata kunci pencarian, status, atau rentang tanggal."
                    actionLabel="Reset Filter"
                    onAction={resetFilters}
                  />
                </td>
              </tr>
            ) : (
              rows.map((pesan, index) => (
                <OrderRow
                  key={pesan.kode_pesan || pesan.id || index}
                  pesan={pesan}
                  index={index}
                  currentPage={pesanan.current_page || 1}
                  perPage={pesanan.per_page || 10}
                  isActive={activeIndex === index}
                  onSelectIndex={onSelectIndex}
                  toggleDetailModal={toggleDetailModal}
                  updateStatus={updateStatus}
                  printName={printName}
                  printStrukFinal={printStrukFinal}
                  printStrukCustomer={printStrukCustomer}
                  sendInvoice={sendInvoice}
                  sendNotification={sendNotification}
                  isSendingInvoice={Boolean(sendingWaKeys?.[`${pesan.kode_pesan}:invoice`])}
                  isSendingNotif={Boolean(sendingWaKeys?.[`${pesan.kode_pesan}:notif`])}
                  toggleInvoicePreviewModal={toggleInvoicePreviewModal}
                  onCopyInvoice={copyInvoiceMessage}
                  onCopySelesai={copySelesaiMessage}
                  onOpenChat={onOpenChat}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .rw-table-wrap {
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 14px;
          overflow: hidden;
        }
        .riwayat-table {
          margin: 0;
          color: #0f172a;
        }
        .riwayat-table thead th {
          padding: 10px 12px;
          font-size: 0.74rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          color: #334155;
          background: #e2e8f0;
          border-bottom: 1.5px solid #cbd5e1;
          white-space: nowrap;
        }
        .riwayat-table tbody td {
          padding: 10px 12px;
          border-bottom: 1px solid #cbd5e1;
          vertical-align: middle;
        }
        .riwayat-table tbody tr:last-child td { border-bottom: 0; }

        .rw-td-num {
          font-size: 0.8rem;
          font-weight: 700;
          color: #475569;
          font-variant-numeric: tabular-nums;
        }
        .rw-td-order { min-width: 195px; }
        .rw-order-top {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 4px;
        }
        .rw-kode-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 7px;
          border-radius: 6px;
          border: 1px solid #bfdbfe;
          background: #eff6ff;
          color: #1e40af;
          font-size: 0.78rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
        }
        .rw-kode-btn:hover {
          background: #dbeafe;
          border-color: #1d4ed8;
        }
        .rw-tag-antar {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 6px;
          background: #e0f2fe;
          color: #075985;
          font-size: 0.75rem;
          font-weight: 800;
        }
        .rw-items {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .rw-item-line {
          font-size: 0.76rem;
          font-weight: 600;
          color: #334155;
          line-height: 1.3;
        }
        .rw-item-more {
          font-size: 0.72rem;
          font-weight: 700;
          color: #475569;
          font-style: italic;
        }

        /* Pelanggan */
        .rw-td-cust { min-width: 205px; }
        .rw-cust {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 5px;
        }
        .rw-cust__avatar {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          border-radius: 50%;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #dbeafe;
          color: #1e3a8a;
          font-weight: 800;
          font-size: 0.8rem;
        }
        .rw-cust__info { min-width: 0; }
        .rw-cust__name {
          font-size: 0.86rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .rw-cust__note {
          font-size: 0.72rem;
          font-weight: 600;
          color: #475569;
        }
        .rw-cust__tags {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          align-items: center;
        }
        .rw-wa-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid #86efac;
          background: #f0fdf4;
          color: #166534;
          font-size: 0.72rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
        }
        .rw-wa-btn:hover { background: #dcfce7; }

        /* Tagihan */
        .rw-td-total {
          min-width: 132px;
          white-space: nowrap;
        }
        .rw-total {
          font-size: 0.94rem;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 4px;
          font-variant-numeric: tabular-nums;
        }

        /* Status & Waktu */
        .rw-td-status { min-width: 170px; }
        .rw-status-stack {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
        }
        .rw-dates {
          font-size: 0.72rem;
          font-weight: 600;
          color: #334155;
          line-height: 1.35;
          font-variant-numeric: tabular-nums;
        }
        .rw-dates span {
          color: #475569;
          font-weight: 700;
        }
        .rw-quick-status { display: flex; gap: 5px; flex-wrap: wrap; }
        .rw-status-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 28px;
          padding: 0 9px;
          border-radius: 7px;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .rw-status-btn--done {
          background: #ecfdf5;
          border: 1.5px solid #059669;
          color: #065f46;
        }
        .rw-status-btn--done:hover { background: #d1fae5; }
        .rw-status-btn--pickup {
          background: #eff6ff;
          border: 1.5px solid #1d4ed8;
          color: #1e3a8a;
        }
        .rw-status-btn--pickup:hover { background: #dbeafe; }

        /* Aksi */
        .rw-actions-stack {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .rw-actions {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: nowrap;
        }
        .rw-actions--wa .rw-act-btn {
          flex: 1;
          height: 30px;
          font-size: 0.74rem;
        }
        .rw-act-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 32px;
          padding: 0 9px;
          border-radius: 7px;
          border: 1.5px solid #94a3b8;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .rw-act-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .rw-act-btn:hover:not(:disabled) {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .rw-act-btn--primary {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }
        .rw-act-btn--primary:hover {
          background: #1e40af;
          border-color: #1e40af;
          color: #ffffff;
        }
        .rw-act-btn--wa-inv {
          background: #fff7ed;
          border-color: #ea580c;
          color: #9a3412;
        }
        .rw-act-btn--wa-inv:hover {
          background: #ffedd5;
          border-color: #c2410c;
          color: #7c2d12;
        }
        .rw-act-btn--wa-notif {
          background: #ecfdf5;
          border-color: #059669;
          color: #065f46;
        }
        .rw-act-btn--wa-notif:hover {
          background: #d1fae5;
          border-color: #047857;
          color: #064e3b;
        }
        .rw-act-caret { font-size: 0.7rem; }

        /* Sorotan navigasi keyboard */
        .riwayat-table tbody tr.is-kb-active {
          outline: 2.5px solid #2563eb;
          outline-offset: -2px;
          position: relative;
          z-index: 2;
        }
        .riwayat-table tbody tr.is-kb-active td:first-child {
          box-shadow: inset 6px 0 0 #2563eb;
        }
        .riwayat-table tbody tr.order-row-diambil.is-kb-active,
        .riwayat-table tbody tr.order-row-batal.is-kb-active {
          outline: 2.5px solid #fde047;
          outline-offset: -2px;
        }

        /* Dropdown menu jelas & lapang */
        .rw-menu {
          min-width: 240px;
          padding: 8px !important;
          border-radius: 12px !important;
          border: 1.5px solid #cbd5e1 !important;
          box-shadow: 0 14px 32px rgba(15, 23, 42, 0.2) !important;
        }
        .rw-menu-item {
          display: flex !important;
          align-items: center;
          gap: 12px;
          padding: 9px 12px !important;
          border-radius: 8px;
          font-size: 0.875rem !important;
        }
        .rw-menu-item i {
          width: 18px;
          text-align: center;
          font-size: 1rem;
        }
        .rw-menu-item strong {
          display: block;
          font-size: 0.875rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .rw-menu-item small {
          display: block;
          font-size: 0.75rem;
          color: #475569;
          font-weight: 500;
        }
        .rw-menu-item:hover { background: #eff6ff !important; }

        /* Dark mode */
        body.dark-mode .rw-table-wrap {
          background: #131b2c;
          border-color: #334155;
        }
        body.dark-mode .riwayat-table { color: #f1f5f9; }
        body.dark-mode .riwayat-table thead th {
          background: #0f172a;
          color: #e2e8f0;
          border-bottom-color: #334155;
        }
        body.dark-mode .riwayat-table tbody td { border-bottom-color: #334155; }
        body.dark-mode .rw-td-num { color: #cbd5e1; }
        body.dark-mode .rw-kode-btn {
          background: rgba(37, 99, 235, 0.25);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .rw-tag-antar {
          background: rgba(2, 132, 199, 0.25);
          color: #bae6fd;
        }
        body.dark-mode .rw-item-line,
        body.dark-mode .rw-dates,
        body.dark-mode .rw-dates span,
        body.dark-mode .rw-cust__note { color: #cbd5e1; }
        body.dark-mode .rw-item-more { color: #94a3b8; }
        body.dark-mode .rw-cust__name,
        body.dark-mode .rw-total { color: #f8fafc; }
        body.dark-mode .rw-wa-btn {
          background: rgba(22, 101, 52, 0.35);
          border-color: #4ade80;
          color: #dcfce7;
        }
        body.dark-mode .rw-status-btn--done {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .rw-status-btn--pickup {
          background: rgba(37, 99, 235, 0.28);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .rw-act-btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-act-btn--primary {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .rw-act-btn--wa-inv {
          background: rgba(217, 119, 6, 0.28);
          border-color: #fbbf24;
          color: #fef3c7;
        }
        body.dark-mode .rw-act-btn--wa-notif {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .riwayat-table tbody tr.is-kb-active {
          outline-color: #60a5fa;
        }
        body.dark-mode .rw-menu {
          background: #1e293b !important;
          border-color: #475569 !important;
        }
        body.dark-mode .rw-menu-item strong { color: #f8fafc; }
        body.dark-mode .rw-menu-item small { color: #cbd5e1; }
        body.dark-mode .rw-menu-item:hover { background: #26354d !important; }
      `}</style>
    </div>
  );
};

export default OrderTableView;
