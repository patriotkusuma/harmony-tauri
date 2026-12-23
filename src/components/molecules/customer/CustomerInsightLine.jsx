/* ================================================================
   Customer Insights — Molecule: CustomerInsightLine
   Satu baris ringkas, bahasa sehari-hari, ukuran nyaman dibaca.
   ================================================================ */
import React from 'react';
import { describeCustomerInsights, formatRupiah } from 'utils/customerInsights';

const CustomerInsightLine = ({ insights, showDebt = false, size = 'sm', className = '' }) => {
  if (!insights) return null;

  const text = describeCustomerInsights(insights);
  const debt = insights.outstanding_amount || 0;
  const fontSize = size === 'xs' ? '0.8125rem' : '0.875rem';

  return (
    <>
      <span
        className={`d-flex flex-wrap align-items-center ${className}`}
        style={{ gap: 8, rowGap: 4 }}
      >
        <span
          className="cust-insight-line__text"
          style={{ fontSize, color: '#334155', fontWeight: 600, lineHeight: 1.4 }}
        >
          {text}
        </span>

        {showDebt && debt > 0 && (
          <span
            className="cust-insight-line__debt"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              borderRadius: 20,
              background: '#fee2e2',
              border: '1px solid #f87171',
              color: '#991b1b',
              fontSize: '0.8125rem',
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            <i className="fas fa-exclamation-triangle" aria-hidden="true" style={{ fontSize: '0.75rem' }} />
            Belum lunas {formatRupiah(debt)}
          </span>
        )}
      </span>

      <style>{`
        body.dark-mode .cust-insight-line__text { color: #cbd5e1 !important; }
        body.dark-mode .cust-insight-line__debt {
          background: rgba(185, 28, 28, .28) !important;
          border-color: #ef4444 !important;
          color: #fee2e2 !important;
        }
      `}</style>
    </>
  );
};

export default CustomerInsightLine;
