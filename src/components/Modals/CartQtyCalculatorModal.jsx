import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from 'reactstrap';
import RupiahFormater from 'utils/RupiahFormater';
import { calculateLaundryItemSubtotal, isWeightTipe } from 'utils/laundryCalc';

// Evaluator aritmatika aman (+, -, *, /) tanpa eval()
function evaluateExpression(raw) {
  const cleaned = String(raw || '')
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!cleaned) return { valid: false, empty: true, value: 0 };
  if (!/^[\d.+\-*/]+$/.test(cleaned)) return { valid: false, empty: false, value: 0 };

  // Hapus operator di ujung kanan supaya live preview tetap jalan saat user baru mengetik "1200+"
  const expr = cleaned.replace(/[+\-*/]+$/, '');
  if (!expr) return { valid: false, empty: true, value: 0 };

  // Tokenize
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/[\d.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount += 1;
        if (dotCount > 1) return { valid: false, empty: false, value: 0 };
        numStr += expr[i];
        i += 1;
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) return { valid: false, empty: false, value: 0 };
      tokens.push({ type: 'num', value: num });
    } else if ('+-*/'.includes(ch)) {
      // Unary plus/minus di awal atau setelah operator
      const prev = tokens[tokens.length - 1];
      if (!prev || prev.type === 'op') {
        if (ch === '-') tokens.push({ type: 'num', value: 0 });
        else if (ch === '+') { i += 1; continue; }
        else return { valid: false, empty: false, value: 0 };
      }
      tokens.push({ type: 'op', value: ch });
      i += 1;
    } else {
      return { valid: false, empty: false, value: 0 };
    }
  }

  if (tokens.length === 0) return { valid: false, empty: true, value: 0 };

  // Shunting-yard → RPN
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const output = [];
  const ops = [];
  for (const t of tokens) {
    if (t.type === 'num') {
      output.push(t.value);
    } else {
      while (ops.length && prec[ops[ops.length - 1]] >= prec[t.value]) {
        output.push(ops.pop());
      }
      ops.push(t.value);
    }
  }
  while (ops.length) output.push(ops.pop());

  // Evaluate RPN
  const stack = [];
  for (const token of output) {
    if (typeof token === 'number') {
      stack.push(token);
    } else {
      if (stack.length < 2) return { valid: false, empty: false, value: 0 };
      const b = stack.pop();
      const a = stack.pop();
      if (token === '+') stack.push(a + b);
      else if (token === '-') stack.push(a - b);
      else if (token === '*') stack.push(a * b);
      else if (token === '/') {
        if (b === 0) return { valid: false, empty: false, value: 0, divZero: true };
        stack.push(a / b);
      }
    }
  }

  const result = stack[0];
  if (typeof result !== 'number' || !Number.isFinite(result)) {
    return { valid: false, empty: false, value: 0 };
  }
  // Bulatkan kecil untuk menghindari artefak floating point (mis. 0.1 + 0.2)
  const rounded = Math.round(result * 100) / 100;
  return { valid: true, empty: false, value: rounded };
}

const formatNumId = (num) =>
  Number(num || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });

