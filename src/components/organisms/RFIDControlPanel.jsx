import React, { useState } from 'react';
import { Input } from 'reactstrap';
import dayjs from 'dayjs';

const RFIDControlPanel = ({
  activeMode,
  activeUID,
  lastScan,
  selectedOrder,
  setSelectedOrder,
  linkedByOrderId,
  matchedLinkedOrder,
  autoAttach,
  setAutoAttach,
  isSubmitting,
  recentActions,
  handleAttach,
  handleDetach,
  clearUID,
  applyManualUID,
}) => {
  const [showManual, setShowManual] = useState(false);
  const [draftUID, setDraftUID] = useState('');

  const isAttach = activeMode === 'attach';
  const selectedAlreadyLinked = isAttach && selectedOrder
    ? linkedByOrderId.get(Number(selectedOrder.id))
    : null;

  const canAttach = isAttach && !!selectedOrder && !!activeUID && !selectedAlreadyLinked && !isSubmitting;
  const detachTarget = !isAttach ? (matchedLinkedOrder || selectedOrder) : null;
  const canDetach = !isAttach && !!detachTarget && !isSubmitting;

  const submitManual = (e) => {
    e.preventDefault();
    if (!draftUID.trim()) return;
    applyManualUID(draftUID);
    setDraftUID('');
    setShowManual(false);
  };

  return (
    <aside className="rfid-panel rfid-panel--sticky" aria-label="Panel Kontrol RFID Reader">
      <div className={`rfid-ctrl__head ${isAttach ? 'rfid-ctrl__head--attach' : 'rfid-ctrl__head--detach'}`}>
        <h2 className="rfid-ctrl__title">
          <i className={`fas ${isAttach ? 'fa-link' : 'fa-unlink'}`} aria-hidden="true" />
          {isAttach ? 'Panel Pasang RFID' : 'Panel Lepas RFID'}
        </h2>
        <span className="rfid-ctrl__step-badge">{isAttach ? '2 Langkah' : 'Tap / Pilih'}</span>
      </div>

      <div className="rfid-ctrl__body">
        {/* Compact Scanner Box */}
        <div className={`rfid-scanner ${activeUID ? 'has-uid' : ''} ${!isAttach ? 'is-detach' : ''}`}>
          <div className="rfid-scanner__icon" aria-hidden="true">
            <i className={`fas ${activeUID ? 'fa-id-card' : 'fa-wifi'}`} />
          </div>
          <div className="rfid-scanner__info">
            <div className="rfid-scanner__label">
              {activeUID ? 'UID Kartu Terbaca' : 'Status Kartu'}
            </div>
            {activeUID ? (
              <div className="rfid-scanner__uid">{activeUID}</div>
            ) : (
              <div className="rfid-scanner__waiting">Menunggu tap kartu pada reader...</div>
            )}
            <div className="rfid-scanner__meta">
              <span>
                {activeUID && lastScan?.receivedAt
                  ? `Pukul ${dayjs(lastScan.receivedAt).format('HH:mm:ss')}`
                  : activeUID
                    ? 'Input manual'
                    : 'Reader aktif otomatis'}
              </span>
              {activeUID ? (
                <button type="button" className="rfid-link-btn" onClick={clearUID}>
                  Reset [Esc]
                </button>
              ) : (
                <button
                  type="button"
                  className="rfid-link-btn rfid-link-btn--muted"
                  onClick={() => setShowManual((v) => !v)}
                >
                  {showManual ? 'Tutup manual' : 'Input manual'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Manual UID Fallback */}
        {showManual && !activeUID && (
          <form className="rfid-manual-box" onSubmit={submitManual}>
            <input
              type="text"
              className="rfid-manual-input"
              placeholder="Ketik UID kartu (mis. E2A419B0)"
              value={draftUID}
              onChange={(e) => setDraftUID(e.target.value)}
              autoFocus
            />
            <button type="submit" className="rfid-search-btn" style={{ height: '36px' }}>
              Pakai
            </button>
          </form>
        )}

        {isAttach ? (
          <>
            {/* Step 1: Target Order */}
            <div className={`rfid-step ${selectedOrder ? (selectedAlreadyLinked ? 'is-warn' : 'is-done') : ''}`}>
              <div className="rfid-step__head">
                <span className="rfid-step__label">
                  <span className="rfid-step__num">1</span>
                  Pesanan Tujuan
                </span>
                {selectedOrder && (
                  <button
                    type="button"
                    className="rfid-link-btn"
                    onClick={() => setSelectedOrder(null)}
                  >
                    Batal pilih
                  </button>
                )}
              </div>
              {selectedOrder ? (
                <>
                  <p className="rfid-step__value">{selectedOrder.kode_pesan}</p>
                  <p className="rfid-step__sub">{selectedOrder.customer?.nama || 'Pelanggan'}</p>
                  {selectedAlreadyLinked && (
                    <p className="rfid-step__sub" style={{ fontWeight: 700 }}>
                      <i className="fas fa-exclamation-triangle me-1" aria-hidden="true" />
                      Sudah memakai kartu {selectedAlreadyLinked.rfid_code}. Lepas dulu di tab Lepas RFID.
                    </p>
                  )}
                </>
              ) : (
                <p className="rfid-step__sub">Klik salah satu pesanan di daftar sebelah kiri.</p>
              )}
            </div>

            {/* Step 2: Card */}
            <div className={`rfid-step ${activeUID ? 'is-done' : ''}`}>
              <div className="rfid-step__head">
                <span className="rfid-step__label">
                  <span className="rfid-step__num">2</span>
                  Kartu RFID
                </span>
              </div>
              <p className="rfid-step__value">{activeUID || 'Belum ada kartu'}</p>
              <p className="rfid-step__sub">
                {activeUID
                  ? 'Kartu siap dihubungkan ke pesanan.'
                  : 'Tempelkan kartu RFID pada alat reader.'}
              </p>
            </div>

            {/* Auto-attach toggle */}
            <label className="rfid-toggle" htmlFor="autoAttachSwitch">
              <div>
                <p className="rfid-toggle__title">Otomatis Pasang (Auto-Attach)</p>
                <p className="rfid-toggle__sub">Langsung terpasang begitu kartu di-tap.</p>
              </div>
              <Input
                type="switch"
                id="autoAttachSwitch"
                checked={autoAttach}
                onChange={(e) => setAutoAttach(e.target.checked)}
                style={{ margin: 0, cursor: 'pointer' }}
              />
            </label>

            <button
              type="button"
              className="rfid-primary-btn rfid-primary-btn--attach"
              disabled={!canAttach}
              onClick={() => handleAttach()}
            >
              {isSubmitting ? (
                <>
                  <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                  <span>Memasang...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-link" aria-hidden="true" />
                  <span>Pasang RFID</span>
                  <kbd className="rfid-kbd">Enter</kbd>
                </>
              )}
            </button>
          </>
        ) : (
          <>
            {/* Detach Preview */}
            <div
              className={`rfid-step ${
                activeUID && !matchedLinkedOrder
                  ? 'is-error'
                  : detachTarget
                    ? 'is-warn'
                    : ''
              }`}
            >
              <div className="rfid-step__head">
                <span className="rfid-step__label">
                  <i className="fas fa-tag" aria-hidden="true" />
                  Target Pelepasan
                </span>
                {selectedOrder && (
                  <button
                    type="button"
                    className="rfid-link-btn"
                    onClick={() => setSelectedOrder(null)}
                  >
                    Batal pilih
                  </button>
                )}
              </div>

              {activeUID && !matchedLinkedOrder ? (
                <>
                  <p className="rfid-step__value">Kartu tidak terhubung</p>
                  <p className="rfid-step__sub">
                    UID <strong>{activeUID}</strong> tidak terdaftar pada pesanan aktif mana pun.
                  </p>
                </>
              ) : detachTarget ? (
                <>
                  <p className="rfid-step__value">
                    {detachTarget.order_code || detachTarget.kode_pesan}
                  </p>
                  <p className="rfid-step__sub">
                    {detachTarget.customer_name || detachTarget.customer?.nama || 'Pelanggan'} · Tag{' '}
                    <strong>{detachTarget.rfid_code}</strong>
                  </p>
                </>
              ) : (
                <p className="rfid-step__sub">
                  Tap kartu RFID di reader atau klik salah satu baris pesanan terhubung di sebelah kiri.
                </p>
              )}
            </div>

            <button
              type="button"
              className="rfid-primary-btn rfid-primary-btn--detach"
              disabled={!canDetach}
              onClick={() => handleDetach(detachTarget)}
            >
              {isSubmitting ? (
                <>
                  <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                  <span>Melepas...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-unlink" aria-hidden="true" />
                  <span>Lepas Kartu RFID</span>
                  <kbd className="rfid-kbd">Enter</kbd>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Recent Activity Log */}
      {recentActions.length > 0 && (
        <div className="rfid-recent">
          <p className="rfid-recent__title">Aktivitas Sesi Ini</p>
          <div className="rfid-recent__list">
            {recentActions.map((act) => (
              <div key={act.id} className="rfid-recent__item">
                <span className="rfid-recent__time">{dayjs(act.at).format('HH:mm:ss')}</span>
                <span
                  className={`rfid-recent__type ${
                    act.type === 'attach' ? 'rfid-recent__type--attach' : 'rfid-recent__type--detach'
                  }`}
                >
                  {act.type === 'attach' ? 'Pasang' : 'Lepas'}
                </span>
                <span className="rfid-recent__text" title={`${act.rfidCode} ↔ ${act.orderCode}`}>
                  {act.orderCode} · {act.rfidCode}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};

export default RFIDControlPanel;
