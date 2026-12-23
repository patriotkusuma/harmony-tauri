import React from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  CardHeader,
  Button,
  Badge,
  Table,
  Input,
} from 'reactstrap';
import dayjs from 'dayjs';
import { getStatusBadge } from 'components/organisms/cashier_audit/ShiftAuditDetailModal';

const formatRupiah = (num) => `Rp ${(Number(num) || 0).toLocaleString('id-ID')}`;

const HistorySkeletonRows = () => (
  <>
    {[1, 2, 3, 4].map((row) => (
      <tr key={row} aria-busy="true">
        <td>
          <div className="placeholder-glow">
            <span className="placeholder col-8 mb-1" />
            <span className="placeholder col-6" />
          </div>
        </td>
        <td>
          <div className="placeholder-glow">
            <span className="placeholder col-7 mb-1" />
            <span className="placeholder col-9" />
          </div>
        </td>
        <td className="text-end">
          <span className="placeholder col-6" />
        </td>
        <td className="text-end">
          <span className="placeholder col-6" />
        </td>
        <td className="text-end">
          <span className="placeholder col-6" />
        </td>
        <td className="text-end">
          <span className="placeholder col-5" />
        </td>
        <td className="text-center">
          <span className="placeholder col-7" />
        </td>
        <td className="text-center">
          <span className="placeholder col-6" />
        </td>
      </tr>
    ))}
  </>
);

const ShiftHistoryTable = ({
  historyItems = [],
  loadingHistory,
  filters,
  onFilterChange,
  onOpenDetail,
}) => {
  return (
    <Container className="pb-5" fluid>
      <Card className="shadow border-0">
        <CardHeader className="bg-white border-0 py-3">
          <Row className="align-items-center g-2">
            <Col lg="4" md="12" className="mb-2 mb-lg-0">
              <h4 className="mb-0 text-dark font-weight-bold">
                <i className="fas fa-clipboard-check text-info me-2" />
                Riwayat Audit Shift & Selisih Laci
              </h4>
            </Col>
            <Col lg="8" md="12">
              <div className="d-flex flex-wrap justify-content-lg-end gap-2">
                <Input
                  type="select"
                  bsSize="sm"
                  className="w-auto"
                  style={{ minWidth: 190 }}
                  value={filters.status}
                  onChange={(e) => onFilterChange('status', e.target.value)}
                  aria-label="Filter status audit"
                >
                  <option value="">Semua Status Audit</option>
                  <option value="OPEN">Shift Aktif (OPEN)</option>
                  <option value="CLOSED_MATCH">Sesuai / Klop</option>
                  <option value="CLOSED_SHORTAGE">Selisih Kurang (Piutang Karyawan)</option>
                  <option value="CLOSED_OVERAGE">Selisih Lebih</option>
                </Input>
                <Input
                  type="date"
                  bsSize="sm"
                  style={{ width: 155 }}
                  value={filters.start_date}
                  onChange={(e) => onFilterChange('start_date', e.target.value)}
                  aria-label="Tanggal mulai"
                />
                <Input
                  type="date"
                  bsSize="sm"
                  style={{ width: 155 }}
                  value={filters.end_date}
                  onChange={(e) => onFilterChange('end_date', e.target.value)}
                  aria-label="Tanggal akhir"
                />
              </div>
            </Col>
          </Row>
        </CardHeader>

        <div className="table-responsive">
          <Table className="align-items-center table-flush mb-0" hover>
            <thead className="thead-light">
              <tr>
                <th>Waktu Shift</th>
                <th>Shift & Kasir</th>
                <th className="text-end">Modal Awal</th>
                <th className="text-end">Saldo Sistem</th>
                <th className="text-end">Fisik Laci</th>
                <th className="text-end">Selisih</th>
                <th className="text-center">Status Audit</th>
                <th className="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loadingHistory ? (
                <HistorySkeletonRows />
              ) : historyItems.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-5">
                    <i className="fas fa-inbox fa-2x text-muted mb-2 d-block" />
                    <div className="font-weight-bold text-dark">
                      Belum Ada Riwayat Audit Shift
                    </div>
                    <p className="text-muted small mb-0">
                      Tidak ditemukan data audit shift kasir pada filter atau rentang tanggal ini.
                    </p>
                  </td>
                </tr>
              ) : (
                historyItems.map((item) => {
                  const diff = Number(item.difference || 0);
                  return (
                    <tr key={item.id}>
                      <td className="text-nowrap">
                        <div className="font-weight-bold text-dark">
                          {dayjs(item.opened_at).format('DD MMM YYYY')}
                        </div>
                        <small className="text-muted">
                          {dayjs(item.opened_at).format('HH:mm')} —{' '}
                          {item.closed_at ? dayjs(item.closed_at).format('HH:mm') : 'Aktif'}
                        </small>
                      </td>
                      <td>
                        <div className="font-weight-bold text-primary">{item.shift_name}</div>
                        <small className="text-muted">
                          Buka: {item.opened_by_name}
                          {item.closed_by_name ? ` | Tutup: ${item.closed_by_name}` : ''}
                        </small>
                      </td>
                      <td className="text-end font-weight-bold text-nowrap">
                        {formatRupiah(item.opening_cash)}
                      </td>
                      <td className="text-end font-weight-bold text-nowrap">
                        {item.blind_mode ? (
                          <Badge color="secondary">Blind Mode</Badge>
                        ) : (
                          formatRupiah(item.expected_cash)
                        )}
                      </td>
                      <td className="text-end font-weight-bold text-nowrap">
                        {item.actual_cash != null ? formatRupiah(item.actual_cash) : '-'}
                      </td>
                      <td className="text-end font-weight-bold text-nowrap">
                        {item.difference == null ? (
                          '-'
                        ) : (
                          <span
                            className={
                              diff < 0
                                ? 'text-danger'
                                : diff > 0
                                ? 'text-warning'
                                : 'text-success'
                            }
                          >
                            {diff > 0 ? '+' : ''}
                            {formatRupiah(diff)}
                          </span>
                        )}
                      </td>
                      <td className="text-center">
                        {getStatusBadge(item.status)}
                        {item.review_notes && (
                          <div className="mt-1">
                            <Badge color="default" pill>
                              <i className="fas fa-check me-1" /> Direview Owner
                            </Badge>
                          </div>
                        )}
                      </td>
                      <td className="text-center text-nowrap">
                        <Button
                          size="sm"
                          color="outline-primary"
                          onClick={() => onOpenDetail(item.id)}
                        >
                          <i className="fas fa-eye me-1" /> Detail
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </div>
      </Card>
    </Container>
  );
};

export default ShiftHistoryTable;
