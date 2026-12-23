import React from "react";
import { Modal } from "reactstrap";

const ShortcutHelpModal = ({ isOpen, toggle, title = "Pintasan Keyboard", groups = [] }) => {
  return (
    <Modal
      centered
      size="md"
      isOpen={isOpen}
      toggle={toggle}
      contentClassName="kb-help-modal"
    >
      <div className="kb-help">
        <header className="kb-help__head">
          <div className="kb-help__title-wrap">
            <span className="kb-help__icon" aria-hidden="true">
              <i className="fas fa-keyboard" />
            </span>
            <div>
              <h4 className="kb-help__title">{title}</h4>
              <p className="kb-help__sub">Tekan <kbd>?</kbd> kapan saja untuk membuka/menutup panduan ini.</p>
            </div>
          </div>
          <button
            type="button"
            className="kb-help__close"
            onClick={toggle}
            aria-label="Tutup panduan pintasan"
          >
            <i className="fas fa-times" aria-hidden="true" />
          </button>
        </header>

        <div className="kb-help__body">
          {groups.map((group) => (
            <section key={group.title} className="kb-help__group">
              <h5 className="kb-help__group-title">{group.title}</h5>
              <div className="kb-help__list">
                {group.items.map((item) => (
                  <div key={`${group.title}-${item.label}`} className="kb-help__row">
                    <span className="kb-help__label">{item.label}</span>
                    <span className="kb-help__keys">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          {idx > 0 && <span className="kb-help__sep">/</span>}
                          <kbd>{k}</kbd>
                        </React.Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <style>{`
        .kb-help-modal {
          border: 0 !important;
          border-radius: 14px !important;
          overflow: hidden;
          box-shadow: 0 24px 56px -16px rgba(15, 23, 42, 0.42) !important;
        }
        .kb-help {
          background: #ffffff;
          color: #0f172a;
        }
        .kb-help__head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 18px;
          border-bottom: 1.5px solid #cbd5e1;
          background: #f8fafc;
        }
        .kb-help__title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .kb-help__icon {
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #1d4ed8;
          color: #ffffff;
          font-size: 0.95rem;
        }
        .kb-help__title {
          margin: 0;
          font-size: 1rem;
          font-weight: 800;
          color: #0f172a;
          line-height: 1.25;
        }
        .kb-help__sub {
          margin: 2px 0 0;
          font-size: 0.76rem;
          font-weight: 600;
          color: #475569;
        }
        .kb-help__close {
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          border: 1.5px solid #cbd5e1;
          border-radius: 8px;
          background: #ffffff;
          color: #334155;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .kb-help__close:hover {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .kb-help__body {
          padding: 14px 18px 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-height: 72vh;
          overflow-y: auto;
        }
        .kb-help__group-title {
          margin: 0 0 6px;
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #475569;
        }
        .kb-help__list {
          display: flex;
          flex-direction: column;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          overflow: hidden;
        }
        .kb-help__row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 7px 11px;
          font-size: 0.8rem;
          font-weight: 600;
          color: #1e293b;
          background: #ffffff;
        }
        .kb-help__row + .kb-help__row {
          border-top: 1px solid #e2e8f0;
        }
        .kb-help__keys {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
        .kb-help__sep {
          font-size: 0.72rem;
          color: #64748b;
        }
        .kb-help kbd {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 22px;
          padding: 2px 6px;
          border-radius: 5px;
          background: #f1f5f9;
          border: 1px solid #94a3b8;
          color: #0f172a;
          font-size: 0.72rem;
          font-weight: 800;
          font-family: inherit;
          line-height: 1.2;
          box-shadow: 0 1px 0 #cbd5e1;
        }

        body.dark-mode .kb-help { background: #131b2c; color: #f1f5f9; }
        body.dark-mode .kb-help__head { background: #0f172a; border-bottom-color: #334155; }
        body.dark-mode .kb-help__title { color: #f8fafc; }
        body.dark-mode .kb-help__sub,
        body.dark-mode .kb-help__group-title { color: #cbd5e1; }
        body.dark-mode .kb-help__close {
          background: #1e293b;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .kb-help__list { border-color: #334155; }
        body.dark-mode .kb-help__row { background: #1e293b; color: #f1f5f9; }
        body.dark-mode .kb-help__row + .kb-help__row { border-top-color: #334155; }
        body.dark-mode .kb-help kbd {
          background: #0f172a;
          border-color: #64748b;
          color: #f8fafc;
          box-shadow: 0 1px 0 #334155;
        }
      `}</style>
    </Modal>
  );
};

export default ShortcutHelpModal;
