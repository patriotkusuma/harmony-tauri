import React from "react";
import { Row, Col } from "reactstrap";
import { useNavigate } from "react-router-dom";
import OrderCard from "components/molecules/OrderCard";
import EmptyState from "components/molecules/EmptyState";
import { useOrder } from "hooks/useOrder";
import { useOrderStore } from "store/orderStore";

const OrderGridView = ({ activeIndex = -1, onSelectIndex }) => {
  const navigate = useNavigate();
  const resetFilters = useOrderStore((state) => state.resetFilters);
  const {
    pesanan,
    isLoading,
    toggleDetailModal,
    printName,
    printStrukFinal,
    printStrukCustomer,
    sendInvoice,
    sendNotification,
    sendingWaKeys,
    updateStatus,
    toggleInvoicePreviewModal,
  } = useOrder();

  const rows = Array.isArray(pesanan?.data) ? pesanan.data : [];

  if (isLoading) {
    return (
      <Row className="g-3" aria-busy="true" aria-label="Memuat kartu transaksi">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Col key={idx} xs="12" md="6" xl="4">
            <div className="rw-card-skel">
              <div className="ui-skeleton" style={{ height: 22, width: "55%" }} />
              <div className="ui-skeleton" style={{ height: 18, width: "75%", marginTop: 14 }} />
              <div className="ui-skeleton" style={{ height: 14, width: "50%", marginTop: 8 }} />
              <div className="ui-skeleton" style={{ height: 42, width: "100%", marginTop: 18 }} />
            </div>
          </Col>
        ))}
        <style>{`
          .rw-card-skel {
            padding: 18px;
            background: #ffffff;
            border: 1.5px solid #cbd5e1;
            border-radius: 14px;
          }
          body.dark-mode .rw-card-skel {
            background: #131b2c;
            border-color: #334155;
          }
        `}</style>
      </Row>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rw-grid-empty">
        <EmptyState
          icon="fas fa-receipt"
          title="Tidak ada transaksi ditemukan"
          description="Coba ubah kata kunci pencarian, status, atau rentang tanggal."
          actionLabel="Reset Filter"
          onAction={resetFilters}
        />
        <style>{`
          .rw-grid-empty {
            background: #ffffff;
            border: 1.5px solid #cbd5e1;
            border-radius: 14px;
          }
          body.dark-mode .rw-grid-empty {
            background: #131b2c;
            border-color: #334155;
          }
        `}</style>
      </div>
    );
  }

  return (
    <Row className="g-3">
      {rows.map((pesan, index) => (
        <Col key={pesan.kode_pesan || pesan.id || index} xs="12" md="6" xl="4">
          <OrderCard
            pesan={pesan}
            isActive={activeIndex === index}
            onClick={() => {
              onSelectIndex?.(index);
              toggleDetailModal(pesan);
            }}
            onPrintName={() => printName(pesan)}
            onPrintStrukFinal={() => printStrukFinal(pesan)}
            onPrintStrukCustomer={() => printStrukCustomer(pesan)}
            onSendInvoice={() => sendInvoice(pesan.kode_pesan)}
            onSendNotification={() => sendNotification(pesan.kode_pesan)}
            isSendingInvoice={Boolean(sendingWaKeys?.[`${pesan.kode_pesan}:invoice`])}
            isSendingNotif={Boolean(sendingWaKeys?.[`${pesan.kode_pesan}:notif`])}
            onUpdateStatus={updateStatus}
            onGoToDetail={() => navigate(`/admin/riwayat/${pesan.kode_pesan}`)}
            onPreviewInvoice={() => toggleInvoicePreviewModal(pesan)}
          />
        </Col>
      ))}
    </Row>
  );
};

export default OrderGridView;
