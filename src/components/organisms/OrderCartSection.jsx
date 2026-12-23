/* ================================================================
   Kasir — OrderCartSection (Ringkas, Konsisten, Bebas Menumpuk)
   ----------------------------------------------------------------
   - Mode baris nota 2-baris ramping (~84px per item) sehingga jauh lebih
     banyak layanan terlihat sekaligus tanpa harus scroll jauh
   - Stepper besar & konversi "= 2,5 kg" selalu langsung terlihat
   - Scrollbar jelas + auto-scroll ke item baru saat jumlah bertambah
   - Untuk pesanan banyak (>= 3 layanan), tombol "Lihat Semua" membuka
     modal besar lengkap dengan tombol berat cepat (+500 gr/+1 kg/+2 kg)
   - Konfirmasi SweetAlert2 saat klik "Kosongkan"
   ================================================================ */
import React, { useEffect, useRef, useState } from 'react';
import { Modal } from 'reactstrap';
import Swal from 'sweetalert2';
import RupiahFormater from 'utils/RupiahFormater';
import CartQtyCalculatorModal from 'components/Modals/CartQtyCalculatorModal';
import {
  calculateLaundryItemSubtotal,
  findItemSatuan,
  findItemTipe,
  isWeightTipe,
} from 'utils/laundryCalc';

const TIPE_UNITS = {
  per_kilo: 'kg',
  kilo_meter: 'm',
  meter: 'm',
};

const UNIT_LABELS = {
  per_kilo: 'kg',
  kilo_meter: 'm',
  kiloan: 'kg',
  kg: 'kg',
  kilogram: 'kg',
  meter: 'm',
  m: 'm',
  gr: 'gr',
  gram: 'gr',
  satuan: 'pcs',
};

const getUnitLabel = (satuan) => {
  if (!satuan) return '';
  const key = String(satuan).toLowerCase();
  return UNIT_LABELS[key] || satuan;
};

const formatQty = (value) => {
  const number = Number(value);
  if (Number.isNaN(number)) return '';
  return String(number);
};

const formatWeightConversion = (qtyGrams, priceUnit) => {
  const num = Number(qtyGrams) || 0;
  if (num <= 0) return '';
  const converted = (num / 1000).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `= ${converted} ${priceUnit}`;
};

