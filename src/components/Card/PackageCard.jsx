/* ================================================================
   Kasir — PackageCard (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   - Foto ringkas agar lebih banyak paket muat per layar
   - Nama paket & harga besar, kontras tinggi, tabular-nums
   - Badge keranjang pakai satuan manusiawi (2,5 kg / 500 gr / 2×)
   - Tombol bawah eksplisit "+ Tambah" / "✓ Di Pesanan"
   ================================================================ */
import React, { useEffect, useRef, useState } from 'react';
import RupiahFormater from 'utils/RupiahFormater';
import { formatImageUrl } from 'utils/formatImageUrl';
import { isWeightTipe } from 'utils/laundryCalc';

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

const getUnitLabel = (tipeAtauSatuan) => {
  if (!tipeAtauSatuan) return '';
  const key = String(tipeAtauSatuan).toLowerCase();
  return key in UNIT_LABELS ? UNIT_LABELS[key] : tipeAtauSatuan;
};

const formatBadgeQty = (qty, tipe) => {
  const num = Number(qty || 0);
  if (num <= 0) return '';
  if (isWeightTipe(tipe)) {
    const isMeter = String(tipe).toLowerCase().includes('meter');
    if (num >= 1000) {
      const converted = (num / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 });
      return `${converted} ${isMeter ? 'm' : 'kg'}`;
    }
    return `${num} gr`;
  }
  return `${num}×`;
};

const MAX_IMG_RETRIES = 3;
const RETRY_DELAYS_MS = [700, 1500, 2600];

