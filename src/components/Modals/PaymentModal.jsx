/* ================================================================
   Kasir — PaymentModal (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   - Total tagihan besar & jelas di bagian atas
   - Pilihan Tunai / QRIS / Transfer besar (66px) dengan ikon + teks
   - Input uang diterima besar (32px tabular-nums) & tombol nominal cepat
   - Kembalian / uang kurang sangat mencolok dan mudah dibaca
   ================================================================ */
import React, { useMemo, useRef } from 'react';
import { Modal } from 'reactstrap';
import RupiahFormater from 'utils/RupiahFormater';

const PAY_METHODS = [
  { key: 'cash', label: 'Tunai', icon: 'fas fa-money-bill-wave' },
  { key: 'qris', label: 'QRIS', icon: 'fas fa-qrcode' },
  { key: 'tf', label: 'Transfer', icon: 'fas fa-university' },
];

const PaymentModal = ({
  isOpen,
  toggle,
  valueBayar,
  setValueBayar,
  tipeBayar,
  setTipeBayar,
  subTotal,
  onSubmitPayment,
  isSubmitting = false,
  nama,
}) => {
  const amountRef = useRef(null);
  const total = Number(subTotal) || 0;
  const received = Number(valueBayar) || 0;
  const changeAmount = received - total;
  const isEnough = changeAmount >= 0;

  const quickAmounts = useMemo(() => {
    if (total <= 0) return [];
    const roundUp = (step) => Math.ceil(total / step) * step;
    const values = [total, roundUp(5000), roundUp(10000), roundUp(50000), roundUp(100000)];
    return [...new Set(values.filter((value) => value > 0))]
      .sort((a, b) => a - b)
      .slice(0, 4);
  }, [total]);

  const displayValue = received > 0 ? received.toLocaleString('id-ID') : '';

  const handleAmountChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '');
    setValueBayar(digits ? parseInt(digits, 10) : 0);
  };

  const handleMethodChange = (method) => {
    setTipeBayar(method);
    if (method !== 'cash' && total > 0 && received < total) {
      setValueBayar(total);
    }
  };

  const handleKeyDown = (event) => {
    if (event.altKey && ['1', '2', '3'].includes(event.key)) {
      event.preventDefault();
      const method = PAY_METHODS[Number(event.key) - 1];
      if (method) handleMethodChange(method.key);
      return;
    }
    if (event.key === 'Enter' && isEnough && !isSubmitting) {
      if (event.target?.classList?.contains('kasir-pay__cancel')) return;
      event.preventDefault();
      onSubmitPayment?.();
    }
  };

  return (
    <Modal
      centered
      isOpen={isOpen}
      autoFocus={false}
      onOpened={() => {
        amountRef.current?.focus();
        amountRef.current?.select?.();
      }}
      toggle={toggle}
      contentClassName="kasir-pay-modal"
    >
      <div className="kasir-pay" onKeyDown={handleKeyDown}>
        <header className="kasir-pay__head">
          <span className="kasir-pay__head-icon" aria-hidden="true">
            <i className="fas fa-receipt" />
          </span>
          <div className="kasir-pay__head-copy">
            <span className="kasir-pay__head-title">Pembayaran Pesanan</span>
            <span className="kasir-pay__head-sub">
              {nama ? `Atas nama ${nama}` : 'Selesaikan pembayaran pesanan'}
            </span>
          </div>
          <button
            type="button"
            className="kasir-pay__close"
            onClick={toggle}
            aria-label="Tutup pembayaran"
          >
            <i className="fas fa-times" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </header>

        <div className="kasir-pay__body">
          <div className="kasir-pay__total">
            <span className="kasir-pay__total-label">Total Tagihan</span>
            <strong className="kasir-pay__total-amount">
              <RupiahFormater value={total} />
            </strong>
          </div>

          <div className="kasir-pay__label">Pilih Cara Bayar</div>
          <div className="kasir-pay__methods" role="group" aria-label="Pilih cara bayar">
            {PAY_METHODS.map((method) => (
              <button
                key={method.key}
                type="button"
                className={`kasir-pay__method ${tipeBayar === method.key ? 'is-active' : ''}`}
                onClick={() => handleMethodChange(method.key)}
                aria-pressed={tipeBayar === method.key}
              >
                <i className={method.icon} aria-hidden="true" />
                <span>{method.label}</span>
              </button>
            ))}
          </div>

          <label htmlFor="kasir-pay-received" className="kasir-pay__label kasir-pay__label--amount">
            <span>Uang Diterima</span>
            {tipeBayar !== 'cash' && <small>(otomatis dianggap uang pas)</small>}
          </label>

          <div className="kasir-pay__amount">
            <span className="kasir-pay__currency" aria-hidden="true">Rp</span>
            <input
              ref={amountRef}
              id="kasir-pay-received"
              type="text"
              inputMode="numeric"
              value={displayValue}
              onChange={handleAmountChange}
              placeholder="0"
              aria-label="Nominal uang diterima"
            />
          </div>

          {quickAmounts.length > 0 && (
            <div className="kasir-pay__quick" role="group" aria-label="Pilihan uang cepat">
              {quickAmounts.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className={`kasir-pay__quick-btn ${received === amount ? 'is-active' : ''}`}
                  onClick={() => setValueBayar(amount)}
                >
                  {amount === total ? 'Uang Pas' : <RupiahFormater value={amount} />}
                </button>
              ))}
            </div>
          )}

          <div className={`kasir-pay__change ${isEnough ? 'is-enough' : 'is-short'}`} role="status">
            <span className="kasir-pay__change-label">
              <i className={`fas ${isEnough ? 'fa-check-circle' : 'fa-exclamation-triangle'}`} aria-hidden="true" />
              <span>{isEnough ? 'Kembalian' : 'Uang Kurang'}</span>
            </span>
            <strong className="kasir-pay__change-amount">
              <RupiahFormater value={Math.abs(changeAmount)} />
            </strong>
          </div>
        </div>

        <footer className="kasir-pay__footer">
          <button type="button" className="kasir-pay__cancel" onClick={toggle}>
            Batal
          </button>
          <button
            type="button"
            className="kasir-pay__submit"
            disabled={!isEnough || isSubmitting}
            onClick={onSubmitPayment}
          >
            <i
              className={`fas ${isSubmitting ? 'fa-circle-notch fa-spin' : isEnough ? 'fa-check-circle' : 'fa-ban'}`}
              aria-hidden="true"
            />
            <span>
              {isSubmitting
                ? 'Menyimpan...'
                : isEnough
                  ? 'Bayar & Simpan Pesanan'
                  : 'Uang Belum Cukup'}
            </span>
          </button>
        </footer>
      </div>

      <style>{`
        .kasir-pay-modal {
          border: 0 !important;
          border-radius: 18px !important;
          overflow: hidden;
          max-height: calc(100vh - 24px);
          box-shadow: 0 28px 70px -18px rgba(15, 23, 42, .55) !important;
        }
        .kasir-pay {
          display: flex;
          flex-direction: column;
          max-height: calc(100vh - 24px);
          background: #ffffff;
        }
        .kasir-pay__head {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
          padding: 16px 20px;
          background: #1e293b;
          color: #ffffff;
        }
        .kasir-pay__head-icon {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 11px;
          background: rgba(255, 255, 255, 0.14);
          font-size: 1.1rem;
        }
        .kasir-pay__head-copy {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .kasir-pay__head-title {
          font-size: 1.1875rem;
          font-weight: 800;
          line-height: 1.25;
        }
        .kasir-pay__head-sub {
          font-size: 0.875rem;
          font-weight: 500;
          color: #e2e8f0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .kasir-pay__close {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 38px;
          padding: 0 12px;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.35);
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
        }
        .kasir-pay__close:hover { background: rgba(255, 255, 255, 0.24); }
        .kasir-pay__body { padding: 18px 20px 10px; overflow-y: auto; }
        .kasir-pay__total {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 12px;
          background: #eff6ff;
          border: 1.5px solid #bfdbfe;
        }
        .kasir-pay__total-label {
          font-size: 0.9375rem;
          font-weight: 800;
          color: #1e3a8a;
        }
        .kasir-pay__total-amount {
          font-size: 1.75rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.1;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-pay__label {
          display: block;
          margin: 16px 0 8px;
          font-size: 0.875rem;
          font-weight: 800;
          color: #1e293b;
        }
        .kasir-pay__label--amount {
          display: flex;
          align-items: baseline;
          gap: 8px;
          flex-wrap: wrap;
        }
        .kasir-pay__label--amount small {
          font-size: 0.8125rem;
          font-weight: 600;
          color: #475569;
        }
        .kasir-pay__methods {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }
        .kasir-pay__method {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 68px;
          border: 2px solid #cbd5e1;
          border-radius: 12px;
          background: #f8fafc;
          color: #334155;
          font-size: 0.9375rem;
          font-weight: 800;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-pay__method i { font-size: 1.15rem; }
        .kasir-pay__method:hover {
          border-color: #1d4ed8;
          color: #1d4ed8;
          background: #eff6ff;
        }
        .kasir-pay__method.is-active {
          border-color: #1d4ed8;
          background: #dbeafe;
          color: #1e3a8a;
        }
        .kasir-pay__amount {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 16px;
          border: 2px solid #64748b;
          border-radius: 12px;
          background: #ffffff;
        }
        .kasir-pay__amount:focus-within {
          border-color: #1d4ed8;
          box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2);
        }
        .kasir-pay__currency {
          font-size: 1.25rem;
          font-weight: 800;
          color: #334155;
        }
        .kasir-pay__amount input {
          flex: 1;
          min-width: 0;
          border: 0;
          background: transparent;
          color: #0f172a;
          font-size: 2.1rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          outline: none;
          line-height: 1.15;
        }
        .kasir-pay__amount input::placeholder { color: #94a3b8; }
        .kasir-pay__quick {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }
        .kasir-pay__quick-btn {
          min-height: 40px;
          padding: 0 14px;
          border: 1.5px solid #94a3b8;
          border-radius: 10px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
        }
        .kasir-pay__quick-btn:hover {
          border-color: #1d4ed8;
          background: #eff6ff;
          color: #1d4ed8;
        }
        .kasir-pay__quick-btn.is-active {
          border-color: #1d4ed8;
          background: #1d4ed8;
          color: #ffffff;
        }
        .kasir-pay__change {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 14px;
          padding: 12px 16px;
          border-radius: 12px;
          border: 2px solid transparent;
        }
        .kasir-pay__change.is-enough {
          background: #ecfdf5;
          border-color: #059669;
          color: #065f46;
        }
        .kasir-pay__change.is-short {
          background: #fef2f2;
          border-color: #dc2626;
          color: #991b1b;
        }
        .kasir-pay__change-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 1rem;
          font-weight: 800;
        }
        .kasir-pay__change-amount {
          font-size: 1.375rem;
          font-weight: 800;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-pay__footer {
          display: flex;
          gap: 10px;
          flex-shrink: 0;
          padding: 12px 20px 20px;
        }
        .kasir-pay__cancel {
          height: 52px;
          padding: 0 20px;
          border: 1.5px solid #94a3b8;
          border-radius: 11px;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.9375rem;
          font-weight: 800;
          cursor: pointer;
        }
        .kasir-pay__cancel:hover { background: #f1f5f9; }
        .kasir-pay__submit {
          flex: 1;
          height: 52px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 11px;
          background: #047857;
          color: #ffffff;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
        }
        .kasir-pay__submit:not(:disabled):hover { background: #065f46; }
        .kasir-pay__submit:disabled {
          background: #e2e8f0;
          border: 1.5px solid #cbd5e1;
          color: #475569;
          cursor: not-allowed;
        }

        /* ── Dark mode ─────────────────────────────────────── */
        body.dark-mode .kasir-pay { background: #131b2c; }
        body.dark-mode .kasir-pay__head { background: #0f172a; }
        body.dark-mode .kasir-pay__total {
          background: rgba(37, 99, 235, 0.2);
          border-color: rgba(96, 165, 250, 0.45);
        }
        body.dark-mode .kasir-pay__total-label { color: #bfdbfe; }
        body.dark-mode .kasir-pay__total-amount { color: #f8fafc; }
        body.dark-mode .kasir-pay__label { color: #f1f5f9; }
        body.dark-mode .kasir-pay__label--amount small { color: #cbd5e1; }
        body.dark-mode .kasir-pay__method {
          background: #1e293b;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-pay__method.is-active {
          background: rgba(37, 99, 235, 0.3);
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .kasir-pay__amount {
          background: #0f172a;
          border-color: #64748b;
        }
        body.dark-mode .kasir-pay__currency { color: #cbd5e1; }
        body.dark-mode .kasir-pay__amount input { color: #f8fafc; }
        body.dark-mode .kasir-pay__quick-btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-pay__quick-btn.is-active {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-pay__change.is-enough {
          background: rgba(4, 120, 87, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .kasir-pay__change.is-short {
          background: rgba(185, 28, 28, 0.28);
          border-color: #ef4444;
          color: #fee2e2;
        }
        body.dark-mode .kasir-pay__cancel {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-pay__submit:disabled {
          background: #1e293b;
          border-color: #475569;
          color: #cbd5e1;
        }

        @media (max-width: 575.98px) {
          .kasir-pay__head { padding: 14px 16px; }
          .kasir-pay__body { padding: 14px 16px 8px; }
          .kasir-pay__footer { padding: 10px 16px 16px; }
          .kasir-pay__amount input { font-size: 1.7rem; }
          .kasir-pay__total-amount { font-size: 1.4rem; }
        }
      `}</style>
    </Modal>
  );
};

export default PaymentModal;
