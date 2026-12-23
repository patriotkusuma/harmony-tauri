import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal, ModalHeader, ModalBody, ModalFooter,
  Button, Badge, Spinner
} from 'reactstrap';
import { toast } from 'react-toastify';
import axios from 'services/axios-instance';
import { useMQTTRFID } from 'hooks/useMQTTRFID';

/**
 * RFIDAttachLastOrderModal
 *
 * Membuka modal yang:
 *  1. Fetch last order dari server
 *  2. Menampilkan info order (kode, nama pelanggan)
 *  3. Menunggu scan RFID via MQTT → auto-attach ke order itu
 */
const RFIDAttachLastOrderModal = ({ isOpen, toggle }) => {
  const [lastOrder, setLastOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [attachedRFIDs, setAttachedRFIDs] = useState([]);

  useEffect(() => {
    if (!isOpen) {
      setLastOrder(null);
      setAttachedRFIDs([]);
      return;
    }
    const fetchLast = async () => {
      setLoading(true);
      try {
        const res = await axios.get('api/pesanan/last-order');
        setLastOrder(res.data?.data || null);
      } catch (err) {
        toast.error('Gagal mengambil pesanan terakhir');
        toggle();
      } finally {
        setLoading(false);
      }
    };
    fetchLast();
  }, [isOpen]);

  const handleRFIDScan = useCallback(async (uid) => {
    if (!isOpen || !lastOrder || attaching) return;

    if (attachedRFIDs.includes(uid)) {
      toast.warn(`Kartu RFID ${uid} sudah dipasang.`);
      return;
    }

    setAttaching(true);
    try {
      await axios.post('api/rfid/attach', {
        order_id: lastOrder.id,
        rfid_code: uid,
      });
      setAttachedRFIDs(prev => [...prev, uid]);
      toast.success(`RFID ${uid} dipasang ke ${lastOrder.kode_pesan}`);
    } catch (err) {
      toast.error(err.response?.data?.message || `Gagal memasang RFID ${uid}`);
    } finally {
      setAttaching(false);
    }
  }, [isOpen, lastOrder, attaching, attachedRFIDs]);

  const { connected: mqttConnected } = useMQTTRFID({
    enabled: isOpen,
    onUID: handleRFIDScan,
  });

  const customer = lastOrder?.pelanggan || lastOrder?.customer || {};
  const customerName = customer?.nama || lastOrder?.nama || '—';

  return (
    <Modal isOpen={isOpen} toggle={toggle} centered size="md">
      <ModalHeader
        toggle={toggle}
        style={{
          background: '#1e293b',
          color: '#ffffff',
          borderBottom: 'none',
          padding: '18px 22px',
        }}
      >
        <span style={{ fontSize: '1.1875rem', fontWeight: 800 }}>
          <i className="fas fa-id-card me-2" aria-hidden="true" style={{ color: '#4ade80' }} />
          Pasang Kartu RFID
        </span>
        <small style={{ display: 'block', color: '#e2e8f0', fontWeight: 500, fontSize: '0.875rem', marginTop: 4 }}>
          Untuk pesanan terakhir · Tekan ESC untuk tutup
        </small>
      </ModalHeader>

      <ModalBody className="rfid-modal__body" style={{ padding: '22px' }}>
        {loading ? (
          <div className="text-center py-5">
            <Spinner color="primary" style={{ width: 38, height: 38 }} />
            <p className="mt-3 mb-0" style={{ fontSize: '0.9375rem', color: '#334155', fontWeight: 600 }}>
              Mengambil data pesanan terakhir…
            </p>
          </div>
        ) : !lastOrder ? (
          <div className="text-center py-5" style={{ fontSize: '0.9375rem', color: '#475569', fontWeight: 600 }}>
            <i className="fas fa-inbox fa-2x d-block mb-2" aria-hidden="true" />
            Belum ada pesanan terakhir yang ditemukan.
          </div>
        ) : (
          <>
            <div className="rfid-order-card">
              <div className="rfid-order-card__top">
                <span className="rfid-order-card__code">{lastOrder.kode_pesan}</span>
                <Badge color="success" pill style={{ fontSize: '0.8125rem', padding: '5px 12px' }}>
                  {lastOrder.status || 'Baru'}
                </Badge>
              </div>
              <div className="rfid-order-card__meta">
                <span><i className="fas fa-user me-2" aria-hidden="true" />{customerName}</span>
                {lastOrder.telpon && (
                  <span><i className="fas fa-phone me-2" aria-hidden="true" />{lastOrder.telpon}</span>
                )}
                {lastOrder.sub_total && (
                  <span>
                    <i className="fas fa-money-bill-wave me-2" aria-hidden="true" />
                    Rp {parseInt(lastOrder.sub_total, 10).toLocaleString('id-ID')}
                  </span>
                )}
              </div>
            </div>

            <div className={`rfid-scan ${mqttConnected ? 'is-connected' : ''}`}>
              {attaching ? (
                <>
                  <Spinner color="success" style={{ width: 32, height: 32 }} />
                  <p className="mt-3 mb-0 rfid-scan__title">Menyambungkan kartu RFID…</p>
                </>
              ) : (
                <>
                  <div className="rfid-scan__icon" aria-hidden="true">
                    <i className={`fas ${mqttConnected ? 'fa-wifi' : 'fa-exclamation-triangle'}`} />
                  </div>
                  <p className="rfid-scan__title">
                    {mqttConnected
                      ? 'Tempelkan kartu RFID ke alat pembaca'
                      : 'Alat pembaca RFID belum terhubung'}
                  </p>
                  <p className="rfid-scan__hint">
                    {mqttConnected
                      ? 'Kartu akan langsung terpasang otomatis begitu terbaca.'
                      : 'Pastikan alat RFID sudah menyala dan terhubung ke jaringan.'}
                  </p>
                </>
              )}
            </div>

            {attachedRFIDs.length > 0 && (
              <div>
                <p className="rfid-attached__label">
                  Kartu RFID Terpasang ({attachedRFIDs.length})
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {attachedRFIDs.map(rfid => (
                    <div key={rfid} className="rfid-attached__row">
                      <i className="fas fa-check-circle" aria-hidden="true" />
                      <code>{rfid}</code>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </ModalBody>

      <ModalFooter className="rfid-modal__footer" style={{ borderTop: '1.5px solid #cbd5e1', padding: '14px 22px' }}>
        <span className="me-auto" style={{ fontSize: '0.875rem', fontWeight: 700, color: '#334155' }}>
          {attachedRFIDs.length > 0 ? `${attachedRFIDs.length} kartu terpasang` : ''}
        </span>
        <Button
          onClick={toggle}
          style={{
            minHeight: 44,
            padding: '0 22px',
            borderRadius: 10,
            border: '1.5px solid #94a3b8',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '0.9375rem',
            fontWeight: 800,
          }}
        >
          <i className="fas fa-times me-2" aria-hidden="true" />
          Tutup (ESC)
        </Button>
      </ModalFooter>

      <style>{`
        .rfid-order-card {
          background: #f1f5f9;
          border-radius: 12px;
          padding: 16px 18px;
          border: 1.5px solid #cbd5e1;
          margin-bottom: 18px;
        }
        .rfid-order-card__top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }
        .rfid-order-card__code {
          font-weight: 800;
          font-size: 1.125rem;
          color: #0f172a;
          font-variant-numeric: tabular-nums;
        }
        .rfid-order-card__meta {
          font-size: 0.9375rem;
          font-weight: 600;
          color: #334155;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .rfid-scan {
          border-radius: 12px;
          border: 2px dashed #94a3b8;
          padding: 26px 18px;
          text-align: center;
          background: #f8fafc;
          margin-bottom: 14px;
        }
        .rfid-scan.is-connected {
          border-color: #059669;
          background: #ecfdf5;
        }
        .rfid-scan__icon {
          font-size: 2rem;
          color: #64748b;
          margin-bottom: 10px;
        }
        .rfid-scan.is-connected .rfid-scan__icon { color: #047857; }
        .rfid-scan__title {
          font-weight: 800;
          font-size: 1rem;
          color: #334155;
          margin-bottom: 4px;
        }
        .rfid-scan.is-connected .rfid-scan__title { color: #065f46; }
        .rfid-scan__hint {
          font-size: 0.875rem;
          font-weight: 500;
          color: #475569;
          margin: 0;
        }
        .rfid-attached__label {
          font-size: 0.875rem;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 8px;
        }
        .rfid-attached__row {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #ecfdf5;
          border: 1.5px solid #059669;
          border-radius: 9px;
          padding: 10px 14px;
          color: #065f46;
        }
        .rfid-attached__row code {
          font-size: 0.9375rem;
          color: #065f46;
          font-weight: 800;
        }

        body.dark-mode .rfid-modal__body,
        body.dark-mode .rfid-modal__footer { background: #131b2c; border-top-color: #334155 !important; }
        body.dark-mode .rfid-order-card { background: #1e293b; border-color: #475569; }
        body.dark-mode .rfid-order-card__code { color: #f8fafc; }
        body.dark-mode .rfid-order-card__meta { color: #e2e8f0; }
        body.dark-mode .rfid-scan { background: #0f172a; border-color: #64748b; }
        body.dark-mode .rfid-scan.is-connected { background: rgba(4, 120, 87, .22); border-color: #34d399; }
        body.dark-mode .rfid-scan__title { color: #f1f5f9; }
        body.dark-mode .rfid-scan.is-connected .rfid-scan__title { color: #d1fae5; }
        body.dark-mode .rfid-scan__hint { color: #cbd5e1; }
        body.dark-mode .rfid-attached__label { color: #f1f5f9; }
        body.dark-mode .rfid-attached__row { background: rgba(4, 120, 87, .25); border-color: #34d399; color: #d1fae5; }
        body.dark-mode .rfid-attached__row code { color: #d1fae5; }
      `}</style>
    </Modal>
  );
};

export default RFIDAttachLastOrderModal;