const PackageCard = ({ paket, quantity = 0, onAddCart, isKbActive = false, pkgIndex }) => {
  const cardRef = useRef(null);
  const inCart = Number(quantity) > 0;
  const unit = getUnitLabel(paket.tipe || paket.satuan);
  const image = formatImageUrl(paket.gambar);
  const qtyBadgeText = formatBadgeQty(quantity, paket.tipe);
  const keterangan = typeof paket.keterangan === 'string' ? paket.keterangan.trim() : '';

  const [retryCount, setRetryCount] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const retryTimerRef = useRef(null);

  useEffect(() => {
    if (isKbActive && cardRef.current) {
      cardRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [isKbActive]);

  useEffect(() => {
    setRetryCount(0);
    setImgFailed(false);
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [image]);

  const imgSrc = image
    ? retryCount > 0
      ? `${image}${image.includes('?') ? '&' : '?'}r=${retryCount}`
      : image
    : null;

  const handleImgError = () => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    if (retryCount < MAX_IMG_RETRIES) {
      const delay = RETRY_DELAYS_MS[retryCount] || 2000;
      const next = retryCount + 1;
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        setRetryCount(next);
      }, delay);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <button
      ref={cardRef}
      type="button"
      data-pkg-index={pkgIndex}
      className={`kasir-pkg ${inCart ? 'is-added' : ''}${isKbActive ? ' is-kb-active' : ''}`}
      onClick={() => onAddCart(paket.id)}
      title={`Klik untuk menambah ${paket.nama}`}
    >
      <span className="kasir-pkg__photo">
        <span className="kasir-pkg__photo-fallback" aria-hidden="true">
          <i className="fas fa-tshirt" />
        </span>
        {imgSrc && !imgFailed && (
          <img
            src={imgSrc}
            alt=""
            loading="lazy"
            onError={handleImgError}
          />
        )}

        {inCart && (
          <span className="kasir-pkg__qty" aria-label={`Sudah dipilih ${qtyBadgeText}`}>
            <i className="fas fa-check" aria-hidden="true" />
            <span>{qtyBadgeText}</span>
          </span>
        )}
      </span>

      <span className="kasir-pkg__body">
        <span className="kasir-pkg__name">{paket.nama}</span>

        {keterangan && (
          <span className="kasir-pkg__desc">{keterangan}</span>
        )}

        <span className="kasir-pkg__foot">
          <span className="kasir-pkg__price">
            <RupiahFormater value={paket.harga} />
            {unit && <small> / {unit}</small>}
          </span>

          <span className="kasir-pkg__cta" aria-hidden="true">
            <i className={`fas ${inCart ? 'fa-plus-circle' : 'fa-plus'}`} />
            <span>{inCart ? 'Tambah Lagi' : 'Tambah'}</span>
          </span>
        </span>
      </span>

      <style>{`
        .kasir-pkg {
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          padding: 0;
          border: 1.5px solid #cbd5e1;
          border-radius: 14px;
          background: #ffffff;
          text-align: left;
          overflow: hidden;
          cursor: pointer;
          content-visibility: auto;
          contain-intrinsic-size: 205px 270px;
          transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
        }
        .kasir-pkg:hover {
          border-color: #1d4ed8;
          box-shadow: 0 8px 20px -10px rgba(29, 78, 216, .35);
        }
        .kasir-pkg.is-kb-active {
          outline: 3px solid #1d4ed8;
          outline-offset: 2px;
          border-color: #1d4ed8;
          box-shadow: 0 10px 24px -10px rgba(29, 78, 216, .45);
        }
        .kasir-pkg:active {
          transform: scale(0.99);
        }
        .kasir-pkg.is-added {
          border-width: 2px;
          border-color: #1d4ed8;
          background: #eff6ff;
        }
        .kasir-pkg__photo {
          position: relative;
          display: block;
          width: 100%;
          height: 118px;
          flex-shrink: 0;
          padding: 4px;
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
          overflow: hidden;
        }
        .kasir-pkg__photo-fallback {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eff6ff;
          color: #60a5fa;
          font-size: 2rem;
        }
        .kasir-pkg__photo img {
          position: absolute;
          inset: 4px;
          width: calc(100% - 8px);
          height: calc(100% - 8px);
          object-fit: contain;
          background: #ffffff;
        }
        .kasir-pkg__qty {
          position: absolute;
          top: 8px;
          right: 8px;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 28px;
          padding: 2px 10px;
          border-radius: 999px;
          background: #1d4ed8;
          border: 2px solid #ffffff;
          color: #ffffff;
          font-size: 0.8125rem;
          font-weight: 800;
          line-height: 1.2;
          font-variant-numeric: tabular-nums;
          box-shadow: 0 4px 10px rgba(15, 23, 42, .3);
        }
        .kasir-pkg__body {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
          padding: 12px 13px 13px;
        }
        .kasir-pkg__name {
          font-size: 1rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.32;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .kasir-pkg__desc {
          display: block;
          padding: 5px 8px;
          border-radius: 7px;
          border-left: 3px solid #64748b;
          background: #f1f5f9;
          color: #334155;
          font-size: 0.8125rem;
          font-weight: 600;
          line-height: 1.38;
          word-break: break-word;
        }
        .kasir-pkg.is-added .kasir-pkg__desc {
          background: #dbeafe;
          border-left-color: #1d4ed8;
          color: #1e3a8a;
        }
        .kasir-pkg__foot {
          margin-top: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .kasir-pkg__price {
          font-size: 1.125rem;
          font-weight: 800;
          color: #1e293b;
          line-height: 1.25;
          font-variant-numeric: tabular-nums;
        }
        .kasir-pkg__price small {
          font-size: 0.875rem;
          font-weight: 700;
          color: #475569;
        }
        .kasir-pkg__cta {
          padding: 0 12px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-radius: 9px;
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          color: #1d4ed8;
          font-size: 0.875rem;
          font-weight: 800;
          transition: background .15s ease, color .15s ease, border-color .15s ease;
        }
        .kasir-pkg:hover .kasir-pkg__cta,
        .kasir-pkg.is-added .kasir-pkg__cta {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }

        /* ── Dark mode ─────────────────────────────────────── */
        body.dark-mode .kasir-pkg {
          background: #1e293b;
          border-color: #475569;
        }
        body.dark-mode .kasir-pkg:hover {
          background: #26354d;
          border-color: #60a5fa;
          box-shadow: 0 10px 24px -12px rgba(0, 0, 0, .85);
        }
        body.dark-mode .kasir-pkg.is-added {
          background: #172554;
          border-color: #60a5fa;
        }
        body.dark-mode .kasir-pkg.is-kb-active {
          outline-color: #60a5fa;
          border-color: #60a5fa;
        }
        body.dark-mode .kasir-pkg__photo {
          background: #f8fafc;
          border-bottom-color: #334155;
        }
        body.dark-mode .kasir-pkg__photo img { background: #f8fafc; }
        body.dark-mode .kasir-pkg__photo-fallback {
          background: #0f172a;
          color: #60a5fa;
        }
        body.dark-mode .kasir-pkg__name { color: #f8fafc; }
        body.dark-mode .kasir-pkg__desc {
          background: #0f172a;
          border-left-color: #60a5fa;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-pkg.is-added .kasir-pkg__desc {
          background: rgba(30, 58, 138, 0.55);
          border-left-color: #93c5fd;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-pkg__price { color: #f1f5f9; }
        body.dark-mode .kasir-pkg__price small { color: #cbd5e1; }
        body.dark-mode .kasir-pkg__cta {
          background: #0f172a;
          border-color: #475569;
          color: #93c5fd;
        }
        body.dark-mode .kasir-pkg:hover .kasir-pkg__cta,
        body.dark-mode .kasir-pkg.is-added .kasir-pkg__cta {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-pkg__qty {
          background: #2563eb;
          border-color: #0f172a;
        }

        @media (max-width: 575.98px) {
          .kasir-pkg__photo { height: 96px; }
          .kasir-pkg__body { padding: 10px; }
          .kasir-pkg__name { font-size: 0.9375rem; }
          .kasir-pkg__price { font-size: 1rem; }
          .kasir-pkg__cta { height: 34px; font-size: 0.8125rem; }
        }
      `}</style>
    </button>
  );
};

export default PackageCard;
