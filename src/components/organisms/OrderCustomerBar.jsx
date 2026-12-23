/* ================================================================
   Kasir — OrderCustomerBar (Ramping, Jelas, Ramah Mata)
   ----------------------------------------------------------------
   - Tombol Ganti & Riwayat sejajar di kanan atas agar menghemat ruang
     vertikal untuk daftar cucian (±50px lebih lega)
   - Nama pelanggan tetap besar & terbaca utuh tanpa dipotong sempit
   - Banner tunggakan tetap menonjol jelas jika ada hutang
   ================================================================ */
import React, { useEffect, useState } from 'react';
import InitialsAvatar from 'components/atoms/customer/InitialsAvatar';
import CustomerInsightLine from 'components/molecules/customer/CustomerInsightLine';
import CustomerInsightSummary from 'components/molecules/customer/CustomerInsightSummary';
import { formatRupiah, getCustomerStatusColor } from 'utils/customerInsights';

const NEW_CUSTOMER_INSIGHT = {
  orders_total: 0,
  orders_30d: 0,
  orders_90d: 0,
  avg_order_value: 0,
  days_since_last_order: null,
  preferred_class: 'SAMPEL_KECIL',
  preferred_sample_size: 0,
  confidence_label: 'rendah',
  outstanding_amount: 0,
  unpaid_orders: 0,
  oldest_unpaid_days: 0,
  is_dummy: false,
};

