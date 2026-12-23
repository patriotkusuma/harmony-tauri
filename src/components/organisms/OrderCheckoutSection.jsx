/* ================================================================
   Kasir — OrderCheckoutSection (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   - Opsi penting (Antar/Jemput, Catatan, Gabung Tagihan Lama)
     langsung terlihat tanpa tersembunyi di balik ikon kecil
   - Pilihan Bayar Nanti / Bayar Sekarang besar, jelas, kontras tinggi
   - Total Tagihan 28px tabular-nums & tombol Proses Pesanan 56px
   - Jika tombol belum aktif, tampilkan langkah yang harus dilengkapi
   ================================================================ */
import React, { useState } from 'react';
import { Input, Modal } from 'reactstrap';
import dayjs from 'dayjs';
import RupiahFormater from 'utils/RupiahFormater';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { formatRupiah } from 'utils/customerInsights';

const SettingRow = ({ icon, title, description, checked, onClick, tone = 'success' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    className={`kasir-set__row ${checked ? 'is-on' : ''} kasir-set__row--${tone}`}
    onClick={onClick}
  >
    <span className="kasir-set__row-icon" aria-hidden="true">
      <i className={icon} />
    </span>
    <span className="kasir-set__row-copy">
      <span className="kasir-set__row-title">{title}</span>
      {description && <span className="kasir-set__row-desc">{description}</span>}
    </span>
    <span className={`kasir-set__switch ${checked ? 'is-on' : ''}`} aria-hidden="true">
      <span />
    </span>
  </button>
);

const OrderCheckoutSection = ({
  nama,
  telpon,
  estimasi,
  subTotal,
  isLunas,
  setIsLunas,
  antar,
  setAntar,
  gabungBill,
  setGabungBill,
  keterangan,
  setKeterangan,
  onSubmitOrder,
  isOrderDisabled,
  isSubmitting = false,
  onSendConfirmation,
  customerInsights,
  cartItems,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const debt = Number(customerInsights?.outstanding_amount || 0);
  const hasDebt = debt > 0;
  const hasCartItems = Boolean(cartItems && Object.keys(cartItems).length > 0);
  const hasItems = Number(subTotal || 0) > 0 || hasCartItems;
  const hasNote = Boolean(keterangan?.trim());

  const estimasiText = estimasi && hasItems
    ? dayjs(estimasi).format('HH:mm, DD MMM')
    : null;

  const disabledHint = !nama
    ? 'Pilih pelanggan dulu'
    : !hasItems
      ? 'Pilih paket dulu'
      : 'Lengkapi data dulu';

  const closeSettings = () => setSettingsOpen(false);

  const handleSendConfirmation = async () => {
    if (!telpon) {
      toast.warning('Nomor WhatsApp pelanggan belum diisi.');
      return;
    }

    const { value: weight } = await Swal.fire({
      title: 'Kirim tagihan ke WhatsApp',
      input: 'number',
      inputLabel: 'Berat cucian (kg)',
      inputPlaceholder: 'Misal: 2.5',
      inputAttributes: { step: '0.1', min: '0' },
      showCancelButton: true,
      confirmButtonText: 'Kirim Tagihan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#047857',
      cancelButtonColor: '#475569',
      html: '<p class="mb-0" style="font-size:0.95rem;color:#334155">Pelanggan akan menerima rincian tagihan yang belum dibayar.</p>',
    });

    if (!weight) return;

    try {
      // Backend memakai satuan gram.
      const weightInGrams = parseFloat(weight) * 1000;
      await onSendConfirmation(weightInGrams);
      toast.success('Tagihan berhasil dikirim ke WhatsApp.');
    } catch (error) {
      toast.error('Gagal mengirim tagihan ke WhatsApp.');
    }
  };

  return (
    <>
      <footer className="kasir-co" aria-label="Ringkasan dan pembayaran pesanan">
        {/* Baris 1: Opsi cepat sejajar satu baris agar hemat ruang vertikal */}
        <div className="kasir-co__opts">
          <button
            type="button"
            className={`kasir-co__opt-btn ${antar === 1 ? 'is-on' : ''}`}
            onClick={() => setAntar(antar === 1 ? 0 : 1)}
            aria-pressed={antar === 1}
            title={antar === 1 ? 'Antar / Jemput aktif' : 'Aktifkan Antar / Jemput'}
          >
            <i className={`fas ${antar === 1 ? 'fa-check-square' : 'fa-truck'}`} aria-hidden="true" />
            <span>{antar === 1 ? 'Antar: Ya' : 'Antar / Jemput'}</span>
          </button>

          <button
            type="button"
            className={`kasir-co__opt-btn ${hasNote ? 'is-note-on' : ''}`}
            onClick={() => setSettingsOpen(true)}
            title={hasNote ? `Catatan: ${keterangan}` : 'Tambah catatan atau kirim tagihan WA'}
          >
            <i className={`fas ${hasNote ? 'fa-check-circle' : 'fa-sticky-note'}`} aria-hidden="true" />
            <span>{hasNote ? 'Catatan ✓' : 'Catatan'}</span>
          </button>

          {hasDebt && (
            <button
              type="button"
              className={`kasir-co__opt-btn kasir-co__opt-btn--merge ${gabungBill ? 'is-merge-on' : ''}`}
              onClick={() => setGabungBill(!gabungBill)}
              aria-pressed={gabungBill}
              title={`Gabung tagihan lama (${formatRupiah(debt)})`}
            >
              <i className={`fas ${gabungBill ? 'fa-check-square' : 'far fa-square'}`} aria-hidden="true" />
              <span>Gabung Lama</span>
            </button>
          )}
        </div>

        {/* Baris 2: Pilihan status pembayaran tegas */}
        <div className="kasir-co__pay" role="group" aria-label="Status pembayaran">
          <button
            type="button"
            className={`kasir-co__pay-btn kasir-co__pay-btn--later ${!isLunas ? 'is-active' : ''}`}
            onClick={() => setIsLunas(false)}
            aria-pressed={!isLunas}
          >
            <i className={`fas ${!isLunas ? 'fa-check-circle' : 'fa-clock'}`} aria-hidden="true" />
            <span>Bayar Nanti</span>
          </button>

          <button
            type="button"
            className={`kasir-co__pay-btn kasir-co__pay-btn--now ${isLunas ? 'is-active' : ''}`}
            onClick={() => setIsLunas(true)}
            aria-pressed={isLunas}
          >
            <i className={`fas ${isLunas ? 'fa-check-circle' : 'fa-money-bill-wave'}`} aria-hidden="true" />
            <span>Bayar Sekarang</span>
          </button>
        </div>

        {/* Baris 3: Total Tagihan & Tombol Simpan sejajar */}
        <div className="kasir-co__action-row">
          <div className="kasir-co__total">
            <span className="kasir-co__total-label">
              Total{estimasiText ? ` · ± ${estimasiText}` : ''}
            </span>
            <strong className="kasir-co__total-amount">
              <RupiahFormater value={subTotal} />
            </strong>
          </div>

          <button
            type="button"
            className={`kasir-co__submit ${isLunas ? 'is-paying' : ''}`}
            disabled={isOrderDisabled || isSubmitting}
            onClick={onSubmitOrder}
          >
            <span className="kasir-co__submit-title">
              {isSubmitting && <i className="fas fa-circle-notch fa-spin me-1" aria-hidden="true" />}
              <span>
                {isSubmitting
                  ? 'Menyimpan...'
                  : isLunas
                    ? 'Lanjut Bayar'
                    : 'Simpan Pesanan'}
              </span>
              {!isOrderDisabled && !isSubmitting && <kbd className="kasir-co__submit-key">F8</kbd>}
            </span>
            <span className="kasir-co__submit-sub">
              {isSubmitting
                ? 'Mohon tunggu sebentar'
                : isOrderDisabled
                  ? disabledHint
                  : isLunas
                    ? 'Hitung uang & kembalian'
                    : 'Simpan belum lunas'}
            </span>
          </button>
        </div>
      </footer>

      <Modal
        isOpen={settingsOpen}
        toggle={closeSettings}
        centered
        contentClassName="kasir-set-modal"
      >
        <div className="kasir-set">
          <header className="kasir-set__head">
            <div>
              <h4>Catatan &amp; Pengaturan Pesanan</h4>
              <p>Semua pilihan di bawah bersifat opsional.</p>
            </div>
            <button
              type="button"
              className="kasir-set__close"
              onClick={closeSettings}
              aria-label="Tutup pengaturan"
            >
              <i className="fas fa-times" aria-hidden="true" />
              <span>Tutup</span>
            </button>
          </header>

          <div className="kasir-set__body">
            <SettingRow
              icon="fas fa-truck"
              title="Antar / Jemput Kurir"
              description={antar === 1 ? 'Aktif — pesanan diantar atau dijemput kurir.' : 'Tidak aktif — pelanggan ambil sendiri di toko.'}
              checked={antar === 1}
              onClick={() => setAntar(antar === 1 ? 0 : 1)}
            />

            {hasDebt && (
              <SettingRow
                icon="fas fa-object-group"
                title="Gabung dengan Tagihan Lama"
                description={`Pelanggan masih punya tagihan ${formatRupiah(debt)}.`}
                checked={gabungBill}
                onClick={() => setGabungBill(!gabungBill)}
                tone="info"
              />
            )}

            <div className="kasir-set__note">
              <label htmlFor="order-note" className="kasir-set__note-label">
                <i className="fas fa-sticky-note" aria-hidden="true" />
                Catatan Pesanan
                <span>(opsional)</span>
              </label>
              <Input
                id="order-note"
                type="textarea"
                rows="3"
                className="kasir-set__note-input"
                placeholder="Contoh: baju putih pisah, jemput jam 5 sore..."
                value={keterangan}
                onChange={(event) => setKeterangan(event.target.value)}
              />
            </div>

            {telpon && hasDebt && (
              <button type="button" className="kasir-set__wa" onClick={handleSendConfirmation}>
                <span className="kasir-set__wa-icon" aria-hidden="true">
                  <i className="fab fa-whatsapp" />
                </span>
                <span className="kasir-set__wa-copy">
                  <span className="kasir-set__wa-title">Kirim Tagihan lewat WhatsApp</span>
                  <span className="kasir-set__wa-desc">Kirim rincian tagihan yang belum dibayar ke pelanggan.</span>
                </span>
                <i className="fas fa-paper-plane kasir-set__wa-send" aria-hidden="true" />
              </button>
            )}
          </div>

          <footer className="kasir-set__footer">
            <button type="button" className="kasir-set__done" onClick={closeSettings}>
              Selesai
            </button>
          </footer>
        </div>
      </Modal>

      <style>{`
        .kasir-co {
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 12px 10px;
          border-top: 2px solid #cbd5e1;
          background: #ffffff;
        }

        /* Baris 1: opsi cepat satu baris */
        .kasir-co__opts {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .kasir-co__opt-btn {
          flex: 1;
          min-width: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 32px;
          padding: 0 8px;
          border: 1.5px solid #94a3b8;
          border-radius: 8px;
          background: #f8fafc;
          color: #1e293b;
          font-size: 0.75rem;
          font-weight: 800;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-co__opt-btn--merge { flex: 1.1; }
        .kasir-co__opt-btn:hover {
          background: #eff6ff;
          border-color: #2563eb;
          color: #1d4ed8;
        }
        .kasir-co__opt-btn.is-on {
          background: #d1fae5;
          border-color: #059669;
          color: #065f46;
        }
        .kasir-co__opt-btn.is-note-on {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1e3a8a;
        }
        .kasir-co__opt-btn.is-merge-on {
          background: #e0f2fe;
          border-color: #0284c7;
          color: #0c4a6e;
        }

        /* Baris 2: Pilihan Bayar Nanti / Bayar Sekarang */
        .kasir-co__pay {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
        }
        .kasir-co__pay-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 36px;
          padding: 0 8px;
          border: 2px solid #cbd5e1;
          border-radius: 9px;
          background: #f8fafc;
          color: #334155;
          font-size: 0.875rem;
          font-weight: 800;
          white-space: nowrap;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-co__pay-btn:hover {
          border-color: #64748b;
          color: #0f172a;
        }
        .kasir-co__pay-btn--later.is-active {
          background: #fff7ed;
          border-color: #c2410c;
          color: #9a3412;
        }
        .kasir-co__pay-btn--now.is-active {
          background: #ecfdf5;
          border-color: #047857;
          color: #065f46;
        }

        /* Baris 3: Total & Tombol Simpan berdampingan */
        .kasir-co__action-row {
          display: flex;
          align-items: stretch;
          gap: 10px;
        }
        .kasir-co__total {
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-width: 0;
          flex: 0 0 auto;
          padding: 2px 2px;
        }
        .kasir-co__total-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: #475569;
          line-height: 1.2;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-co__total-amount {
          margin-top: 2px;
          font-size: 1.45rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.1;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }

        /* Tombol Proses Utama */
        .kasir-co__submit {
          flex: 1;
          min-width: 0;
          min-height: 50px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1px;
          padding: 6px 12px;
          border: 0;
          border-radius: 10px;
          background: #1d4ed8;
          color: #ffffff;
          text-align: center;
          cursor: pointer;
          transition: background .15s ease, transform .15s ease;
        }
        .kasir-co__submit:not(:disabled):hover {
          background: #1e40af;
        }
        .kasir-co__submit.is-paying {
          background: #047857;
        }
        .kasir-co__submit.is-paying:not(:disabled):hover {
          background: #065f46;
        }
        .kasir-co__submit:not(:disabled):active { transform: scale(0.99); }
        .kasir-co__submit:disabled {
          background: #e2e8f0;
          border: 1.5px solid #cbd5e1;
          color: #334155;
          cursor: not-allowed;
        }
        .kasir-co__submit-title {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 0.9375rem;
          font-weight: 800;
          line-height: 1.2;
          white-space: nowrap;
        }
        .kasir-co__submit-key {
          padding: 1px 6px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.22);
          border: 1px solid rgba(255, 255, 255, 0.45);
          color: #ffffff;
          font-size: 0.75rem;
          font-weight: 800;
          font-family: inherit;
          line-height: 1.2;
        }
        .kasir-co__submit-sub {
          font-size: 0.75rem;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.92);
          line-height: 1.2;
          white-space: nowrap;
        }
        .kasir-co__submit:disabled .kasir-co__submit-sub {
          color: #475569;
        }

        /* ── Modal Pengaturan & Catatan ───────────────────────── */
        .kasir-set-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
          max-height: calc(100vh - 24px);
          box-shadow: 0 24px 60px -16px rgba(15, 23, 42, .45) !important;
        }
        .kasir-set {
          display: flex;
          flex-direction: column;
          max-height: calc(100vh - 24px);
          background: #ffffff;
        }
        .kasir-set__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
          padding: 18px 20px 14px;
          border-bottom: 1.5px solid #cbd5e1;
        }
        .kasir-set__head h4 {
          margin: 0;
          font-size: 1.1875rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .kasir-set__head p {
          margin: 3px 0 0;
          font-size: 0.875rem;
          font-weight: 600;
          color: #475569;
        }
        .kasir-set__close {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 38px;
          padding: 0 12px;
          flex-shrink: 0;
          border: 1.5px solid #cbd5e1;
          border-radius: 9px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
        }
        .kasir-set__close:hover { background: #e2e8f0; }
        .kasir-set__body {
          max-height: 58vh;
          overflow-y: auto;
          padding: 16px 20px 6px;
        }
        .kasir-set__row {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px 14px;
          margin-bottom: 10px;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
          background: #f8fafc;
          text-align: left;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease;
        }
        .kasir-set__row:hover {
          background: #eff6ff;
          border-color: #2563eb;
        }
        .kasir-set__row.is-on {
          background: #ecfdf5;
          border-color: #059669;
        }
        .kasir-set__row--info.is-on {
          background: #e0f2fe;
          border-color: #0284c7;
        }
        .kasir-set__row-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #e2e8f0;
          color: #334155;
          font-size: 1rem;
        }
        .kasir-set__row.is-on .kasir-set__row-icon {
          background: #047857;
          color: #ffffff;
        }
        .kasir-set__row--info.is-on .kasir-set__row-icon {
          background: #0284c7;
          color: #ffffff;
        }
        .kasir-set__row-copy {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .kasir-set__row-title {
          font-size: 1rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .kasir-set__row-desc {
          font-size: 0.875rem;
          font-weight: 500;
          color: #334155;
          line-height: 1.35;
        }
        .kasir-set__switch {
          position: relative;
          width: 48px;
          height: 28px;
          flex-shrink: 0;
          border-radius: 999px;
          background: #94a3b8;
          transition: background .15s ease;
        }
        .kasir-set__switch span {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(0, 0, 0, .25);
          transition: transform .15s ease;
        }
        .kasir-set__switch.is-on { background: #047857; }
        .kasir-set__row--info .kasir-set__switch.is-on { background: #0284c7; }
        .kasir-set__switch.is-on span { transform: translateX(20px); }
        .kasir-set__note { margin-bottom: 12px; }
        .kasir-set__note-label {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-bottom: 6px;
          font-size: 0.9375rem;
          font-weight: 800;
          color: #0f172a;
        }
        .kasir-set__note-label i { color: #334155; }
        .kasir-set__note-label span {
          font-size: 0.8125rem;
          font-weight: 600;
          color: #475569;
        }
        .kasir-set__note-input {
          border: 1.5px solid #94a3b8 !important;
          border-radius: 10px !important;
          font-size: 1rem !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          background: #f8fafc !important;
          box-shadow: none !important;
          padding: 10px 12px !important;
          resize: vertical;
        }
        .kasir-set__note-input:focus {
          border-color: #1d4ed8 !important;
          background: #ffffff !important;
        }
        .kasir-set__wa {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 12px 14px;
          margin-bottom: 10px;
          border: 1.5px solid #059669;
          border-radius: 12px;
          background: #ecfdf5;
          text-align: left;
          cursor: pointer;
        }
        .kasir-set__wa-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #047857;
          color: #ffffff;
          font-size: 1.15rem;
        }
        .kasir-set__wa-copy {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .kasir-set__wa-title { font-size: 0.9375rem; font-weight: 800; color: #065f46; }
        .kasir-set__wa-desc { font-size: 0.8125rem; font-weight: 600; color: #047857; }
        .kasir-set__wa-send { font-size: 1rem; color: #047857; }
        .kasir-set__footer { flex-shrink: 0; padding: 12px 20px 18px; }
        .kasir-set__done {
          width: 100%;
          height: 48px;
          border: 0;
          border-radius: 11px;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
        }
        .kasir-set__done:hover { background: #1e40af; }

        /* ── Dark mode ─────────────────────────────────────── */
        body.dark-mode .kasir-co {
          background: #131b2c;
          border-top-color: #334155;
        }
        body.dark-mode .kasir-co__opt-btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-co__opt-btn.is-on {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .kasir-co__opt-btn.is-note-on {
          background: rgba(37, 99, 235, 0.28);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .kasir-co__opt-btn.is-merge-on {
          background: rgba(2, 132, 199, 0.28);
          border-color: #38bdf8;
          color: #e0f2fe;
        }
        body.dark-mode .kasir-co__pay-btn {
          background: #1e293b;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-co__pay-btn--later.is-active {
          background: rgba(194, 65, 12, 0.28);
          border-color: #fb923c;
          color: #ffedd5;
        }
        body.dark-mode .kasir-co__pay-btn--now.is-active {
          background: rgba(4, 120, 87, 0.32);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .kasir-co__total-label { color: #cbd5e1; }
        body.dark-mode .kasir-co__total-amount { color: #f8fafc; }
        body.dark-mode .kasir-co__submit:disabled {
          background: #1e293b;
          border-color: #475569;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-co__submit:disabled .kasir-co__submit-sub { color: #cbd5e1; }
        body.dark-mode .kasir-set { background: #131b2c; }
        body.dark-mode .kasir-set__head { border-bottom-color: #334155; }
        body.dark-mode .kasir-set__head h4 { color: #f8fafc; }
        body.dark-mode .kasir-set__head p { color: #cbd5e1; }
        body.dark-mode .kasir-set__close {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-set__row {
          background: #1e293b;
          border-color: #475569;
        }
        body.dark-mode .kasir-set__row.is-on {
          background: rgba(4, 120, 87, 0.25);
          border-color: #34d399;
        }
        body.dark-mode .kasir-set__row--info.is-on {
          background: rgba(2, 132, 199, 0.25);
          border-color: #38bdf8;
        }
        body.dark-mode .kasir-set__row-icon {
          background: #0f172a;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-set__row-title { color: #f8fafc; }
        body.dark-mode .kasir-set__row-desc { color: #cbd5e1; }
        body.dark-mode .kasir-set__switch { background: #64748b; }
        body.dark-mode .kasir-set__note-label { color: #f1f5f9; }
        body.dark-mode .kasir-set__note-label i,
        body.dark-mode .kasir-set__note-label span { color: #cbd5e1; }
        body.dark-mode .kasir-set__note-input {
          background: #0f172a !important;
          border-color: #475569 !important;
          color: #f8fafc !important;
        }
        body.dark-mode .kasir-set__wa {
          background: rgba(4, 120, 87, 0.2);
          border-color: #34d399;
        }
        body.dark-mode .kasir-set__wa-title { color: #d1fae5; }
        body.dark-mode .kasir-set__wa-desc { color: #a7f3d0; }
        body.dark-mode .kasir-set__wa-send { color: #34d399; }
      `}</style>
    </>
  );
};

export default OrderCheckoutSection;
