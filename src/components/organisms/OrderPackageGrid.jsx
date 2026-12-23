/* ================================================================
   Kasir — OrderPackageGrid (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   - Langkah 2 yang jelas dengan ukuran teks besar & kontras tinggi
   - Kotak pencarian lebar & mudah diklik (pintasan '/' atau 'Esc')
   - Tab kategori besar yang membungkus rapi (tanpa scroll tersembunyi)
   - Skeleton loading sesuai SOP & empty state dengan tombol reset jelas
   ================================================================ */
import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import PackageCard from 'components/Card/PackageCard';

const sortPackages = (packages) =>
  (packages || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));

const OrderPackageGrid = ({
  categories,
  cartItems,
  onAddCart,
  onSearch,
  isActivePane = true,
  onActivatePane,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [activePkgIndex, setActivePkgIndex] = useState(-1);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const searchInputRef = useRef(null);
  const pillsRef = useRef(null);
  const bodyRef = useRef(null);

  const categoryList = categories || [];
  const isLoading = categories === undefined || categories === null;

  const visibleCategories = useMemo(
    () => categoryList.filter((cat) => (cat.jenis_cucis?.length || 0) > 0),
    [categoryList]
  );

  // Filter lokal 0 ms agar pencarian langsung responsif saat mengetik
  const filteredCategories = useMemo(() => {
    const kw = query.trim().toLowerCase();
    const base = !kw && activeCategoryId !== 'all'
      ? visibleCategories.filter((cat) => String(cat.id) === String(activeCategoryId))
      : visibleCategories;

    if (!kw) return base;

    return base
      .map((cat) => {
        const catMatches = String(cat.nama || '').toLowerCase().includes(kw);
        const matchedItems = catMatches
          ? cat.jenis_cucis
          : (cat.jenis_cucis || []).filter((p) =>
              String(p.nama || '').toLowerCase().includes(kw) ||
              String(p.keterangan || '').toLowerCase().includes(kw)
            );
        return { ...cat, jenis_cucis: matchedItems };
      })
      .filter((cat) => (cat.jenis_cucis?.length || 0) > 0);
  }, [visibleCategories, activeCategoryId, query]);

  const flatPackages = useMemo(() => {
    const list = [];
    filteredCategories.forEach((cat) => {
      sortPackages(cat.jenis_cucis).forEach((paket) => list.push(paket));
    });
    return list;
  }, [filteredCategories]);

  const categoryIds = useMemo(
    () => ['all', ...visibleCategories.map((c) => c.id)],
    [visibleCategories]
  );

  useEffect(() => {
    setActivePkgIndex((prev) => {
      if (flatPackages.length === 0) return -1;
      if (prev >= flatPackages.length) return 0;
      return prev;
    });
  }, [flatPackages.length]);

  const totalPackages = useMemo(() => {
    return visibleCategories.reduce((acc, cat) => acc + (cat.jenis_cucis?.length || 0), 0);
  }, [visibleCategories]);

  const getCartQuantity = (packageId) => {
    const batch = cartItems?.[packageId];
    const item = Array.isArray(batch) ? batch[0] : batch;
    return Number(item?.qty || 0);
  };

  const handleSearch = (value) => {
    setQuery(value);
  };

  const clearSearch = () => {
    setQuery('');
    searchInputRef.current?.focus();
  };

  const movePkgVertical = useCallback((direction) => {
    const container = bodyRef.current;
    if (!container || flatPackages.length === 0) return;
    if (activePkgIndex < 0) {
      setActivePkgIndex(0);
      return;
    }
    const buttons = Array.from(container.querySelectorAll('[data-pkg-index]'));
    const curBtn = buttons.find((el) => Number(el.dataset.pkgIndex) === activePkgIndex);
    if (!curBtn) {
      setActivePkgIndex(0);
      return;
    }
    const curRect = curBtn.getBoundingClientRect();
    const curCenterX = curRect.left + curRect.width / 2;
    const candidates = buttons
      .map((el) => ({ idx: Number(el.dataset.pkgIndex), rect: el.getBoundingClientRect() }))
      .filter((item) =>
        direction > 0 ? item.rect.top >= curRect.bottom - 10 : item.rect.bottom <= curRect.top + 10
      );
    if (candidates.length === 0) return;

    const targetRowY = direction > 0
      ? Math.min(...candidates.map((c) => c.rect.top))
      : Math.max(...candidates.map((c) => c.rect.top));

    const sameRow = candidates.filter((c) => Math.abs(c.rect.top - targetRowY) < 40);
    sameRow.sort(
      (a, b) =>
        Math.abs(a.rect.left + a.rect.width / 2 - curCenterX) -
        Math.abs(b.rect.left + b.rect.width / 2 - curCenterX)
    );
    if (sameRow[0]) setActivePkgIndex(sameRow[0].idx);
  }, [activePkgIndex, flatPackages.length]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = document.activeElement;
      const tag = target?.tagName;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || Boolean(target?.isContentEditable);
      const anyModalOpen = Boolean(
        document.querySelector('.modal.show') || document.querySelector('.swal2-container')
      );

      if (target === searchInputRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (query) {
            setQuery('');
            onSearch?.('');
          } else {
            target.blur();
          }
        } else if (e.key === 'ArrowDown') {
          if (flatPackages.length > 0) {
            e.preventDefault();
            target.blur();
            setActivePkgIndex(0);
          }
        } else if (e.key === 'Enter' && flatPackages.length > 0) {
          e.preventDefault();
          if (query && flatPackages.length === 1) {
            onAddCart(flatPackages[0].id);
            setQuery('');
            onSearch?.('');
          } else {
            target.blur();
            setActivePkgIndex(0);
          }
        }
        return;
      }

      if (anyModalOpen || isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        onActivatePane?.();
        searchInputRef.current?.focus();
        return;
      }

      if (!isActivePane) return;

      if (e.key === '[' || e.key === ']') {
        if (categoryIds.length <= 1) return;
        e.preventDefault();
        const curIdx = Math.max(0, categoryIds.findIndex((id) => String(id) === String(activeCategoryId)));
        const delta = e.key === ']' ? 1 : -1;
        const nextIdx = (curIdx + delta + categoryIds.length) % categoryIds.length;
        const nextCatId = categoryIds[nextIdx];
        setActiveCategoryId(nextCatId);
        setActivePkgIndex(0);
        requestAnimationFrame(() => {
          const pillEl = pillsRef.current?.querySelector(`[data-cat-id="${nextCatId}"]`);
          pillEl?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        });
      } else if (e.key === 'ArrowRight') {
        if (flatPackages.length === 0) return;
        e.preventDefault();
        setActivePkgIndex((prev) => (prev < 0 ? 0 : Math.min(flatPackages.length - 1, prev + 1)));
      } else if (e.key === 'ArrowLeft') {
        if (flatPackages.length === 0) return;
        e.preventDefault();
        setActivePkgIndex((prev) => (prev < 0 ? 0 : Math.max(0, prev - 1)));
      } else if (e.key === 'ArrowDown') {
        if (flatPackages.length === 0) return;
        e.preventDefault();
        movePkgVertical(1);
      } else if (e.key === 'ArrowUp') {
        if (flatPackages.length === 0) return;
        e.preventDefault();
        movePkgVertical(-1);
      } else if ((e.key === 'Enter' || e.key === ' ') && activePkgIndex >= 0 && flatPackages[activePkgIndex]) {
        // Jangan ganggu klik spasi/enter di tombol selain kartu katalog (mis. tombol header/sidebar)
        if (tag === 'BUTTON' && !target.hasAttribute('data-pkg-index')) return;
        e.preventDefault();
        onAddCart(flatPackages[activePkgIndex].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query, onSearch, flatPackages, activePkgIndex, categoryIds, activeCategoryId, movePkgVertical, onAddCart, isActivePane, onActivatePane]);

  const updateScrollState = useCallback(() => {
    const el = pillsRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = pillsRef.current;
    if (!el) return;
    updateScrollState();
    const handleWheel = (event) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        el.scrollLeft += event.deltaY;
      }
    };
    el.addEventListener('scroll', updateScrollState, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: false });
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateScrollState)
      : null;
    if (resizeObserver) resizeObserver.observe(el);
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      el.removeEventListener('wheel', handleWheel);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [updateScrollState, visibleCategories.length, query]);

  const scrollPills = (direction) => {
    const el = pillsRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 260, behavior: 'smooth' });
  };

  const handleSelectCategory = (catId, event) => {
    setActiveCategoryId(catId);
    event.currentTarget?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  };

  const isEmpty = !isLoading && filteredCategories.length === 0;

  return (
    <section
      className={`kasir-catalog${isActivePane ? ' is-kb-pane' : ''}`}
      aria-labelledby="kasir-catalog-heading"
      onMouseDown={() => onActivatePane?.()}
    >
      <header className="kasir-catalog__head">
        <div className="kasir-catalog__head-top">
          <div className="kasir-catalog__title-wrap">
            <span className="kasir-step-badge" aria-hidden="true">2</span>
            <div>
              <div className="kasir-pane-title-row">
                <h2 id="kasir-catalog-heading" className="kasir-catalog__title">
                  Pilih Paket Cucian
                </h2>
                {isActivePane && (
                  <span className="kasir-pane-pill" title="Tombol panah aktif di panel ini">
                    Aktif
                  </span>
                )}
              </div>
              <p className="kasir-catalog__subtitle">
                {isLoading
                  ? 'Memuat daftar layanan...'
                  : `Klik paket untuk memasukkan ke pesanan · ${totalPackages} layanan tersedia`}
              </p>
            </div>
          </div>

          <div className="kasir-catalog__search">
            <i className="fas fa-search kasir-catalog__search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              placeholder="Cari nama paket..."
              onChange={(event) => handleSearch(event.target.value)}
              aria-label="Cari paket cucian"
            />
            {query ? (
              <button
                type="button"
                className="kasir-catalog__search-clear"
                onClick={clearSearch}
                aria-label="Hapus pencarian"
              >
                <i className="fas fa-times" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            ) : (
              <kbd className="kasir-catalog__search-shortcut" title="Tekan / untuk langsung mencari">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Satu baris kategori rapi dengan tombol panah geser (tidak menumpuk) */}
        {!isLoading && visibleCategories.length > 1 && !query && (
          <div className="kasir-catalog__pills-bar">
            {(canScrollLeft || canScrollRight) && (
              <button
                type="button"
                className="kasir-catalog__pills-nav"
                onClick={() => scrollPills(-1)}
                disabled={!canScrollLeft}
                aria-label="Geser kategori ke kiri"
                title="Geser kategori ke kiri"
              >
                <i className="fas fa-chevron-left" aria-hidden="true" />
              </button>
            )}

            <div
              ref={pillsRef}
              className="kasir-catalog__pills"
              role="tablist"
              aria-label="Filter kategori layanan"
            >
              <button
                type="button"
                role="tab"
                data-cat-id="all"
                aria-selected={activeCategoryId === 'all'}
                className={`kasir-catalog__pill ${activeCategoryId === 'all' ? 'is-active' : ''}`}
                onClick={(e) => {
                  setActivePkgIndex(-1);
                  handleSelectCategory('all', e);
                }}
              >
                <span>Semua</span>
                <span className="kasir-catalog__pill-count">{totalPackages}</span>
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  data-cat-id={cat.id}
                  aria-selected={String(activeCategoryId) === String(cat.id)}
                  className={`kasir-catalog__pill ${String(activeCategoryId) === String(cat.id) ? 'is-active' : ''}`}
                  onClick={(e) => {
                    setActivePkgIndex(-1);
                    handleSelectCategory(cat.id, e);
                  }}
                >
                  <span>{cat.nama}</span>
                  <span className="kasir-catalog__pill-count">{cat.jenis_cucis?.length || 0}</span>
                </button>
              ))}
            </div>

            {(canScrollLeft || canScrollRight) && (
              <button
                type="button"
                className="kasir-catalog__pills-nav"
                onClick={() => scrollPills(1)}
                disabled={!canScrollRight}
                aria-label="Geser kategori ke kanan"
                title="Geser kategori ke kanan"
              >
                <i className="fas fa-chevron-right" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </header>

      <div className="kasir-catalog__body" ref={bodyRef}>
        {isLoading ? (
          <div className="kasir-catalog__grid" aria-busy="true" aria-label="Memuat paket">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="kasir-catalog__skeleton">
                <div className="ui-skeleton kasir-catalog__skel-photo" />
                <div className="kasir-catalog__skel-body">
                  <div className="ui-skeleton" style={{ height: 18, width: '80%' }} />
                  <div className="ui-skeleton" style={{ height: 18, width: '55%' }} />
                  <div className="ui-skeleton" style={{ height: 34, width: '100%', marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : isEmpty ? (
          <div className="kasir-catalog__state">
            <div className="kasir-catalog__empty-icon" aria-hidden="true">
              <i className="fas fa-search" />
            </div>
            <strong>Paket tidak ditemukan</strong>
            <p className="kasir-catalog__empty-desc">
              {query
                ? `Tidak ada layanan yang cocok dengan kata kunci "${query}".`
                : 'Belum ada paket pada kategori ini.'}
            </p>
            {(query || activeCategoryId !== 'all') && (
              <button
                type="button"
                className="kasir-catalog__state-btn"
                onClick={() => {
                  setQuery('');
                  onSearch?.('');
                  setActiveCategoryId('all');
                }}
              >
                <i className="fas fa-redo-alt" aria-hidden="true" />
                <span>Tampilkan Semua Paket</span>
              </button>
            )}
          </div>
        ) : (
          (() => {
            let runningIndex = 0;
            return filteredCategories.map((cat) => {
              const packages = sortPackages(cat.jenis_cucis);
              if (packages.length === 0) return null;

              return (
                <div className="kasir-catalog__section" key={cat.id}>
                  <div className="kasir-catalog__section-header">
                    <h3 className="kasir-catalog__section-title">{cat.nama}</h3>
                    <span className="kasir-catalog__section-badge">
                      {packages.length} paket
                    </span>
                  </div>

                  <div className="kasir-catalog__grid">
                    {packages.map((paket) => {
                      const idx = runningIndex++;
                      return (
                        <PackageCard
                          key={paket.id}
                          paket={paket}
                          pkgIndex={idx}
                          isKbActive={isActivePane && activePkgIndex === idx}
                          quantity={getCartQuantity(paket.id)}
                          onAddCart={(id) => {
                            setActivePkgIndex(idx);
                            onAddCart(id);
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()
        )}
      </div>

      <style>{`
        .kasir-catalog {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          background: #ffffff;
          border-radius: 16px;
          border: 1.5px solid #cbd5e1;
          box-shadow: 0 8px 24px -12px rgba(15, 23, 42, .12);
          overflow: hidden;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .kasir-catalog.is-kb-pane {
          border-color: #2563eb;
          box-shadow: 0 0 0 2.5px rgba(37, 99, 235, 0.25), 0 8px 24px -12px rgba(15, 23, 42, .12);
        }
        .kasir-pane-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .kasir-pane-pill {
          display: inline-flex;
          align-items: center;
          padding: 1px 7px;
          border-radius: 999px;
          background: #dbeafe;
          border: 1px solid #93c5fd;
          color: #1e40af;
          font-size: 0.72rem;
          font-weight: 800;
          line-height: 1.3;
        }
        .kasir-catalog__head {
          display: flex;
          flex-direction: column;
          gap: 14px;
          flex-shrink: 0;
          padding: 16px 20px 14px;
          border-bottom: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .kasir-catalog__head-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .kasir-catalog__title-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .kasir-step-badge {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 1rem;
          font-weight: 800;
          line-height: 1;
        }
        .kasir-catalog__title {
          margin: 0;
          font-size: 1.1875rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.01em;
          line-height: 1.25;
        }
        .kasir-catalog__subtitle {
          margin: 2px 0 0;
          font-size: 0.8125rem;
          font-weight: 600;
          color: #475569;
          line-height: 1.35;
        }

        /* Kotak pencarian besar & kontras tinggi */
        .kasir-catalog__search {
          position: relative;
          display: flex;
          align-items: center;
          flex: 1;
          min-width: 240px;
          max-width: 380px;
        }
        .kasir-catalog__search-icon {
          position: absolute;
          left: 14px;
          color: #475569;
          font-size: 1rem;
          pointer-events: none;
        }
        .kasir-catalog__search input {
          width: 100%;
          height: 46px;
          padding: 0 78px 0 42px;
          border: 1.5px solid #94a3b8;
          border-radius: 10px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 1rem;
          font-weight: 600;
          transition: background .15s ease, border-color .15s ease, box-shadow .15s ease;
        }
        .kasir-catalog__search input:focus {
          outline: none;
          background: #ffffff;
          border-color: #1d4ed8;
          box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2);
        }
        .kasir-catalog__search input::placeholder {
          color: #64748b;
          font-weight: 500;
        }
        .kasir-catalog__search-clear {
          position: absolute;
          right: 8px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 32px;
          padding: 0 10px;
          border: 1px solid #cbd5e1;
          background: #e2e8f0;
          color: #0f172a;
          border-radius: 8px;
          font-size: 0.8125rem;
          font-weight: 700;
          cursor: pointer;
        }
        .kasir-catalog__search-clear:hover {
          background: #cbd5e1;
        }
        .kasir-catalog__search-shortcut {
          position: absolute;
          right: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 24px;
          height: 24px;
          padding: 0 6px;
          border-radius: 6px;
          background: #e2e8f0;
          border: 1px solid #cbd5e1;
          color: #334155;
          font-size: 0.75rem;
          font-weight: 800;
          font-family: inherit;
          pointer-events: none;
        }

        /* Tab Kategori — satu baris rapi dengan tombol geser kiri/kanan */
        .kasir-catalog__pills-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .kasir-catalog__pills-nav {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1.5px solid #94a3b8;
          border-radius: 10px;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.9rem;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-catalog__pills-nav:hover:not(:disabled) {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .kasir-catalog__pills-nav:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .kasir-catalog__pills {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          flex-wrap: nowrap;
          gap: 8px;
          overflow-x: auto;
          scroll-behavior: smooth;
          scrollbar-width: none;
          padding: 2px 0;
        }
        .kasir-catalog__pills::-webkit-scrollbar {
          display: none;
        }
        .kasir-catalog__pill {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 40px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1.5px solid #cbd5e1;
          background: #f8fafc;
          color: #1e293b;
          font-size: 0.875rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }
        .kasir-catalog__pill:hover {
          background: #eff6ff;
          border-color: #2563eb;
          color: #1d4ed8;
        }
        .kasir-catalog__pill.is-active {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }
        .kasir-catalog__pill-count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 24px;
          height: 22px;
          padding: 0 7px;
          border-radius: 999px;
          background: #e2e8f0;
          color: #1e293b;
          font-size: 0.75rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .kasir-catalog__pill.is-active .kasir-catalog__pill-count {
          background: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }

        /* Isi Katalog */
        .kasir-catalog__body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 18px 20px 26px;
          display: flex;
          flex-direction: column;
          gap: 24px;
          background: #f8fafc;
        }
        .kasir-catalog__section {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .kasir-catalog__section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 8px;
          border-bottom: 2px solid #cbd5e1;
        }
        .kasir-catalog__section-title {
          margin: 0;
          font-size: 1.0625rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: 0.01em;
        }
        .kasir-catalog__section-badge {
          font-size: 0.8125rem;
          font-weight: 700;
          color: #475569;
          font-variant-numeric: tabular-nums;
        }
        .kasir-catalog__grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
          gap: 14px;
        }

        /* Skeleton Loading */
        .kasir-catalog__skeleton {
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 14px;
          overflow: hidden;
        }
        .kasir-catalog__skel-photo {
          height: 92px;
          border-radius: 0;
        }
        .kasir-catalog__skel-body {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 14px;
        }

        /* Empty State */
        .kasir-catalog__state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 280px;
          gap: 10px;
          text-align: center;
          color: #334155;
        }
        .kasir-catalog__state strong {
          font-size: 1.125rem;
          font-weight: 800;
          color: #0f172a;
        }
        .kasir-catalog__empty-icon {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: #e2e8f0;
          color: #334155;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          margin-bottom: 4px;
        }
        .kasir-catalog__empty-desc {
          margin: 0;
          font-size: 0.9375rem;
          color: #475569;
          max-width: 340px;
          line-height: 1.5;
        }
        .kasir-catalog__state-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 10px;
          min-height: 44px;
          padding: 0 20px;
          border: 1.5px solid #1d4ed8;
          border-radius: 10px;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 0.9375rem;
          font-weight: 700;
          cursor: pointer;
        }
        .kasir-catalog__state-btn:hover {
          background: #1e40af;
        }

        /* ── Dark Mode ───────────────────────────────────────── */
        body.dark-mode .kasir-catalog {
          background: #131b2c;
          border-color: #334155;
          box-shadow: 0 12px 32px -16px rgba(0, 0, 0, 0.8);
        }
        body.dark-mode .kasir-catalog.is-kb-pane {
          border-color: #60a5fa;
          box-shadow: 0 0 0 2.5px rgba(96, 165, 250, 0.3), 0 12px 32px -16px rgba(0, 0, 0, 0.8);
        }
        body.dark-mode .kasir-pane-pill {
          background: rgba(37, 99, 235, 0.28);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .kasir-catalog__head {
          background: #131b2c;
          border-bottom-color: #334155;
        }
        body.dark-mode .kasir-step-badge { background: #2563eb; }
        body.dark-mode .kasir-catalog__title { color: #f8fafc; }
        body.dark-mode .kasir-catalog__subtitle { color: #cbd5e1; }
        body.dark-mode .kasir-catalog__search-icon { color: #cbd5e1; }
        body.dark-mode .kasir-catalog__search input {
          background: #0f172a;
          border-color: #475569;
          color: #f8fafc;
        }
        body.dark-mode .kasir-catalog__search input::placeholder { color: #94a3b8; }
        body.dark-mode .kasir-catalog__search input:focus {
          border-color: #60a5fa;
          background: #0f172a;
          box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.25);
        }
        body.dark-mode .kasir-catalog__search-shortcut,
        body.dark-mode .kasir-catalog__search-clear {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-catalog__pills-nav {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .kasir-catalog__pills-nav:hover:not(:disabled) {
          background: #26354d;
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .kasir-catalog__pill {
          background: #1e293b;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-catalog__pill:hover {
          background: #26354d;
          border-color: #60a5fa;
          color: #ffffff;
        }
        body.dark-mode .kasir-catalog__pill.is-active {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .kasir-catalog__pill-count {
          background: #0f172a;
          color: #e2e8f0;
        }
        body.dark-mode .kasir-catalog__pill.is-active .kasir-catalog__pill-count {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
        }
        body.dark-mode .kasir-catalog__body { background: #0f172a; }
        body.dark-mode .kasir-catalog__section-header { border-bottom-color: #334155; }
        body.dark-mode .kasir-catalog__section-title { color: #f1f5f9; }
        body.dark-mode .kasir-catalog__section-badge { color: #cbd5e1; }
        body.dark-mode .kasir-catalog__skeleton {
          background: #1e293b;
          border-color: #334155;
        }
        body.dark-mode .kasir-catalog__state strong { color: #f8fafc; }
        body.dark-mode .kasir-catalog__empty-icon {
          background: #1e293b;
          color: #cbd5e1;
        }
        body.dark-mode .kasir-catalog__empty-desc { color: #cbd5e1; }

        @media (max-width: 575.98px) {
          .kasir-catalog__head { padding: 14px; }
          .kasir-catalog__body { padding: 14px; }
          .kasir-catalog__grid {
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 10px;
          }
          .kasir-catalog__search { max-width: none; width: 100%; }
        }
      `}</style>
    </section>
  );
};

export default OrderPackageGrid;
