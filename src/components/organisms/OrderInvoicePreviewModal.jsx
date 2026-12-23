import React, { useRef } from "react";
import { Modal, ModalBody, ModalFooter, Row, Col } from "reactstrap";
import dayjs from "dayjs";
import QRCode from "react-qr-code";
import RupiahFormater from "utils/RupiahFormater";
import { ringkasanStruk, qrValueStruk } from "utils/struk";
import { useOrder } from "hooks/useOrder";

const OrderInvoicePreviewModal = () => {
  const {
    isInvoicePreviewOpen,
    toggleInvoicePreviewModal,
    selectedOrder,
    printStrukCustomer,
  } = useOrder();

  const componentRef = useRef();

  if (!selectedOrder) return null;

  const publicLink = `https://harmonylaundry.my.id/display/order/${selectedOrder.kode_pesan}`;
  const { subTotal, pembulatan, total } = ringkasanStruk(selectedOrder);
  const qrValue = qrValueStruk(selectedOrder);
  const details = Array.isArray(selectedOrder.detail_pesanans)
    ? selectedOrder.detail_pesanans
    : [];

  return (
    <Modal
      centered
      isOpen={isInvoicePreviewOpen}
      toggle={() => toggleInvoicePreviewModal(null)}
      size="md"
      contentClassName="rw-nota-modal"
    >
      <div className="rw-nota__head">
        <div>
          <h4>Pratinjau Nota</h4>
          <p>Tampilan sama dengan hasil cetak struk customer.</p>
        </div>
        <button
          type="button"
          className="rw-nota__close"
          onClick={() => toggleInvoicePreviewModal(null)}
          aria-label="Tutup pratinjau nota"
        >
          <i className="fas fa-times" aria-hidden="true" />
          <span>Tutup</span>
        </button>
      </div>

      <ModalBody className="rw-nota__body">
        <div
          className="receipt-preview shadow-sm mx-auto p-4"
          ref={componentRef}
          style={{ maxWidth: "400px", fontFamily: "'Courier New', Courier, monospace" }}
        >
          <div className="text-center mb-3">
            <h3 className="mb-0 fw-bold">HARMONY LAUNDRY</h3>
            <p className="mb-0" style={{ fontSize: "0.875rem" }}>
              {selectedOrder.outlet?.nama || "Outlet Utama"}
            </p>
            <p className="mb-0" style={{ fontSize: "0.8125rem" }}>
              {selectedOrder.outlet?.alamat || "Kebumen, Jawa Tengah"}
            </p>
            <div className="my-2 border-top border-bottom py-1" style={{ borderStyle: "dashed" }}>
              <span className="fw-bold" style={{ fontSize: "0.875rem" }}>
                NOTA: {selectedOrder.kode_pesan}
              </span>
            </div>
          </div>

          <div className="mb-3" style={{ fontSize: "0.8125rem" }}>
            <Row className="mb-1">
              <Col xs="4">Pelanggan</Col>
              <Col xs="8">: <span className="fw-bold">{selectedOrder.customer?.nama || "—"}</span></Col>
            </Row>
            <Row className="mb-1">
              <Col xs="4">Telepon</Col>
              <Col xs="8">: {selectedOrder.customer?.telpon || "—"}</Col>
            </Row>
            <Row className="mb-1">
              <Col xs="4">Tanggal</Col>
              <Col xs="8">: {dayjs(selectedOrder.tanggal_pesan).format("DD/MM/YY HH:mm")}</Col>
            </Row>
            <Row>
              <Col xs="4">Status</Col>
              <Col xs="8">: <span className="fw-bold">{selectedOrder.status_pembayaran}</span></Col>
            </Row>
          </div>

          <div className="border-top mb-2" style={{ borderStyle: "dashed" }} />

          <div className="receipt-items mb-3" style={{ fontSize: "0.875rem" }}>
            {details.map((d, i) => (
              <div key={i} className="mb-2">
                <div className="d-flex justify-content-between fw-bold">
                  <span>{d.jenis_cuci?.nama || "Layanan"}</span>
                  <span><RupiahFormater value={d.total_harga} /></span>
                </div>
                <div className="ms-2" style={{ fontSize: "0.8125rem" }}>
                  {d.qty} × <RupiahFormater value={d.harga} />
                </div>
              </div>
            ))}
          </div>

          <div className="border-top mb-2" style={{ borderStyle: "dashed" }} />

          <div className="mb-1" style={{ fontSize: "0.8125rem" }}>
            <div className="d-flex justify-content-between">
              <span>Sub Total</span>
              <span><RupiahFormater value={subTotal} /></span>
            </div>
            <div className="d-flex justify-content-between">
              <span>Pembulatan</span>
              <span><RupiahFormater value={pembulatan} /></span>
            </div>
          </div>

          <div className="border-top mb-2" style={{ borderStyle: "dashed" }} />

          <div className="d-flex justify-content-between h5 fw-bold mb-3">
            <span>TOTAL</span>
            <span><RupiahFormater value={total} /></span>
          </div>

          <div className="text-center mt-4">
            <div className="mb-2 d-flex justify-content-center">
              <div style={{ background: "white", padding: "8px", border: "1px solid #d1d5db" }}>
                <QRCode value={qrValue} size={90} />
              </div>
            </div>
            <p className="fw-bold mb-1" style={{ fontSize: "0.8125rem" }}>{selectedOrder.kode_pesan}</p>
            <p className="mb-1" style={{ fontSize: "0.8125rem" }}>Scan untuk cek pesanan</p>
            <p className="fw-bold mb-0" style={{ fontSize: "0.8125rem" }}>Terima Kasih</p>
          </div>
        </div>
      </ModalBody>

      <ModalFooter className="rw-nota__footer">
        <button
          type="button"
          className="rw-nota__btn"
          onClick={() => window.open(publicLink, "_blank")}
        >
          <i className="fas fa-external-link-alt" aria-hidden="true" />
          <span>Link Publik</span>
        </button>

        <div className="d-flex" style={{ gap: 8 }}>
          <button
            type="button"
            className="rw-nota__btn rw-nota__btn--primary"
            onClick={() => printStrukCustomer(selectedOrder)}
          >
            <i className="fas fa-print" aria-hidden="true" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            className="rw-nota__btn"
            onClick={() => toggleInvoicePreviewModal(null)}
          >
            Tutup
          </button>
        </div>
      </ModalFooter>

      <style>{`
        .rw-nota-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
        }
        .rw-nota__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 16px 20px;
          border-bottom: 1.5px solid #cbd5e1;
          background: #ffffff;
        }
        .rw-nota__head h4 {
          margin: 0;
          font-size: 1.1875rem;
          font-weight: 800;
          color: #0f172a;
        }
        .rw-nota__head p {
          margin: 2px 0 0;
          font-size: 0.875rem;
          color: #475569;
        }
        .rw-nota__close {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 12px;
          border: 1.5px solid #cbd5e1;
          border-radius: 9px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
        }
        .rw-nota__body {
          background: #e2e8f0;
          padding: 18px !important;
        }
        /* Pratinjau struk tetap kertas putih di light & dark mode */
        .receipt-preview {
          background-color: #ffffff !important;
          color: #111827 !important;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
        }
        .receipt-preview,
        .receipt-preview * {
          color: #111827 !important;
        }
        .rw-nota__footer {
          display: flex;
          justify-content: space-between;
          padding: 14px 20px !important;
          border-top: 1.5px solid #cbd5e1 !important;
          background: #ffffff;
        }
        .rw-nota__btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          height: 42px;
          padding: 0 16px;
          border-radius: 10px;
          border: 1.5px solid #94a3b8;
          background: #ffffff;
          color: #0f172a;
          font-size: 0.875rem;
          font-weight: 800;
          cursor: pointer;
        }
        .rw-nota__btn--primary {
          background: #047857;
          border-color: #047857;
          color: #ffffff;
        }
        .rw-nota__btn--primary:hover { background: #065f46; }

        body.dark-mode .rw-nota__head,
        body.dark-mode .rw-nota__footer {
          background: #131b2c;
          border-color: #334155 !important;
        }
        body.dark-mode .rw-nota__head h4 { color: #f8fafc; }
        body.dark-mode .rw-nota__head p { color: #cbd5e1; }
        body.dark-mode .rw-nota__body { background: #0f172a; }
        body.dark-mode .rw-nota__close,
        body.dark-mode .rw-nota__btn {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-nota__btn--primary {
          background: #047857;
          border-color: #047857;
          color: #ffffff;
        }
      `}</style>
    </Modal>
  );
};

export default OrderInvoicePreviewModal;
