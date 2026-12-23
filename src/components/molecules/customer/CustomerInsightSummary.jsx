/* ================================================================
   Customer Insights — Molecule: CustomerInsightSummary
   Panel ringkas riwayat pelanggan, jelas & mudah dibaca.
   ================================================================ */
import React from 'react';
import {
  PREFERENCE_META,
  getConfidenceMeta,
  formatRupiah,
  formatCompactRupiah,
  formatDaysAgo,
} from 'utils/customerInsights';

const Stat = ({ value, label }) => (
  <div style={{ textAlign: 'center', padding: '0 8px', minWidth: 0 }}>
    <div
      className="cust-insight__stat-value"
      style={{
        fontSize: '1.125rem',
        fontWeight: 800,
        color: '#0f172a',
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {value}
    </div>
    <div
      className="cust-insight__stat-label"
      style={{
        fontSize: '0.75rem',
        fontWeight: 700,
        color: '#475569',
        marginTop: 3,
      }}
    >
      {label}
    </div>
  </div>
);

const ConfidenceDots = ({ level, color, label }) => (
  <span
    title={label}
    aria-label={label}
    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
  >
    {[1, 2, 3].map((dot) => (
      <span
        key={dot}
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: dot <= level ? color : '#cbd5e1',
        }}
      />
    ))}
  </span>
);