const CartQtyCalculatorModal = ({
  isOpen,
  toggle,
  item,
  itemTipe,
  itemSatuan,
  categories,
  onApply,
}) => {
  const [expr, setExpr] = useState('');
  const displayInputRef = useRef(null);

  const isWeight = isWeightTipe(itemTipe);
  const priceUnit = isWeight
    ? String(itemTipe || '').toLowerCase().includes('meter') ? 'm' : 'kg'
    : itemSatuan || 'pcs';
  const qtyUnit = isWeight ? 'gr' : itemSatuan || 'pcs';
  const currentQty = Number(item?.qty || 0);

  const presets = isWeight
    ? [
        { label: '+500', value: '500' },
        { label: '+1000', value: '1000' },
        { label: '+2000', value: '2000' },
        { label: '+5000', value: '5000' },
      ]
    : [
        { label: '+1', value: '1' },
        { label: '+2', value: '2' },
        { label: '+5', value: '5' },
        { label: '+10', value: '10' },
      ];

  useEffect(() => {
    if (isOpen) {
      setExpr('');
    }
  }, [isOpen, item?.id_jenis_cuci]);

  const evalRes = useMemo(() => evaluateExpression(expr), [expr]);
  const calcVal = evalRes.valid ? Math.max(0, evalRes.value) : 0;
  const canApply = evalRes.valid && calcVal > 0;
  const addedQty = Math.round((currentQty + calcVal) * 100) / 100;

  const replaceSubtotal = useMemo(() => {
    if (!item || !canApply) return 0;
    return calculateLaundryItemSubtotal(
      { ...item, tipe: itemTipe, satuan: itemSatuan, qty: calcVal, sub_total: 0 },
      categories
    );
  }, [item, itemTipe, itemSatuan, calcVal, canApply, categories]);

  const appendToken = (tok) => {
    setExpr((prev) => {
      if (['+', '-', '*', '/'].includes(tok)) {
        if (!prev) return tok === '-' ? '-' : '';
        if (/[+\-*/]$/.test(prev)) return prev.slice(0, -1) + tok;
        return `${prev}${tok}`;
      }
      return `${prev}${tok}`;
    });
  };

  const appendPreset = (numStr) => {
    setExpr((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return numStr;
      if (/[+\-*/]$/.test(trimmed)) return `${trimmed}${numStr}`;
      return `${trimmed}+${numStr}`;
    });
  };

  const handleEquals = () => {
    if (evalRes.valid) {
      setExpr(String(evalRes.value));
    }
  };

  const handleApplyReplace = () => {
    if (!canApply || !item) return;
    onApply?.(calcVal, item.id_jenis_cuci);
    toggle?.();
  };

  const handleApplyAdd = () => {
    if (!canApply || !item) return;
    onApply?.(addedQty, item.id_jenis_cuci);
    toggle?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      toggle?.();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) handleApplyAdd();
      else handleApplyReplace();
      return;
    }
    if (e.key === '=') {
      e.preventDefault();
      handleEquals();
      return;
    }
    if (e.key === 'Delete') {
      e.preventDefault();
      setExpr('');
      return;
    }
    // Biarkan ketik langsung di input ekspresi; filter karakter tidak valid
    if (e.target !== displayInputRef.current) {
      if (/^[\d.,+\-*/]$/.test(e.key)) {
        e.preventDefault();
        appendToken(e.key === ',' ? '.' : e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setExpr((prev) => prev.slice(0, -1));
      }
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/');
    if (/^[\d.+\-*/\s]*$/.test(val)) {
      setExpr(val);
    }
  };

  if (!item) return null;

  const displayExpr = expr.replace(/\*/g, '×').replace(/\//g, '÷');

  return (
    <Modal
      centered
      isOpen={isOpen}
      autoFocus={false}
      onOpened={() => displayInputRef.current?.focus()}
      toggle={toggle}
      contentClassName="kcalc-modal"
    >
      <div className="kcalc" onKeyDown={handleKeyDown}>
        <header className="kcalc__head">
          <div className="kcalc__head-left">
            <span className="kcalc__icon" aria-hidden="true">
              <i className="fas fa-calculator" />
            </span>
            <div className="kcalc__head-copy">
              <h4>Kalkulator Jumlah</h4>
              <p>
                {item.name} ·{' '}
                <span>
                  <RupiahFormater value={item.price} />/{priceUnit}
                </span>
              </p>
            </div>
          </div>
          <button type="button" className="kcalc__close" onClick={toggle} aria-label="Tutup kalkulator">
            <i className="fas fa-times" aria-hidden="true" />
          </button>
        </header>

        <div className="kcalc__body">
          <div className="kcalc__screen">
            <div className="kcalc__screen-top">
              <span>
                Qty sekarang: <strong>{formatNumId(currentQty)} {qtyUnit}</strong>
                {isWeight && currentQty > 0 && ` (${formatNumId(currentQty / 1000)} ${priceUnit})`}
              </span>
              {expr && (
                <button
                  type="button"
                  className="kcalc__use-cur"
                  onClick={() => setExpr('')}
                >
                  Reset
                </button>
              )}
              {!expr && currentQty > 0 && (
                <button
                  type="button"
                  className="kcalc__use-cur"
                  onClick={() => setExpr(`${currentQty}+`)}
                  title="Mulai dari qty sekarang"
                >
                  Pakai {formatNumId(currentQty)}+
                </button>
              )}
            </div>

            <input
              ref={displayInputRef}
              type="text"
              className="kcalc__expr"
              value={displayExpr}
              onChange={handleInputChange}
              placeholder={isWeight ? 'Contoh: 1200+850+600' : 'Contoh: 3+2+4'}
              aria-label="Ekspresi kalkulator jumlah"
              autoComplete="off"
            />

            <div className="kcalc__result-row">
              <div className="kcalc__result">
                {evalRes.divZero ? (
                  <span className="kcalc__err">Tidak bisa bagi 0</span>
                ) : (
                  <>
                    <strong>= {formatNumId(calcVal)} {qtyUnit}</strong>
                    {isWeight && calcVal > 0 && (
                      <span className="kcalc__eq">({formatNumId(calcVal / 1000)} {priceUnit})</span>
                    )}
                  </>
                )}
              </div>
              {canApply && (
                <div className="kcalc__sub">
                  <RupiahFormater value={replaceSubtotal} />
                </div>
              )}
            </div>
          </div>

          {/* Preset cepat */}
          <div className="kcalc__presets" role="group" aria-label="Tambah angka cepat">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                className="kcalc__preset"
                onClick={() => appendPreset(p.value)}
              >
                {p.label} {isWeight ? 'gr' : ''}
              </button>
            ))}
          </div>

          {/* Keypad */}
          <div className="kcalc__grid">
            <button type="button" className="kcalc__key is-clear" onClick={() => setExpr('')}>AC</button>
            <button type="button" className="kcalc__key is-op" onClick={() => setExpr((p) => p.slice(0, -1))} aria-label="Hapus satu karakter">
              <i className="fas fa-backspace" aria-hidden="true" />
            </button>
            <button type="button" className="kcalc__key is-op" onClick={() => appendToken('/')}>÷</button>
            <button type="button" className="kcalc__key is-op" onClick={() => appendToken('*')}>×</button>

            <button type="button" className="kcalc__key" onClick={() => appendToken('7')}>7</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('8')}>8</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('9')}>9</button>
            <button type="button" className="kcalc__key is-op" onClick={() => appendToken('-')}>−</button>

            <button type="button" className="kcalc__key" onClick={() => appendToken('4')}>4</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('5')}>5</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('6')}>6</button>
            <button type="button" className="kcalc__key is-op" onClick={() => appendToken('+')}>+</button>

            <button type="button" className="kcalc__key" onClick={() => appendToken('1')}>1</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('2')}>2</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('3')}>3</button>
            <button type="button" className="kcalc__key is-eq" onClick={handleEquals}>=</button>

            <button type="button" className="kcalc__key is-wide" onClick={() => appendToken('0')}>0</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('00')}>00</button>
            <button type="button" className="kcalc__key" onClick={() => appendToken('.')}>.</button>
          </div>
        </div>

        <footer className="kcalc__foot">
          <button
            type="button"
            className="kcalc__btn kcalc__btn--add"
            disabled={!canApply}
            onClick={handleApplyAdd}
            title="Tambahkan hasil ke qty sekarang (Shift+Enter)"
          >
            <i className="fas fa-plus" aria-hidden="true" />
            <span>Tambah → {formatNumId(addedQty)} {qtyUnit}</span>
          </button>

          <button
            type="button"
            className="kcalc__btn kcalc__btn--apply"
            disabled={!canApply}
            onClick={handleApplyReplace}
            title="Ganti qty sekarang dengan hasil ini (Enter)"
          >
            <i className="fas fa-check" aria-hidden="true" />
            <span>Ganti Jadi {formatNumId(calcVal)} {qtyUnit}</span>
          </button>
        </footer>
      </div>

      <style>{`
        .kcalc-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
          max-width: 400px;
          margin: 0 auto;
          box-shadow: 0 26px 64px -16px rgba(15, 23, 42, 0.45) !important;
        }
        .kcalc {
          background: #ffffff;
          color: #0f172a;
        }
        .kcalc__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px 16px;
          background: #1e293b;
          color: #ffffff;
        }
        .kcalc__head-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .kcalc__icon {
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #2563eb;
          color: #ffffff;
          font-size: 0.95rem;
        }
        .kcalc__head-copy { min-width: 0; }
        .kcalc__head-copy h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 800;
          color: #ffffff;
          line-height: 1.2;
        }
        .kcalc__head-copy p {
          margin: 2px 0 0;
          font-size: 0.76rem;
          font-weight: 600;
          color: #cbd5e1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .kcalc__close {
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .kcalc__close:hover { background: rgba(255, 255, 255, 0.2); }

        .kcalc__body {
          padding: 12px 14px 10px;
          background: #f1f5f9;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .kcalc__screen {
          padding: 10px 12px;
          background: #ffffff;
          border: 1.5px solid #94a3b8;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .kcalc__screen-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
        }
        .kcalc__use-cur {
          padding: 2px 8px;
          border-radius: 6px;
          border: 1px solid #93c5fd;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 0.72rem;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
        }
        .kcalc__expr {
          width: 100%;
          border: 0;
          background: transparent;
          padding: 2px 0;
          font-size: 1.45rem;
          font-weight: 800;
          color: #0f172a;
          text-align: right;
          font-variant-numeric: tabular-nums;
          outline: none;
        }
        .kcalc__expr::placeholder {
          font-size: 0.92rem;
          font-weight: 600;
          color: #94a3b8;
        }
        .kcalc__result-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          padding-top: 6px;
          border-top: 1px dashed #cbd5e1;
        }
        .kcalc__result {
          display: flex;
          align-items: baseline;
          gap: 6px;
          font-variant-numeric: tabular-nums;
        }
        .kcalc__result strong {
          font-size: 1rem;
          font-weight: 800;
          color: #1d4ed8;
        }
        .kcalc__eq {
          font-size: 0.8rem;
          font-weight: 700;
          color: #475569;
        }
        .kcalc__err {
          font-size: 0.8rem;
          font-weight: 800;
          color: #b91c1c;
        }
        .kcalc__sub {
          font-size: 0.84rem;
          font-weight: 800;
          color: #065f46;
          font-variant-numeric: tabular-nums;
        }

        .kcalc__presets {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }
        .kcalc__preset {
          height: 32px;
          border: 1.5px solid #93c5fd;
          border-radius: 8px;
          background: #eff6ff;
          color: #1e40af;
          font-size: 0.76rem;
          font-weight: 800;
          cursor: pointer;
          font-variant-numeric: tabular-nums;
        }
        .kcalc__preset:hover {
          background: #dbeafe;
          border-color: #1d4ed8;
        }

        .kcalc__grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }
        .kcalc__key {
          height: 44px;
          border: 1.5px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          color: #0f172a;
          font-size: 1.1rem;
          font-weight: 800;
          cursor: pointer;
          font-variant-numeric: tabular-nums;
          transition: background 0.1s ease, border-color 0.1s ease;
        }
        .kcalc__key:hover { background: #eff6ff; border-color: #60a5fa; }
        .kcalc__key:active { transform: scale(0.97); }
        .kcalc__key.is-wide { grid-column: span 2; }
        .kcalc__key.is-op {
          background: #e2e8f0;
          border-color: #94a3b8;
          color: #1e293b;
        }
        .kcalc__key.is-op:hover { background: #cbd5e1; }
        .kcalc__key.is-clear {
          background: #fee2e2;
          border-color: #fca5a5;
          color: #991b1b;
          font-size: 0.92rem;
        }
        .kcalc__key.is-eq {
          background: #dbeafe;
          border-color: #2563eb;
          color: #1e40af;
        }

        .kcalc__foot {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          padding: 10px 14px 12px;
          border-top: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .kcalc__btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 42px;
          padding: 6px 8px;
          border-radius: 10px;
          font-size: 0.78rem;
          font-weight: 800;
          cursor: pointer;
          text-align: center;
          line-height: 1.2;
        }
        .kcalc__btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .kcalc__btn--add {
          background: #ecfdf5;
          border: 1.5px solid #059669;
          color: #065f46;
        }
        .kcalc__btn--add:hover:not(:disabled) { background: #d1fae5; }
        .kcalc__btn--apply {
          background: #1d4ed8;
          border: 1.5px solid #1d4ed8;
          color: #ffffff;
        }
        .kcalc__btn--apply:hover:not(:disabled) { background: #1e40af; }

        /* Dark Mode */
        body.dark-mode .kcalc { background: #131b2c; color: #f1f5f9; }
        body.dark-mode .kcalc__body { background: #0f172a; }
        body.dark-mode .kcalc__screen { background: #1e293b; border-color: #475569; }
        body.dark-mode .kcalc__screen-top,
        body.dark-mode .kcalc__eq { color: #cbd5e1; }
        body.dark-mode .kcalc__expr { color: #f8fafc; }
        body.dark-mode .kcalc__result-row { border-top-color: #475569; }
        body.dark-mode .kcalc__result strong { color: #60a5fa; }
        body.dark-mode .kcalc__sub { color: #4ade80; }
        body.dark-mode .kcalc__preset,
        body.dark-mode .kcalc__use-cur {
          background: rgba(37, 99, 235, 0.24);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .kcalc__key {
          background: #1e293b;
          border-color: #475569;
          color: #f8fafc;
        }
        body.dark-mode .kcalc__key:hover { background: #26354d; }
        body.dark-mode .kcalc__key.is-op {
          background: #334155;
          border-color: #64748b;
          color: #f1f5f9;
        }
        body.dark-mode .kcalc__key.is-clear {
          background: rgba(185, 28, 28, 0.3);
          border-color: #f87171;
          color: #fecaca;
        }
        body.dark-mode .kcalc__key.is-eq {
          background: rgba(37, 99, 235, 0.35);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .kcalc__foot { background: #131b2c; border-top-color: #334155; }
        body.dark-mode .kcalc__btn--add {
          background: rgba(5, 150, 105, 0.28);
          border-color: #34d399;
          color: #d1fae5;
        }
        body.dark-mode .kcalc__btn--apply {
          background: #2563eb;
          border-color: #2563eb;
        }
      `}</style>
    </Modal>
  );
};

export default CartQtyCalculatorModal;