const OrderCustomerBar = ({ nama, telpon, customerInsights, isExistingCustomer = false, onChoose }) => {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [nama]);

  const insights = customerInsights || (nama && !isExistingCustomer ? NEW_CUSTOMER_INSIGHT : null);
  const debt = Number(insights?.outstanding_amount || 0);
  const statusColor = getCustomerStatusColor(insights);

  return (
    <>
      {!nama ? (
        <button
          type="button"
          className="kasir-cust kasir-cust--empty"
          onClick={onChoose}
          aria-label="Langkah 1: Pilih pelanggan, tekan F2"
        >
          <span className="kasir-cust__step" aria-hidden="true">1</span>

          <span className="kasir-cust__empty-copy">
            <span className="kasir-cust__empty-title">Pilih Pelanggan</span>
            <span className="kasir-cust__empty-sub">Klik untuk cari atau tambah baru</span>
          </span>

          <kbd className="kasir-cust__key">F2</kbd>
        </button>
      ) : (
        <section
          className={`kasir-cust kasir-cust--selected ${debt > 0 ? 'has-debt' : ''}`}
          aria-label="Data pelanggan terpilih"
        >
          <div className="kasir-cust__top">
            <div className="kasir-cust__avatar-wrap">
              <InitialsAvatar name={nama} size={42} />
              <span className="kasir-cust__status-badge" style={{ background: statusColor }} aria-hidden="true" />
            </div>

            <div className="kasir-cust__info">
              <div className="kasir-cust__name" title={nama}>{nama}</div>
              <div className="kasir-cust__meta">
                {telpon && (
                  <span className="kasir-cust__phone">
                    <i className="fab fa-whatsapp" aria-hidden="true" />
                    <span>{telpon}</span>
                  </span>
                )}
              </div>
              <CustomerInsightLine insights={insights} size="xs" />
            </div>

            <div className="kasir-cust__tools">
              <button
                type="button"
                className="kasir-cust__tool"
                onClick={onChoose}
                title="Ganti pelanggan (F2)"
              >
                <i className="fas fa-user-edit" aria-hidden="true" />
                <span>Ganti</span>
              </button>

              {insights && (
                <button
                  type="button"
                  className={`kasir-cust__tool kasir-cust__tool--ghost ${expanded ? 'is-open' : ''}`}
                  onClick={() => setExpanded((prev) => !prev)}
                  aria-expanded={expanded}
                  title="Lihat riwayat pelanggan"
                >
                  <i className="fas fa-history" aria-hidden="true" />
                  <span>{expanded ? 'Tutup' : 'Riwayat'}</span>
                </button>
              )}
            </div>
          </div>

          {debt > 0 && (
            <div className="kasir-cust__debt-banner" role="alert">
              <i className="fas fa-exclamation-triangle" aria-hidden="true" />
              <span>
                Tunggakan <strong>{formatRupiah(debt)}</strong>
                {insights.unpaid_orders > 0 ? ` (${insights.unpaid_orders} nota belum lunas)` : ''}
              </span>
            </div>
          )}

          {expanded && insights && (
            <div className="kasir-cust__history">
              <CustomerInsightSummary insights={insights} />
            </div>
          )}
        </section>
      )}

      <style>{`
        .kasir-cust {
          position: relative;
          z-index: 20;
          flex-shrink: 0;
          padding: 9px 13px;
          background: #ffffff;
          border-bottom: 1.5px solid #cbd5e1;
        }
        .kasir-cust--empty {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          min-height: 68px;
          padding: 12px 14px;
          border: 0;
          border-bottom: 2px solid #93c5fd;
          background: #eff6ff;
          text-align: left;
          cursor: pointer;
          transition: background .15s ease;
        }
        .kasir-cust--empty:hover { background: #dbeafe; }
        .kasir-cust__step {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 0.95rem;
          font-weight: 800;
        }
        .kasir-cust__empty-copy {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 1px;
        }
        .kasir-cust__empty-title {
          font-size: 1rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .kasir-cust__empty-sub {
          font-size: 0.8125rem;
          font-weight: 600;
          color: #1e40af;
          line-height: 1.3;
        }
        .kasir-cust__key {
          margin-left: auto;
          flex-shrink: 0;
          padding: 3px 9px;
          border-radius: 6px;
          border: 1.5px solid #93c5fd;
          background: #ffffff;
          color: #1e3a8a;
          font-size: 0.75rem;
          font-weight: 800;
          font-family: inherit;
        }

        /* State terpilih */
        .kasir-cust--selected {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .kasir-cust--selected.has-debt {
          background: #fffafa;
          box-shadow: inset 4px 0 0 #dc2626;
        }
        .kasir-cust__top {
          display: flex;
          align-items: flex-start;
          gap: 11px;
        }
        .kasir-cust__avatar-wrap {
          position: relative;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .kasir-cust__status-badge {
          position: absolute;
          bottom: -1px;
          right: -1px;
          width: 11px;
          height: 11px;
          border-radius: 50%;
          border: 2px solid #ffffff;
        }
        .kasir-cust__info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .kasir-cust__name {
          font-size: 1.0625rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
          word-break: break-word;
        }
        .kasir-cust__meta {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .kasir-cust__phone {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.8125rem;
          font-weight: 700;
          color: #334155;
          font-variant-numeric: tabular-nums;
        }
        .kasir-cust__phone i { color: #15803d; font-size: 0.875rem; }

        /* Tombol aksi sejajar kanan agar hemat ruang vertikal */
        .kasir-cust__tools {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 5px;
          flex-shrink: 0;
        }
        .kasir-cust__tool {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-height: 32px;
          padding: 0 10px;
          border: 1.5px solid #94a3b8;
          border-radius: 8px;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.75rem;
          font-weight: 800;
          white-space: nowrap;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-cust__tool:hover {
          border-color: #1d4ed8;
          color: #1d4ed8;
          background: #eff6ff;
        }
        .kasir-cust__tool--ghost {
          background: #f8fafc;
          color: #334155;
        }
        .kasir-cust__tool--ghost.is-open {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }

        /* Banner tunggakan jelas & ringkas */
        .kasir-cust__debt-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 9px;
          background: #fee2e2;
          border: 1.5px solid #f87171;
          color: #7f1d1d;
          font-size: 0.8125rem;
          font-weight: 700;
          line-height: 1.3;
        }
        .kasir-cust__debt-banner i { color: #b91c1c; flex-shrink: 0; }
        .kasir-cust__debt-banner strong { font-weight: 800; font-variant-numeric: tabular-nums; }

        /* Panel riwayat pelanggan */
        .kasir-cust__history {
          position: absolute;
          top: calc(100% - 2px);
          left: 10px;
          right: 10px;
          z-index: 40;
          padding: 10px;
          border: 1.5px solid #94a3b8;
          border-radius: 14px;
          background: #ffffff;
          box-shadow: 0 20px 44px -16px rgba(15, 23, 42, 0.35);
          max-height: min(55vh, 400px);
          overflow-y: auto;
        }

        /* ── Dark Mode ───────────────────────────────────────── */
        body.dark-mode .kasir-cust {
          background: #131b2c;
          border-bottom-color: #334155;
        }
        body.dark-mode .kasir-cust--empty {
          background: #172554;
          border-bottom-color: #3b82f6;
        }
        body.dark-mode .kasir-cust--empty:hover { background: #1e3a8a; }
        body.dark-mode .kasir-cust__step { background: #2563eb; }
        body.dark-mode .kasir-cust__empty-title { color: #f8fafc; }
        body.dark-mode .kasir-cust__empty-sub { color: #bfdbfe; }
        body.dark-mode .kasir-cust__key {
          background: #0f172a;
          border-color: #60a5fa;
          color: #e0f2fe;
        }
        body.dark-mode .kasir-cust--selected.has-debt {
          background: rgba(127, 29, 29, 0.2);
          box-shadow: inset 4px 0 0 #ef4444;
        }
        body.dark-mode .kasir-cust__status-badge { border-color: #131b2c; }
        body.dark-mode .kasir-cust__name { color: #f8fafc; }
        body.dark-mode .kasir-cust__phone { color: #e2e8f0; }
        body.dark-mode .kasir-cust__phone i { color: #4ade80; }
        body.dark-mode .kasir-cust__tool {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-cust__tool:hover {
          background: #26354d;
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .kasir-cust__tool--ghost.is-open {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-cust__debt-banner {
          background: rgba(185, 28, 28, 0.28);
          border-color: #ef4444;
          color: #fee2e2;
        }
        body.dark-mode .kasir-cust__debt-banner i { color: #fca5a5; }
        body.dark-mode .kasir-cust__history {
          background: #1e293b;
          border-color: #475569;
          box-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.75);
        }
      `}</style>
    </>
  );
};

export default OrderCustomerBar;