const CustomerInsightSummary = ({ insights, variant = 'checkout', className = '' }) => {
  if (!insights) return null;

  const isNew = !insights.orders_total;
  const pref = PREFERENCE_META[insights.preferred_class] || PREFERENCE_META.LAINNYA;
  const conf = getConfidenceMeta(insights);
  const hasDebt = (insights.outstanding_amount || 0) > 0;
  const isCompact = variant === 'compact';

  const hasClearPreference =
    ['REGULER', 'EXPRESS', 'KILAT'].includes(insights.preferred_class) &&
    (insights.preferred_sample_size || 0) >= 3;

  let prefTitle = 'Baru beberapa kali';
  let prefSub = `${insights.orders_total || 0} cucian · belum ada pola yang jelas`;

  if (hasClearPreference) {
    prefTitle = `Biasanya ${pref.label}`;
    prefSub = `${insights.preferred_sample_size} dari 10 cucian terakhir`;
  } else if (insights.preferred_class === 'CAMPURAN') {
    prefTitle = 'Layanan campur';
    prefSub = 'Tidak ada layanan yang benar-benar dominan';
  } else if (insights.preferred_class === 'LAINNYA') {
    prefTitle = 'Layanan khusus';
    prefSub = `${insights.orders_total || 0} cucian · satuan atau layanan khusus`;
  }

  return (
    <div
      className={`cust-insight text-start ${className}`}
      style={{
        border: '1.5px solid #cbd5e1',
        borderRadius: 12,
        background: '#ffffff',
        padding: '14px',
      }}
    >
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center" style={{ gap: 8 }}>
        <span
          className="cust-insight__label"
          style={{
            fontSize: '0.8125rem',
            fontWeight: 800,
            color: '#1e293b',
            whiteSpace: 'nowrap',
          }}
        >
          <i className="fas fa-history me-2" aria-hidden="true" />
          Riwayat Pelanggan
        </span>
        <span className="d-flex align-items-center" style={{ gap: 8 }}>
          {insights.is_dummy && (
            <span
              title="Data masih dummy / contoh"
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                color: '#9a3412',
                background: '#ffedd5',
                border: '1px solid #fb923c',
                borderRadius: 20,
                padding: '1px 8px',
              }}
            >
              Contoh
            </span>
          )}
          {!isNew && (
            <span
              className="d-inline-flex align-items-center"
              style={{ gap: 6, fontSize: '0.75rem', fontWeight: 700, color: conf.color }}
            >
              <ConfidenceDots level={conf.level} color={conf.color} label={conf.label} />
              <span className="cust-insight__conf-label" style={{ color: '#475569' }}>{conf.label}</span>
            </span>
          )}
        </span>
      </div>

      {/* Isi */}
      {isNew ? (
        <div className="d-flex align-items-center" style={{ gap: 12, marginTop: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: PREFERENCE_META.SAMPEL_KECIL.bg,
              color: PREFERENCE_META.SAMPEL_KECIL.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              fontSize: '1.1rem',
            }}
          >
            <i className="fas fa-seedling" aria-hidden="true" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="cust-insight__title" style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              Pelanggan baru
            </div>
            <div className="cust-insight__sub" style={{ fontSize: '0.875rem', color: '#475569' }}>
              Belum ada riwayat cuci sebelumnya.
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="d-flex align-items-center" style={{ gap: 12, marginTop: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: pref.bg,
                color: pref.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: '1.1rem',
              }}
            >
              <i className={pref.icon} aria-hidden="true" />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                className="cust-insight__title"
                style={{
                  fontSize: '1rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  lineHeight: 1.25,
                }}
              >
                {prefTitle}
              </div>
              <div className="cust-insight__sub" style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.35 }}>
                {prefSub}
              </div>
            </div>
          </div>

          {!isCompact && (
            <div
              className="cust-insight__stats d-flex align-items-stretch"
              style={{
                marginTop: 12,
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '10px 0',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <Stat value={insights.orders_total || 0} label="Total cuci" />
              </div>
              <div className="cust-insight__divider" style={{ width: 1, background: '#cbd5e1', margin: '2px 0' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Stat value={insights.orders_90d || 0} label="3 bulan" />
              </div>
              <div className="cust-insight__divider" style={{ width: 1, background: '#cbd5e1', margin: '2px 0' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Stat value={formatCompactRupiah(insights.avg_order_value)} label="Rata-rata" />
              </div>
            </div>
          )}

          {hasDebt ? (
            <div
              className="cust-insight__debt-box d-flex align-items-start"
              style={{
                marginTop: 12,
                padding: '10px 12px',
                borderRadius: 10,
                background: '#fee2e2',
                border: '1.5px solid #f87171',
                gap: 10,
              }}
            >
              <i
                className="fas fa-exclamation-triangle"
                aria-hidden="true"
                style={{ color: '#b91c1c', fontSize: '1rem', marginTop: 2 }}
              />
              <div style={{ minWidth: 0 }}>
                <div className="cust-insight__debt-title" style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#7f1d1d', lineHeight: 1.25 }}>
                  Belum lunas {formatRupiah(insights.outstanding_amount)}
                </div>
                <div className="cust-insight__debt-sub" style={{ fontSize: '0.8125rem', color: '#991b1b', marginTop: 2, fontWeight: 600 }}>
                  {insights.unpaid_orders || 0} tagihan belum dibayar
                  {insights.oldest_unpaid_days > 0
                    ? ` · tertua ${insights.oldest_unpaid_days} hari`
                    : ''}
                </div>
              </div>
            </div>
          ) : (
            <div
              className="cust-insight__paid d-flex align-items-center"
              style={{ marginTop: 10, gap: 7, fontSize: '0.875rem', fontWeight: 700, color: '#065f46' }}
            >
              <i className="fas fa-check-circle" aria-hidden="true" />
              Semua tagihan lunas
            </div>
          )}

          <div
            className="cust-insight__foot d-flex justify-content-between align-items-center flex-wrap"
            style={{ marginTop: 10, gap: 6, fontSize: '0.8125rem', color: '#475569', fontWeight: 600 }}
          >
            <span>
              <i className="fas fa-clock me-1" aria-hidden="true" />
              Terakhir cuci {formatDaysAgo(insights.days_since_last_order)}
            </span>
            {insights.orders_30d > 0 && (
              <span className="cust-insight__foot-count" style={{ color: '#065f46', fontWeight: 700 }}>
                <i className="fas fa-bolt me-1" aria-hidden="true" />
                {insights.orders_30d} kali bulan ini
              </span>
            )}
          </div>
        </>
      )}

      <style>{`
        body.dark-mode .cust-insight {
          background: #1e293b !important;
          border-color: #475569 !important;
        }
        body.dark-mode .cust-insight__label,
        body.dark-mode .cust-insight__title,
        body.dark-mode .cust-insight__stat-value {
          color: #f8fafc !important;
        }
        body.dark-mode .cust-insight__conf-label,
        body.dark-mode .cust-insight__stat-label,
        body.dark-mode .cust-insight__sub,
        body.dark-mode .cust-insight__foot {
          color: #cbd5e1 !important;
        }
        body.dark-mode .cust-insight__stats {
          background: #0f172a !important;
          border-color: #475569 !important;
        }
        body.dark-mode .cust-insight__divider { background: #475569 !important; }
        body.dark-mode .cust-insight__debt-box {
          background: rgba(185, 28, 28, .28) !important;
          border-color: #ef4444 !important;
        }
        body.dark-mode .cust-insight__debt-box i { color: #fca5a5 !important; }
        body.dark-mode .cust-insight__debt-title { color: #fee2e2 !important; }
        body.dark-mode .cust-insight__debt-sub { color: #fecaca !important; }
        body.dark-mode .cust-insight__paid,
        body.dark-mode .cust-insight__foot-count { color: #4ade80 !important; }
      `}</style>
    </div>
  );
};

export default CustomerInsightSummary;