const CartItemRow = ({
  item,
  itemIndex,
  isKbActive = false,
  onFocusIndex,
  itemTipe,
  itemSatuan,
  categories,
  onUpdateCart,
  onRemoveCart,
  onOpenCalculator,
  showQuickSteps = false,
}) => {
  const rowRef = useRef(null);
  const isWeight = isWeightTipe(itemTipe);
  const priceUnit = isWeight
    ? TIPE_UNITS[String(itemTipe).toLowerCase()] || 'kg'
    : getUnitLabel(itemSatuan);
  const qtyUnit = isWeight ? 'gr' : getUnitLabel(itemSatuan) || 'pcs';
  const step = isWeight ? 500 : 1;

  const serverQty = Number(item.qty) || 0;
  const [qty, setQty] = useState(serverQty);

  useEffect(() => {
    setQty(Number(item.qty) || 0);
  }, [item.qty, item.id_jenis_cuci]);

  useEffect(() => {
    if (isKbActive && rowRef.current) {
      rowRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [isKbActive]);

  const numericQty = Number(qty) || 0;
  const qtyMatchesServer = Math.abs(numericQty - serverQty) < 0.000001;
  const previewSubtotal =
    qtyMatchesServer && Number(item.sub_total) > 0
      ? Number(item.sub_total)
      : calculateLaundryItemSubtotal(
          { ...item, tipe: itemTipe, satuan: itemSatuan, qty: numericQty, sub_total: 0 },
          categories
        );

  const commit = (nextValue) => {
    const safeValue = Math.max(step, Number(nextValue) || step);
    setQty(safeValue);
    onUpdateCart?.(safeValue, item.id_jenis_cuci);
  };

  const handleInputChange = (event) => {
    const raw = event.target.value
      .replace(',', '.')
      .replace(/[^\d.]/g, '');
    setQty(raw);

    if (raw === '') return;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onUpdateCart?.(parsed, item.id_jenis_cuci);
    }
  };

  const handleBlur = () => {
    const parsed = Number(qty);
    if (!parsed || parsed <= 0) {
      commit(step);
      return;
    }
    setQty(parsed);
  };

  return (
    <div
      ref={rowRef}
      data-cart-idx={itemIndex}
      className={`kasir-cart__item ${showQuickSteps ? 'is-expanded' : ''}${isKbActive ? ' is-kb-active' : ''}`}
      onMouseDown={() => onFocusIndex?.(itemIndex)}
    >
      <div className="kasir-cart__item-top">
        <div className="kasir-cart__item-meta">
          <span className="kasir-cart__item-name">{item.name}</span>
          <span className="kasir-cart__unit-price">
            <RupiahFormater value={item.price} />{priceUnit ? `/${priceUnit}` : ''}
          </span>
        </div>

        <div className="kasir-cart__top-actions">
          <button
            type="button"
            className="kasir-cart__calc"
            onClick={() => onOpenCalculator?.(item)}
            title={`Buka kalkulator jumlah untuk ${item.name} (tombol C)`}
            aria-label={`Kalkulator jumlah ${item.name}`}
          >
            <i className="fas fa-calculator" aria-hidden="true" />
            {showQuickSteps && <span>Hitung</span>}
          </button>

          <button
            type="button"
            className="kasir-cart__remove"
            onClick={() => onRemoveCart(item)}
            title={`Hapus ${item.name}`}
            aria-label={`Hapus ${item.name}`}
          >
            <i className="fas fa-trash-alt" aria-hidden="true" />
            {showQuickSteps && <span>Hapus</span>}
          </button>
        </div>
      </div>

      <div className="kasir-cart__item-bottom">
        <div className="kasir-cart__qty-group">
          <div className="kasir-cart__qty">
            <button
              type="button"
              className="kasir-cart__qty-btn"
              onClick={() => commit(numericQty - step)}
              disabled={numericQty <= step}
              title={`Kurangi ${isWeight ? (priceUnit === 'm' ? '0,5 m' : '500 gr') : '1'}`}
              aria-label={`Kurangi jumlah ${item.name}`}
            >
              <i className="fas fa-minus" aria-hidden="true" />
            </button>

            <input
              type="text"
              inputMode="decimal"
              className="kasir-cart__qty-input"
              value={typeof qty === 'string' ? qty : formatQty(qty)}
              onChange={handleInputChange}
              onBlur={handleBlur}
              onFocus={(event) => {
                onFocusIndex?.(itemIndex);
                event.target.select();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  event.currentTarget.blur();
                }
              }}
              aria-label={`Jumlah ${item.name} dalam ${qtyUnit}`}
            />

            <span className="kasir-cart__qty-unit">{qtyUnit}</span>

            <button
              type="button"
              className="kasir-cart__qty-btn"
              onClick={() => commit(numericQty + step)}
              title={`Tambah ${isWeight ? (priceUnit === 'm' ? '0,5 m' : '500 gr') : '1'}`}
              aria-label={`Tambah jumlah ${item.name}`}
            >
              <i className="fas fa-plus" aria-hidden="true" />
            </button>
          </div>

          {isWeight && (
            <span className="kasir-cart__weight-eq" aria-live="polite">
              {formatWeightConversion(numericQty, priceUnit)}
            </span>
          )}
        </div>

        <div className="kasir-cart__subtotal">
          <RupiahFormater value={previewSubtotal} />
        </div>
      </div>

      {showQuickSteps && isWeight && (
        <div className="kasir-cart__quick-steps" role="group" aria-label="Tambah cepat berat">
          <button
            type="button"
            className="kasir-cart__quick-btn"
            onClick={() => commit(numericQty + 500)}
          >
            {priceUnit === 'm' ? '+0,5 m' : '+500 gr'}
          </button>
          <button
            type="button"
            className="kasir-cart__quick-btn"
            onClick={() => commit(numericQty + 1000)}
          >
            +1 {priceUnit}
          </button>
          <button
            type="button"
            className="kasir-cart__quick-btn"
            onClick={() => commit(numericQty + 2000)}
          >
            +2 {priceUnit}
          </button>
        </div>
      )}
    </div>
  );
};

