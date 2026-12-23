import React, { useEffect, useRef } from 'react';
import dayjs from 'dayjs';
import EmptyState from 'components/molecules/EmptyState';

const statusClass = (status) => {
  const s = String(status || '').trim().toLowerCase();
  if (s.includes('cuci') || s.includes('proses')) return 'rfid-status-badge--cuci';
  if (s.includes('setrika')) return 'rfid-status-badge--setrika';
  if (s.includes('selesai')) return 'rfid-status-badge--selesai';
  if (s.includes('ambil')) return 'rfid-status-badge--diambil';
  if (s.includes('batal')) return 'rfid-status-badge--batal';
  return '';
};

const OrderListSection = ({
  activeMode,
  setActiveMode,
  searchQuery,
  setSearchQuery,
  onlyUnlinked,
  setOnlyUnlinked,
  orders,
  linkedOrders,
  visibleAttachOrders,
  visibleLinkedOrders,
  linkedByOrderId,
  selectedOrder,
  setSelectedOrder,
  loading,
  isSubmitting,
  fetchUnlinkedOrders,
  handleDetach,
  activeUID,
  clearUID,
  searchInputRef,
}) => {
  const rowRefs = useRef(new Map());

  // Auto-scroll highlighted/selected row into view
  useEffect(() => {
    const key =
      activeMode === 'detach' && activeUID
        ? visibleLinkedOrders.find((o) => String(o.rfid_code || '').trim() === activeUID)?.order_id
        : selectedOrder?.id || selectedOrder?.order_id;
    if (key == null) return;
    const node = rowRefs.current.get(String(key));
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeMode, activeUID, selectedOrder, visibleLinkedOrders]);

  const switchMode = (mode) => {
    if (mode === activeMode) return;
    setActiveMode(mode);
    setSearchQuery('');
    clearUID();
  };

  const unlinkedCount = orders.filter((o) => !linkedByOrderId.has(Number(o.id))).length;
  const shownList = activeMode === 'attach' ? visibleAttachOrders : visibleLinkedOrders;

  return (
    <section className="rfid-panel" aria-label="Daftar Pesanan RFID">
      <div className="rfid-list__top">
        {/* Segmented Mode Tabs */}
        <div className="rfid-mode-tabs" role="tablist" aria-label="Mode operasional RFID">
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'attach'}
            className={`rfid-mode-tab rfid-mode-tab--attach ${activeMode === 'attach' ? 'is-active' : ''}`}
            onClick={() => switchMode('attach')}
          >
            <i className="fas fa-link" aria-hidden="true" />
            <span>Pasang RFID</span>
            <span className="rfid-mode-count">{unlinkedCount}</span>
            <kbd className="rfid-kbd">1</kbd>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'detach'}
            className={`rfid-mode-tab rfid-mode-tab--detach ${activeMode === 'detach' ? 'is-active' : ''}`}
            onClick={() => switchMode('detach')}
          >
            <i className="fas fa-unlink" aria-hidden="true" />
            <span>Lepas RFID</span>
            <span className="rfid-mode-count">{linkedOrders.length}</span>
            <kbd className="rfid-kbd">2</kbd>
          </button>
        </div>

        {/* Search & Quick Filter */}
        <div className="rfid-toolbar">
          <div className="rfid-search">
            <i className="fas fa-search rfid-search__icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              className="rfid-search__input"
              placeholder={
                activeMode === 'attach'
                  ? 'Cari kode nota, nama pelanggan, atau no. HP...'
                  : 'Cari kode nota, nama, HP, atau UID kartu...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && activeMode === 'attach') {
                  fetchUnlinkedOrders(searchQuery);
                } else if (e.key === 'Escape') {
                  e.currentTarget.blur();
                }
              }}
            />
            <div className="rfid-search__right">
              {searchQuery && (
                <button
                  type="button"
                  className="rfid-search__clear"
                  onClick={() => {
                    setSearchQuery('');
                    if (activeMode === 'attach') fetchUnlinkedOrders('');
                  }}
                  aria-label="Hapus pencarian"
                >
                  <i className="fas fa-times" aria-hidden="true" />
                </button>
              )}
              <kbd className="rfid-kbd">/</kbd>
            </div>
          </div>

          {activeMode === 'attach' && (
            <>
              <div className="rfid-filter-pills" role="group" aria-label="Filter status RFID">
                <button
                  type="button"
                  className={`rfid-pill ${onlyUnlinked ? 'is-active' : ''}`}
                  onClick={() => setOnlyUnlinked(true)}
                >
                  Belum Ber-RFID ({unlinkedCount})
                </button>
                <button
                  type="button"
                  className={`rfid-pill ${!onlyUnlinked ? 'is-active' : ''}`}
                  onClick={() => setOnlyUnlinked(false)}
                >
                  Semua ({orders.length})
                </button>
              </div>
              <button
                type="button"
                className="rfid-search-btn"
                onClick={() => fetchUnlinkedOrders(searchQuery)}
              >
                <i className="fas fa-search me-1" aria-hidden="true" /> Cari
              </button>
            </>
          )}
        </div>
      </div>

      <div className="rfid-list__meta">
        <span>
          {activeMode === 'attach'
            ? `Menampilkan ${shownList.length} pesanan · Klik baris untuk memilih`
            : `Menampilkan ${shownList.length} kartu terhubung · Tap kartu untuk langsung menyorot`}
        </span>
        {activeMode === 'detach' && activeUID && (
          <span className="rfid-tag-badge rfid-tag-badge--match">
            <i className="fas fa-tag" aria-hidden="true" /> Filter tap: {activeUID}
          </span>
        )}
      </div>

      <div className="rfid-list__scroll">
        {loading ? (
          Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="rfid-skel-row" aria-hidden="true">
              <div className="ui-skeleton" style={{ width: '38%', height: '0.9rem' }} />
              <div className="ui-skeleton" style={{ width: '62%', height: '0.8rem' }} />
            </div>
          ))
        ) : shownList.length === 0 ? (
          <EmptyState
            compact
            bordered
            icon={activeMode === 'attach' ? 'fas fa-box-open' : 'fas fa-unlink'}
            title={
              activeMode === 'attach'
                ? 'Tidak ada pesanan yang cocok'
                : 'Belum ada kartu RFID yang terhubung'
            }
            description={
              searchQuery
                ? `Tidak ditemukan hasil untuk "${searchQuery}".`
                : activeMode === 'attach' && onlyUnlinked
                  ? 'Semua pesanan di daftar sudah memiliki kartu RFID. Coba tab "Semua" atau muat ulang.'
                  : 'Kartu RFID yang sedang terpasang pada keranjang akan tampil di sini.'
            }
            actionLabel={searchQuery ? 'Reset Pencarian' : activeMode === 'attach' && onlyUnlinked ? 'Lihat Semua Pesanan' : ''}
            onAction={
              searchQuery
                ? () => {
                    setSearchQuery('');
                    if (activeMode === 'attach') fetchUnlinkedOrders('');
                  }
                : activeMode === 'attach' && onlyUnlinked
                  ? () => setOnlyUnlinked(false)
                  : null
            }
          />
        ) : activeMode === 'attach' ? (
          visibleAttachOrders.map((order) => {
            const linked = linkedByOrderId.get(Number(order.id));
            const isSelected = selectedOrder?.id === order.id;
            const orderDate = order.tanggal_pesan || order.created_at;
            return (
              <div
                key={order.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(String(order.id), el);
                  else rowRefs.current.delete(String(order.id));
                }}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedOrder(order)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedOrder(order);
                  }
                }}
                className={`rfid-row ${isSelected ? 'is-selected' : ''} ${linked ? 'is-linked' : ''}`}
              >
                <div className="rfid-row__main">
                  <div className="rfid-row__top">
                    <span className="rfid-row__code">{order.kode_pesan}</span>
                    {order.status && (
                      <span className={`rfid-status-badge ${statusClass(order.status)}`}>
                        {order.status}
                      </span>
                    )}
                    {linked && (
                      <span className="rfid-tag-badge rfid-tag-badge--warn">
                        <i className="fas fa-tag" aria-hidden="true" /> Sudah: {linked.rfid_code}
                      </span>
                    )}
                  </div>
                  <p className="rfid-row__customer">{order.customer?.nama || 'Pelanggan'}</p>
                  <div className="rfid-row__sub">
                    {order.customer?.telpon && (
                      <span>
                        <i className="fab fa-whatsapp me-1" aria-hidden="true" />
                        {order.customer.telpon}
                      </span>
                    )}
                    {orderDate && (
                      <span>
                        <i className="far fa-clock me-1" aria-hidden="true" />
                        {dayjs(orderDate).format('DD MMM, HH:mm')}
                      </span>
                    )}
                    {order.status_pembayaran && <span>{order.status_pembayaran}</span>}
                  </div>
                  {order.keterangan && (
                    <div className="rfid-row__note" title={order.keterangan}>
                      <i className="far fa-sticky-note me-1" aria-hidden="true" />
                      {order.keterangan}
                    </div>
                  )}
                </div>
                <div className="rfid-row__action">
                  <span className="rfid-select-btn">
                    <i className={isSelected ? 'fas fa-check' : 'fas fa-hand-pointer'} aria-hidden="true" />
                    <span>{isSelected ? 'Dipilih' : 'Pilih'}</span>
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          visibleLinkedOrders.map((order) => {
            const isMatched = activeUID && String(order.rfid_code || '').trim() === activeUID;
            const isSelected = selectedOrder?.order_id === order.order_id;
            return (
              <div
                key={order.order_id}
                ref={(el) => {
                  if (el) rowRefs.current.set(String(order.order_id), el);
                  else rowRefs.current.delete(String(order.order_id));
                }}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedOrder(order)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedOrder(order);
                  }
                }}
                className={`rfid-row is-linked ${isMatched ? 'is-matched' : ''} ${isSelected && !isMatched ? 'is-selected' : ''}`}
              >
                <div className="rfid-row__main">
                  <div className="rfid-row__top">
                    <span className="rfid-row__code">{order.order_code}</span>
                    <span className={`rfid-tag-badge ${isMatched ? 'rfid-tag-badge--match' : ''}`}>
                      <i className="fas fa-tag" aria-hidden="true" />
                      {order.rfid_code}
                    </span>
                    {isMatched && <span className="rfid-tag-badge rfid-tag-badge--match">Kartu Cocok!</span>}
                  </div>
                  <p className="rfid-row__customer">{order.customer_name || 'Pelanggan'}</p>
                  <div className="rfid-row__sub">
                    {order.customer_phone && (
                      <span>
                        <i className="fab fa-whatsapp me-1" aria-hidden="true" />
                        {order.customer_phone}
                      </span>
                    )}
                    {order.rfid_attached_at && (
                      <span>
                        <i className="fas fa-link me-1" aria-hidden="true" />
                        Dipasang {dayjs(order.rfid_attached_at).format('DD MMM, HH:mm')}
                      </span>
                    )}
                  </div>
                  {order.order_note && (
                    <div className="rfid-row__note" title={order.order_note}>
                      <i className="far fa-sticky-note me-1" aria-hidden="true" />
                      {order.order_note}
                    </div>
                  )}
                </div>
                <div className="rfid-row__action">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    className="rfid-detach-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDetach(order);
                    }}
                  >
                    <i className="fas fa-unlink" aria-hidden="true" />
                    <span>Lepas</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

export default OrderListSection;
