/* ================================================================
   Kasir — OrderHeader (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   Panel atas solid putih berkontras tinggi:
   - Judul besar & tanggal yang jelas terbaca dari jarak duduk
   - Nomor nota aktif jelas dalam kotak khusus
   - Tombol aksi lebar berlabel Bahasa Indonesia + ikon + pintasan
   ================================================================ */
import React, { useEffect, useState } from 'react';

const pad = (value) => String(value).padStart(2, '0');

const formatNow = () => {
  const now = new Date();
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} · ${pad(now.getHours())}.${pad(now.getMinutes())}`;
};

const ActionButton = ({ icon, label, shortcut, onClick }) => (
  <button
    type="button"
    className="kasir-head__action"
    onClick={onClick}
    title={`${label} (tombol ${shortcut})`}
  >
    <i className={icon} aria-hidden="true" />
    <span className="kasir-head__action-label">{label}</span>
    <kbd className="kasir-head__key">{shortcut}</kbd>
  </button>
);

const OrderHeader = ({ kodePesan, onPrintNama, onPrintLastOrder, onRFIDAttach, onOpenShortcuts }) => {
  const [clockText, setClockText] = useState(formatNow);

  useEffect(() => {
    const timer = setInterval(() => setClockText(formatNow()), 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="kasir-head">
      <div className="kasir-head__brand">
        <div className="kasir-head__icon" aria-hidden="true">
          <i className="fas fa-cash-register" />
        </div>
        <div className="kasir-head__copy">
          <h1>Buat Pesanan</h1>
          <p>{clockText}</p>
        </div>
      </div>

      <div className="kasir-head__right">
        {kodePesan && (
          <div className="kasir-head__code" aria-label={`Nomor nota ${kodePesan}`}>
            <span>No. Nota</span>
            <strong>{kodePesan}</strong>
          </div>
        )}

        <div className="kasir-head__actions" role="group" aria-label="Aksi cepat">
          <ActionButton
            icon="fas fa-print"
            label="Cetak Nama"
            shortcut="F5"
            onClick={onPrintNama}
          />
          <ActionButton
            icon="fas fa-receipt"
            label="Struk Terakhir"
            shortcut="F3"
            onClick={onPrintLastOrder}
          />
          <ActionButton
            icon="fas fa-id-card"
            label="RFID"
            shortcut="F4"
            onClick={onRFIDAttach}
          />
          {onOpenShortcuts && (
            <ActionButton
              icon="fas fa-keyboard"
              label="Pintasan"
              shortcut="?"
              onClick={onOpenShortcuts}
            />
          )}
        </div>
      </div>

      <style>{`
        .kasir-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          flex-shrink: 0;
          padding: 10px 14px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 14px;
          box-shadow: 0 4px 14px -8px rgba(15, 23, 42, .12);
        }
        .kasir-head__brand {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .kasir-head__icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 10px;
          color: #ffffff;
          font-size: 1.05rem;
          background: #1d4ed8;
        }
        .kasir-head__copy h1 {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 800;
          letter-spacing: -0.01em;
          color: #0f172a;
          line-height: 1.2;
          white-space: nowrap;
        }
        .kasir-head__copy p {
          margin: 2px 0 0;
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
          line-height: 1.25;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-head__right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .kasir-head__code {
          display: flex;
          flex-direction: column;
          padding: 5px 10px;
          border-radius: 9px;
          background: #eff6ff;
          border: 1.5px solid #bfdbfe;
          line-height: 1.2;
        }
        .kasir-head__code span {
          font-size: 0.75rem;
          font-weight: 700;
          color: #1e40af;
        }
        .kasir-head__code strong {
          font-size: 0.8125rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: 0.01em;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-head__actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .kasir-head__action {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 11px;
          border: 1.5px solid #cbd5e1;
          border-radius: 9px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.8125rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-head__action:hover {
          background: #eff6ff;
          border-color: #2563eb;
          color: #1d4ed8;
        }
        .kasir-head__action i {
          font-size: 0.875rem;
          color: #1d4ed8;
        }
        .kasir-head__key {
          padding: 1px 5px;
          border-radius: 5px;
          background: #e2e8f0;
          border: 1px solid #cbd5e1;
          color: #334155;
          font-size: 0.75rem;
          font-weight: 700;
          font-family: inherit;
          line-height: 1.25;
        }

        /* ── Dark mode ─────────────────────────────────────── */
        body.dark-mode .kasir-head {
          background: #131b2c;
          border-color: #334155;
          box-shadow: 0 8px 24px -12px rgba(0, 0, 0, .7);
        }
        body.dark-mode .kasir-head__icon {
          background: #2563eb;
        }
        body.dark-mode .kasir-head__copy h1 { color: #f8fafc; }
        body.dark-mode .kasir-head__copy p { color: #cbd5e1; }
        body.dark-mode .kasir-head__code {
          background: rgba(37, 99, 235, .18);
          border-color: rgba(96, 165, 250, .4);
        }
        body.dark-mode .kasir-head__code span { color: #93c5fd; }
        body.dark-mode .kasir-head__code strong { color: #f8fafc; }
        body.dark-mode .kasir-head__action {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-head__action:hover {
          background: #26354d;
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .kasir-head__action i { color: #60a5fa; }
        body.dark-mode .kasir-head__key {
          background: #0f172a;
          border-color: #475569;
          color: #e2e8f0;
        }

        @media (max-width: 1439.98px) {
          .kasir-head__key { display: none; }
        }
        @media (max-width: 1199.98px) {
          .kasir-head__code { display: none; }
        }
        @media (max-width: 767.98px) {
          .kasir-head { padding: 12px 14px; gap: 12px; }
          .kasir-head__copy h1 { font-size: 1.2rem; }
          .kasir-head__icon { width: 42px; height: 42px; font-size: 1rem; }
          .kasir-head__code { display: none; }
          .kasir-head__action { height: 40px; padding: 0 11px; font-size: 0.8125rem; }
        }
        @media (max-width: 575.98px) {
          .kasir-head__action-label { display: none; }
          .kasir-head__action { width: 42px; justify-content: center; padding: 0; }
        }
      `}</style>
    </header>
  );
};

export default OrderHeader;