const OrderCartSection = ({
  cartItems,
  onUpdateCart,
  onRemoveCart,
  onClearCart,
  categories,
  isActivePane = false,
  onActivatePane,
}) => {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [calcItem, setCalcItem] = useState(null);
  const [activeCartIdx, setActiveCartIdx] = useState(0);
  const bodyRef = useRef(null);
  const prevCountRef = useRef(0);

  const flattenedItems = [];
  if (cartItems) {
    Object.values(cartItems).forEach((val) => {
      if (Array.isArray(val)) {
        flattenedItems.push(...val);
      } else if (val) {
        flattenedItems.push(val);
      }
    });
  }

  const count = flattenedItems.length;

  // Auto-scroll ke bawah saat ada item baru ditambahkan
  useEffect(() => {
    if (count > prevCountRef.current && bodyRef.current) {
      bodyRef.current.scrollTo({
        top: bodyRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
    prevCountRef.current = count;
    if (count === 0) {
      setReviewOpen(false);
      setActiveCartIdx(-1);
    } else {
      setActiveCartIdx((prev) => (prev < 0 ? 0 : Math.min(count - 1, prev)));
    }
  }, [count]);

  const resolveMeta = (item) => ({
    tipe:
      item.tipe ||
      item.jenis_cuci?.tipe ||
      item.paket?.tipe ||
      findItemTipe(item.id_jenis_cuci, categories),
    satuan:
      item.satuan ||
      item.jenis_cuci?.satuan ||
      item.paket?.satuan ||
      findItemSatuan(item.id_jenis_cuci, categories),
  });

  const handleClearConfirm = async () => {
    const result = await Swal.fire({
      title: 'Kosongkan daftar cucian?',
      text: `Semua ${count} layanan yang sudah dipilih akan dihapus dari pesanan ini.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Kosongkan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#b91c1c',
      cancelButtonColor: '#475569',
      reverseButtons: true,
    });

    if (result.isConfirmed) {
      onClearCart?.();
    }
  };

  useEffect(() => {
    if (!isActivePane) return;
    const handleKeyDown = (e) => {
      const target = document.activeElement;
      const tag = target?.tagName;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || Boolean(target?.isContentEditable);
      const anyModalOpen = Boolean(
        document.querySelector('.modal.show') || document.querySelector('.swal2-container')
      );
      if (anyModalOpen || isTyping || e.ctrlKey || e.metaKey || e.altKey) return;
      if (count === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveCartIdx((prev) => (prev < 0 ? 0 : Math.min(count - 1, prev + 1)));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveCartIdx((prev) => (prev < 0 ? 0 : Math.max(0, prev - 1)));
        return;
      }

      const item = flattenedItems[activeCartIdx];
      if (!item) return;
      const { tipe } = resolveMeta(item);
      const isWeight = isWeightTipe(tipe);
      const step = isWeight ? 500 : 1;
      const curQty = Number(item.qty) || step;

      if (e.key === 'ArrowRight' || e.key === '+' || e.key === '=') {
        e.preventDefault();
        onUpdateCart?.(curQty + step, item.id_jenis_cuci);
      } else if (e.key === 'ArrowLeft' || e.key === '-') {
        e.preventDefault();
        const nextQty = Math.max(step, curQty - step);
        onUpdateCart?.(nextQty, item.id_jenis_cuci);
      } else if (e.key === 'Enter') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        const inputEl = bodyRef.current?.querySelector(`[data-cart-idx="${activeCartIdx}"] .kasir-cart__qty-input`);
        if (inputEl) {
          inputEl.focus();
          inputEl.select?.();
        }
      } else if (e.shiftKey && e.key === 'Delete') {
        e.preventDefault();
        handleClearConfirm();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onRemoveCart?.(item);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setCalcItem(item);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <>
      <section
        className={`kasir-cart${isActivePane ? ' is-kb-pane' : ''}`}
        aria-labelledby="kasir-cart-heading"
        onMouseDown={() => onActivatePane?.()}
      >
        <header className="kasir-cart__head">
          <div className="kasir-cart__head-title">
            <span id="kasir-cart-heading">Daftar Cucian</span>
            {count > 0 && (
              <span className="kasir-cart__badge">{count} layanan</span>
            )}
            {isActivePane && (
              <span className="kasir-pane-pill" title="Tombol panah aktif di keranjang">
                Aktif
              </span>
            )}
          </div>

          {count > 0 && (
            <div className="kasir-cart__head-actions">
              {count >= 3 && (
                <button
                  type="button"
                  className="kasir-cart__expand"
                  onClick={() => setReviewOpen(true)}
                  title="Buka tampilan besar untuk memeriksa semua layanan"
                >
                  <i className="fas fa-expand-alt" aria-hidden="true" />
                  <span>Lihat Semua</span>
                </button>
              )}

              <button
                type="button"
                className="kasir-cart__clear"
                onClick={handleClearConfirm}
                title="Hapus semua item dari keranjang"
              >
                <i className="fas fa-trash-alt" aria-hidden="true" />
                <span>Kosongkan</span>
              </button>
            </div>
          )}
        </header>

        <div className="kasir-cart__body" ref={bodyRef}>
          {count === 0 ? (
            <div className="kasir-cart__empty">
              <div className="kasir-cart__empty-icon" aria-hidden="true">
                <i className="fas fa-shopping-basket" />
              </div>
              <strong>Belum ada cucian dipilih</strong>
              <p>Klik paket layanan di sebelah kiri untuk menambahkan ke pesanan.</p>
            </div>
          ) : (
            <div className="kasir-cart__list">
              {flattenedItems.map((item, idx) => {
                const { tipe, satuan } = resolveMeta(item);
                return (
                  <CartItemRow
                    key={item.id_jenis_cuci}
                    item={item}
                    itemIndex={idx}
                    isKbActive={isActivePane && activeCartIdx === idx}
                    onFocusIndex={setActiveCartIdx}
                    itemTipe={tipe}
                    itemSatuan={satuan}
                    categories={categories}
                    onUpdateCart={onUpdateCart}
                    onRemoveCart={onRemoveCart}
                    onOpenCalculator={setCalcItem}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modal Cek Semua Layanan — nyaman untuk pesanan besar */}
      <Modal
        isOpen={reviewOpen}
        toggle={() => setReviewOpen(false)}
        centered
        size="lg"
        contentClassName="kasir-review-modal"
      >
        <div className="kasir-review">
          <header className="kasir-review__head">
            <div>
              <h4>Periksa Semua Cucian ({count} layanan)</h4>
              <p>Ubah berat/jumlah dengan cepat atau hapus layanan sebelum diproses.</p>
            </div>
            <button
              type="button"
              className="kasir-review__close"
              onClick={() => setReviewOpen(false)}
            >
              <i className="fas fa-times" aria-hidden="true" />
              <span>Tutup</span>
            </button>
          </header>

          <div className="kasir-review__body">
            <div className="kasir-cart__list">
              {flattenedItems.map((item) => {
                const { tipe, satuan } = resolveMeta(item);
                return (
                  <CartItemRow
                    key={`modal-${item.id_jenis_cuci}`}
                    item={item}
                    itemTipe={tipe}
                    itemSatuan={satuan}
                    categories={categories}
                    onUpdateCart={onUpdateCart}
                    onRemoveCart={onRemoveCart}
                    onOpenCalculator={setCalcItem}
                    showQuickSteps
                  />
                );
              })}
            </div>
          </div>

          <footer className="kasir-review__footer">
            <button
              type="button"
              className="kasir-review__done"
              onClick={() => setReviewOpen(false)}
            >
              Selesai Memeriksa
            </button>
          </footer>
        </div>
      </Modal>

      <CartQtyCalculatorModal
        isOpen={Boolean(calcItem)}
        toggle={() => setCalcItem(null)}
        item={calcItem}
        itemTipe={calcItem ? resolveMeta(calcItem).tipe : undefined}
        itemSatuan={calcItem ? resolveMeta(calcItem).satuan : undefined}
        categories={categories}
        onApply={onUpdateCart}
      />

      <style>{`
        .kasir-cart {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          background: #ffffff;
        }
        .kasir-cart__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 9px 14px;
          border-bottom: 1.5px solid #e2e8f0;
          background: #f1f5f9;
          flex-shrink: 0;
          flex-wrap: wrap;
        }
        .kasir-cart__head-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.9rem;
          font-weight: 800;
          color: #0f172a;
        }
        .kasir-cart__badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          border-radius: 999px;
          background: #dbeafe;
          color: #1e3a8a;
          font-size: 0.75rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .kasir-cart__head-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .kasir-cart__expand {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 30px;
          padding: 0 9px;
          background: #ffffff;
          border: 1.5px solid #93c5fd;
          color: #1d4ed8;
          font-size: 0.75rem;
          font-weight: 800;
          cursor: pointer;
          border-radius: 7px;
        }
        .kasir-cart__expand:hover {
          background: #eff6ff;
          border-color: #1d4ed8;
        }
        .kasir-cart__clear {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 30px;
          padding: 0 9px;
          background: #ffffff;
          border: 1.5px solid #fca5a5;
          color: #991b1b;
          font-size: 0.75rem;
          font-weight: 800;
          cursor: pointer;
          border-radius: 7px;
        }
        .kasir-cart__clear:hover {
          background: #fee2e2;
          color: #7f1d1d;
        }

        /* Daftar item dengan scrollbar yang jelas terlihat */
        .kasir-cart__body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 10px 12px;
          background: #f8fafc;
          scrollbar-width: thin;
          scrollbar-color: #94a3b8 #e2e8f0;
        }
        .kasir-cart__body::-webkit-scrollbar { width: 8px; }
        .kasir-cart__body::-webkit-scrollbar-track { background: #e2e8f0; }
        .kasir-cart__body::-webkit-scrollbar-thumb {
          background: #94a3b8;
          border-radius: 999px;
        }
        .kasir-cart__body::-webkit-scrollbar-thumb:hover { background: #64748b; }

        .kasir-cart__list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        /* Kartu item ringkas 2 baris (~84px) */
        .kasir-cart.is-kb-pane {
          box-shadow: inset 0 0 0 2.5px rgba(37, 99, 235, 0.55);
        }
        .kasir-cart__item {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 9px 11px;
          border: 1.5px solid #cbd5e1;
          border-radius: 11px;
          background: #ffffff;
        }
        .kasir-cart__item.is-kb-active {
          border-color: #1d4ed8;
          background: #eff6ff;
          box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.25);
        }
        .kasir-cart__item.is-expanded {
          gap: 10px;
          padding: 13px 15px;
          border-radius: 12px;
        }
        .kasir-cart__item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .kasir-cart__item-meta {
          display: flex;
          align-items: baseline;
          gap: 8px;
          flex-wrap: wrap;
          min-width: 0;
          flex: 1;
        }
        .kasir-cart__item-name {
          font-size: 0.9375rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
          word-break: break-word;
        }
        .kasir-cart__item.is-expanded .kasir-cart__item-name {
          font-size: 1.0625rem;
        }
        .kasir-cart__unit-price {
          font-size: 0.75rem;
          color: #475569;
          font-weight: 700;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-cart__item.is-expanded .kasir-cart__unit-price {
          font-size: 0.875rem;
        }
        .kasir-cart__remove {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          flex-shrink: 0;
          min-width: 32px;
          height: 30px;
          padding: 0 7px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          color: #475569;
          border-radius: 7px;
          font-size: 0.8125rem;
          font-weight: 700;
          cursor: pointer;
          transition: all .15s ease;
        }
        .kasir-cart__remove:hover {
          color: #991b1b;
          background: #fee2e2;
          border-color: #f87171;
        }

        /* Baris bawah: stepper + konversi + subtotal */
        .kasir-cart__item-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .kasir-cart__qty-group {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }
        .kasir-cart__qty {
          display: inline-flex;
          align-items: center;
          height: 36px;
          border: 1.5px solid #94a3b8;
          border-radius: 9px;
          background: #ffffff;
          overflow: hidden;
        }
        .kasir-cart__item.is-expanded .kasir-cart__qty {
          height: 42px;
        }
        .kasir-cart__qty-btn {
          width: 34px;
          height: 100%;
          border: 0;
          background: #f1f5f9;
          color: #0f172a;
          font-size: 0.82rem;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background .15s ease;
        }
        .kasir-cart__item.is-expanded .kasir-cart__qty-btn {
          width: 40px;
        }
        .kasir-cart__qty-btn:hover:not(:disabled) {
          background: #dbeafe;
          color: #1d4ed8;
        }
        .kasir-cart__qty-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .kasir-cart__qty-input {
          width: 62px;
          height: 100%;
          border: 0;
          background: #ffffff;
          border-left: 1.5px solid #cbd5e1;
          text-align: center;
          font-size: 0.9375rem;
          font-weight: 800;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
          outline: none;
        }
        .kasir-cart__item.is-expanded .kasir-cart__qty-input {
          width: 74px;
          font-size: 1rem;
        }
        .kasir-cart__qty-unit {
          padding-right: 7px;
          border-right: 1.5px solid #cbd5e1;
          font-size: 0.75rem;
          font-weight: 800;
          color: #334155;
          background: #ffffff;
          height: 100%;
          display: flex;
          align-items: center;
        }
        .kasir-cart__weight-eq {
          padding: 3px 8px;
          border-radius: 7px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1e40af;
          font-size: 0.8125rem;
          font-weight: 800;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-cart__subtotal {
          font-size: 1rem;
          font-weight: 800;
          color: #0f172a;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .kasir-cart__item.is-expanded .kasir-cart__subtotal {
          font-size: 1.1875rem;
        }

        /* Tombol tambah cepat berat (muncul di modal Lihat Semua) */
        .kasir-cart__quick-steps {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          padding-top: 8px;
          border-top: 1px dashed #cbd5e1;
        }
        .kasir-cart__quick-btn {
          min-height: 38px;
          padding: 0 14px;
          border: 1.5px solid #cbd5e1;
          border-radius: 8px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 800;
          cursor: pointer;
        }
        .kasir-cart__quick-btn:hover {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }

        /* Empty state */
        .kasir-cart__empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          min-height: 160px;
          text-align: center;
          padding: 18px;
        }
        .kasir-cart__empty-icon {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: #e2e8f0;
          color: #334155;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.3rem;
          margin-bottom: 10px;
        }
        .kasir-cart__empty strong {
          font-size: 0.95rem;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 3px;
        }
        .kasir-cart__empty p {
          font-size: 0.875rem;
          color: #475569;
          margin: 0;
          max-width: 280px;
          line-height: 1.45;
        }

        /* Modal Periksa Semua Cucian */
        .kasir-review-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
          max-height: calc(100vh - 28px);
          box-shadow: 0 24px 60px -16px rgba(15, 23, 42, .45) !important;
        }
        .kasir-review {
          display: flex;
          flex-direction: column;
          max-height: calc(100vh - 28px);
          background: #ffffff;
        }
        .kasir-review__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 18px 22px 14px;
          border-bottom: 1.5px solid #cbd5e1;
        }
        .kasir-review__head h4 {
          margin: 0;
          font-size: 1.1875rem;
          font-weight: 800;
          color: #0f172a;
        }
        .kasir-review__head p {
          margin: 3px 0 0;
          font-size: 0.875rem;
          color: #475569;
          font-weight: 500;
        }
        .kasir-review__close {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 38px;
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
        .kasir-review__body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 16px 22px;
          background: #f1f5f9;
        }
        .kasir-review__footer {
          padding: 12px 22px 16px;
          border-top: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .kasir-review__done {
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
        .kasir-review__done:hover { background: #1e40af; }

        /* ── Dark Mode ───────────────────────────────────────── */
        body.dark-mode .kasir-cart { background: #131b2c; }
        body.dark-mode .kasir-cart__head {
          background: #0f172a;
          border-bottom-color: #334155;
        }
        body.dark-mode .kasir-cart__head-title { color: #f1f5f9; }
        body.dark-mode .kasir-cart__badge {
          background: rgba(59, 130, 246, 0.25);
          color: #bfdbfe;
        }
        body.dark-mode .kasir-cart__expand {
          background: #1e293b;
          border-color: #60a5fa;
          color: #bfdbfe;
        }
        body.dark-mode .kasir-cart__clear {
          background: rgba(185, 28, 28, 0.2);
          border-color: #ef4444;
          color: #fecaca;
        }
        body.dark-mode .kasir-cart__body {
          background: #0f172a;
          scrollbar-color: #475569 #1e293b;
        }
        body.dark-mode .kasir-cart__body::-webkit-scrollbar-track { background: #1e293b; }
        body.dark-mode .kasir-cart__body::-webkit-scrollbar-thumb { background: #475569; }
        body.dark-mode .kasir-cart.is-kb-pane {
          box-shadow: inset 0 0 0 2.5px rgba(96, 165, 250, 0.65);
        }
        body.dark-mode .kasir-cart__item {
          background: #1e293b;
          border-color: #475569;
        }
        body.dark-mode .kasir-cart__item.is-kb-active {
          background: #172554;
          border-color: #60a5fa;
          box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.3);
        }
        body.dark-mode .kasir-cart__item-name,
        body.dark-mode .kasir-cart__subtotal { color: #f8fafc; }
        .kasir-cart__top-actions {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }
        .kasir-cart__calc {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-width: 30px;
          height: 30px;
          padding: 0 7px;
          border-radius: 7px;
          border: 1.5px solid #93c5fd;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 0.78rem;
          font-weight: 800;
          cursor: pointer;
        }
        .kasir-cart__calc:hover {
          background: #dbeafe;
          border-color: #1d4ed8;
        }
        body.dark-mode .kasir-cart__calc {
          background: rgba(37, 99, 235, 0.25);
          border-color: #60a5fa;
          color: #bfdbfe;
        }
        body.dark-mode .kasir-cart__unit-price { color: #cbd5e1; }
        body.dark-mode .kasir-cart__remove {
          background: #0f172a;
          border-color: #475569;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-cart__remove:hover {
          background: rgba(239, 68, 68, 0.25);
          border-color: #ef4444;
          color: #fecaca;
        }
        body.dark-mode .kasir-cart__qty {
          border-color: #64748b;
          background: #0f172a;
        }
        body.dark-mode .kasir-cart__qty-btn {
          background: #1e293b;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-cart__qty-btn:hover:not(:disabled) {
          background: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-cart__qty-input {
          background: #0f172a;
          border-left-color: #475569;
          color: #f8fafc;
        }
        body.dark-mode .kasir-cart__qty-unit {
          background: #0f172a;
          border-right-color: #475569;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-cart__weight-eq {
          background: rgba(37, 99, 235, 0.22);
          border-color: rgba(96, 165, 250, 0.45);
          color: #bfdbfe;
        }
        body.dark-mode .kasir-cart__quick-steps { border-top-color: #475569; }
        body.dark-mode .kasir-cart__quick-btn {
          background: #0f172a;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-cart__quick-btn:hover {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-cart__empty-icon {
          background: #1e293b;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-cart__empty strong { color: #f1f5f9; }
        body.dark-mode .kasir-cart__empty p { color: #cbd5e1; }
        body.dark-mode .kasir-review,
        body.dark-mode .kasir-review__footer {
          background: #131b2c;
          border-top-color: #334155;
        }
        body.dark-mode .kasir-review__head { border-bottom-color: #334155; }
        body.dark-mode .kasir-review__head h4 { color: #f8fafc; }
        body.dark-mode .kasir-review__head p { color: #cbd5e1; }
        body.dark-mode .kasir-review__close {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-review__body { background: #0f172a; }
      `}</style>
    </>
  );
};

export default OrderCartSection;
