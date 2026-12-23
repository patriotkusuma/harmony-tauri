import React, { useEffect, useState, useRef } from "react";
import { Modal, ModalHeader, ModalBody, Input } from "reactstrap";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { useOrder } from "hooks/useOrder";

const OrderScannerModal = () => {
  const { isScannerModalOpen, toggleScannerModal, pickupByBarcode } = useOrder();
  const [manualCode, setManualCode] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const scannerRef = useRef(null);

  useEffect(() => {
    if (isScannerModalOpen) {
      const timer = setTimeout(() => {
        try {
          const scanner = new Html5QrcodeScanner("reader", {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            formatsToSupport: [
              Html5QrcodeSupportedFormats.QR_CODE,
              Html5QrcodeSupportedFormats.CODE_128,
              Html5QrcodeSupportedFormats.CODE_39,
            ],
            rememberLastUsedCamera: true,
            aspectRatio: 1.333334,
          });

          scanner.render(onScanSuccess, () => {});
          scannerRef.current = scanner;
        } catch (err) {
          console.error("Scanner initialization failed", err);
        }
      }, 500);
      return () => {
        clearTimeout(timer);
        if (scannerRef.current) {
          scannerRef.current.clear().catch(() => {});
          scannerRef.current = null;
        }
      };
    }
  }, [isScannerModalOpen]);

  const onScanSuccess = async (decodedText) => {
    if (isProcessing) return;
    setIsProcessing(true);
    await pickupByBarcode(decodedText);
    setTimeout(() => setIsProcessing(false), 3000);
  };

  const handleManualSubmit = async () => {
    if (!manualCode.trim() || isProcessing) return;
    setIsProcessing(true);
    await pickupByBarcode(manualCode.trim());
    setManualCode("");
    setIsProcessing(false);
  };

  return (
    <Modal
      isOpen={isScannerModalOpen}
      toggle={toggleScannerModal}
      centered
      size="md"
      contentClassName="rw-scan-modal"
    >
      <ModalHeader toggle={toggleScannerModal} className="rw-scan__head">
        <div>
          <h3 className="rw-scan__title">
            <i className="fas fa-barcode me-2" aria-hidden="true" />
            Scan Ambil Cucian
          </h3>
          <p className="rw-scan__sub">
            Arahkan barcode atau QR pada nota ke kamera, atau ketik kode secara manual.
          </p>
        </div>
      </ModalHeader>

      <ModalBody className="rw-scan__body">
        <div className="rw-scan__viewer">
          <div id="reader" style={{ width: "100%", border: "none" }} />
          {isProcessing && (
            <div className="rw-scan__loading">
              <div className="spinner-border text-light mb-2" role="status" />
              <span>Memproses pengambilan...</span>
            </div>
          )}
        </div>

        <div className="rw-scan__manual">
          <label htmlFor="manual-pickup-input" className="rw-scan__label">
            Input Kode Nota Manual
          </label>
          <div className="rw-scan__input-row">
            <Input
              id="manual-pickup-input"
              placeholder="Contoh: HRMN-1797915370"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()}
              className="rw-scan__input"
              disabled={isProcessing}
              autoFocus
            />
            <button
              type="button"
              className="rw-scan__submit"
              onClick={handleManualSubmit}
              disabled={isProcessing || !manualCode.trim()}
            >
              Proses Ambil
            </button>
          </div>
        </div>

        <p className="rw-scan__hint">
          <i className="fas fa-info-circle me-1" aria-hidden="true" />
          Pastikan ruangan cukup terang agar barcode cepat terbaca.
        </p>
      </ModalBody>

      <style>{`
        .rw-scan-modal {
          border: 0 !important;
          border-radius: 16px !important;
          overflow: hidden;
          box-shadow: 0 24px 60px -16px rgba(15, 23, 42, 0.45) !important;
        }
        .rw-scan__head {
          padding: 16px 20px !important;
          border-bottom: 1.5px solid #cbd5e1 !important;
          background: #ffffff;
        }
        .rw-scan__title {
          margin: 0;
          font-size: 1.1875rem;
          font-weight: 800;
          color: #0f172a;
        }
        .rw-scan__title i { color: #1d4ed8; }
        .rw-scan__sub {
          margin: 3px 0 0;
          font-size: 0.875rem;
          font-weight: 500;
          color: #475569;
        }
        .rw-scan__body {
          padding: 18px 20px !important;
          background: #f1f5f9;
        }
        .rw-scan__viewer {
          position: relative;
          min-height: 280px;
          background: #0f172a;
          border-radius: 12px;
          overflow: hidden;
        }
        .rw-scan__loading {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(15, 23, 42, 0.82);
          color: #ffffff;
          font-size: 0.9375rem;
          font-weight: 700;
          z-index: 10;
        }
        .rw-scan__manual {
          margin-top: 16px;
          padding: 14px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
        }
        .rw-scan__label {
          display: block;
          margin-bottom: 8px;
          font-size: 0.875rem;
          font-weight: 800;
          color: #0f172a;
        }
        .rw-scan__input-row {
          display: flex;
          gap: 8px;
        }
        .rw-scan__input {
          height: 46px !important;
          border: 1.5px solid #64748b !important;
          border-radius: 10px !important;
          font-size: 0.9375rem !important;
          font-weight: 700 !important;
          color: #0f172a !important;
          background: #f8fafc !important;
        }
        .rw-scan__submit {
          height: 46px;
          padding: 0 18px;
          border: 0;
          border-radius: 10px;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 0.9375rem;
          font-weight: 800;
          white-space: nowrap;
          cursor: pointer;
        }
        .rw-scan__submit:disabled {
          background: #cbd5e1;
          color: #475569;
          cursor: not-allowed;
        }
        .rw-scan__hint {
          margin: 12px 0 0;
          text-align: center;
          font-size: 0.8125rem;
          font-weight: 600;
          color: #475569;
        }
        #reader { border: none !important; color: #f8fafc; }
        #reader video { border-radius: 8px; object-fit: cover !important; }
        #reader__dashboard_section_csr button {
          background: #1d4ed8 !important;
          border: none !important;
          border-radius: 10px !important;
          padding: 10px 20px !important;
          color: #ffffff !important;
          font-size: 0.9375rem !important;
          font-weight: 700 !important;
          margin-top: 10px !important;
        }
        #reader__dashboard_section_swaplink {
          color: #93c5fd !important;
          font-size: 0.8125rem !important;
          text-decoration: none !important;
        }
        #reader__camera_selection {
          padding: 6px 10px !important;
          border-radius: 8px !important;
          border: 1.5px solid #94a3b8 !important;
          font-size: 0.875rem !important;
        }

        body.dark-mode .rw-scan__head {
          background: #131b2c;
          border-bottom-color: #334155 !important;
        }
        body.dark-mode .rw-scan__title,
        body.dark-mode .rw-scan__label { color: #f8fafc; }
        body.dark-mode .rw-scan__sub,
        body.dark-mode .rw-scan__hint { color: #cbd5e1; }
        body.dark-mode .rw-scan__body { background: #0f172a; }
        body.dark-mode .rw-scan__manual { background: #1e293b; border-color: #475569; }
        body.dark-mode .rw-scan__input {
          background: #0f172a !important;
          border-color: #475569 !important;
          color: #f8fafc !important;
        }
      `}</style>
    </Modal>
  );
};

export default OrderScannerModal;
