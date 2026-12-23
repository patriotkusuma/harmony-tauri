import React from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  CardHeader,
  CardBody,
  Button,
  Badge,
  Table,
} from 'reactstrap';
import dayjs from 'dayjs';

const formatRupiah = (num) => `Rp ${(Number(num) || 0).toLocaleString('id-ID')}`;

const ActiveShiftSkeleton = () => (
  <div className="py-3" aria-busy="true" aria-label="Memuat status shift aktif">
    <Row className="align-items-stretch">
      <Col lg="3" md="6" className="mb-3 mb-lg-0">
        <div className="p-3 border rounded bg-light h-100">
          <div className="placeholder-glow">
            <span className="placeholder col-6 mb-2" />
            <span className="placeholder col-8 placeholder-lg mb-2" />
            <span className="placeholder col-5" />
          </div>
        </div>
      </Col>
      <Col lg="3" md="6" className="mb-3 mb-lg-0">
        <div className="p-3 border rounded bg-light h-100">
          <div className="placeholder-glow">
            <span className="placeholder col-7 mb-2" />
            <span className="placeholder col-9 mb-1" />
            <span className="placeholder col-9 mb-2" />
            <span className="placeholder col-12" />
          </div>
        </div>
      </Col>
      <Col lg="6" md="12">
        <div className="p-3 border rounded bg-light h-100">
          <div className="placeholder-glow">
            <span className="placeholder col-5 mb-2" />
            <span className="placeholder col-10 mb-2" />
            <span className="placeholder col-8" />
          </div>
        </div>
      </Col>
    </Row>
  </div>
);

const ShiftSummaryCard = ({
  activeShift,
  summaryStats,
  loadingActive,
  loadingHistory,
  onRefresh,
  onOpenShiftModal,
  onOpenMutationModal,
  onOpenCloseModal,
  onOpenDetail,
}) => {
  return (
    <>
      <div className="header bg-gradient-primary pb-6 pt-5 pt-md-6 px-3 px-md-4 shadow-sm">
        <Container fluid>
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
            <div>
              <h2 className="text-white font-weight-bold mb-1">
                <i className="fas fa-cash-register me-2" />
                Audit Kasir & Tracking Laci Tunai (Per Shift)
              </h2>
              <p className="text-white opacity-8 mb-0 small">
                Pantau modal laci, mutasi kas tunai real-time, Blind Count penutupan shift, dan deteksi otomatis selisih kas ke Piutang Karyawan.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button
                color="light"
                size="sm"
                onClick={onRefresh}
                disabled={loadingActive || loadingHistory}
              >
                <i
                  className={`fas fa-sync-alt me-1 ${
                    loadingActive || loadingHistory ? 'fa-spin' : ''
                  }`}
                />
                Refresh Data
              </Button>
              {!activeShift ? (
                <Button color="success" size="sm" onClick={onOpenShiftModal}>
                  <i className="fas fa-unlock me-1" /> Buka Shift Kasir Baru
                </Button>
              ) : (
                <>
                  <Button color="warning" size="sm" onClick={onOpenMutationModal}>
                    <i className="fas fa-exchange-alt me-1" /> Catat Kas Masuk/Keluar Laci
                  </Button>
                  <Button color="danger" size="sm" onClick={onOpenCloseModal}>
                    <i className="fas fa-lock me-1" /> Tutup Shift (Blind Count)
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* KPI Summary Cards */}
          <Row>
            <Col xl="3" md="6" className="mb-3">
              <Card className="card-stats border-0 shadow-sm h-100">
                <CardBody className="py-3">
                  <Row className="align-items-center">
                    <div className="col">
                      <h6 className="card-title text-uppercase text-muted mb-1">
                        Status Laci Saat Ini
                      </h6>
                      <span className="h3 font-weight-bold mb-0 text-dark">
                        {activeShift ? activeShift.shift_name : 'BELUM DIBUKA'}
                      </span>
                    </div>
                    <Col className="col-auto">
                      <div
                        className={`icon icon-shape ${
                          activeShift ? 'bg-success' : 'bg-secondary'
                        } text-white rounded-circle shadow`}
                      >
                        <i className={`fas ${activeShift ? 'fa-door-open' : 'fa-door-closed'}`} />
                      </div>
                    </Col>
                  </Row>
                  <p className="mt-2 mb-0 text-muted text-sm">
                    {activeShift ? (
                      <>
                        Kasir: <strong>{activeShift.opened_by_name}</strong> sejak{' '}
                        {dayjs(activeShift.opened_at).format('HH:mm')}
                      </>
                    ) : (
                      'Silakan buka shift sebelum transaksi tunai'
                    )}
                  </p>
                </CardBody>
              </Card>
            </Col>

            <Col xl="3" md="6" className="mb-3">
              <Card className="card-stats border-0 shadow-sm h-100">
                <CardBody className="py-3">
                  <Row className="align-items-center">
                    <div className="col">
                      <h6 className="card-title text-uppercase text-muted mb-1">
                        Total Shift Klop / Sesuai
                      </h6>
                      <span className="h2 font-weight-bold mb-0 text-success">
                        {summaryStats.match_shifts || 0}{' '}
                        <small className="text-muted font-weight-normal">
                          / {summaryStats.total_shifts || 0} Shift
                        </small>
                      </span>
                    </div>
                    <Col className="col-auto">
                      <div className="icon icon-shape bg-info text-white rounded-circle shadow">
                        <i className="fas fa-check-circle" />
                      </div>
                    </Col>
                  </Row>
                  <p className="mt-2 mb-0 text-muted text-sm">
                    Shift tanpa selisih uang fisik vs sistem
                  </p>
                </CardBody>
              </Card>
            </Col>

            <Col xl="3" md="6" className="mb-3">
              <Card className="card-stats border-0 shadow-sm h-100">
                <CardBody className="py-3">
                  <Row className="align-items-center">
                    <div className="col">
                      <h6 className="card-title text-uppercase text-muted mb-1">
                        Total Selisih Kurang (Piutang)
                      </h6>
                      <span className="h3 font-weight-bold mb-0 text-danger">
                        {formatRupiah(summaryStats.total_shortage_amount)}
                      </span>
                    </div>
                    <Col className="col-auto">
                      <div className="icon icon-shape bg-danger text-white rounded-circle shadow">
                        <i className="fas fa-exclamation-triangle" />
                      </div>
                    </Col>
                  </Row>
                  <p className="mt-2 mb-0 text-muted text-sm">
                    Dari <strong>{summaryStats.shortage_shifts || 0}</strong> shift minus (Piutang Karyawan)
                  </p>
                </CardBody>
              </Card>
            </Col>

            <Col xl="3" md="6" className="mb-3">
              <Card className="card-stats border-0 shadow-sm h-100">
                <CardBody className="py-3">
                  <Row className="align-items-center">
                    <div className="col">
                      <h6 className="card-title text-uppercase text-muted mb-1">
                        Total Selisih Lebih (Plus)
                      </h6>
                      <span className="h3 font-weight-bold mb-0 text-warning">
                        {formatRupiah(summaryStats.total_overage_amount)}
                      </span>
                    </div>
                    <Col className="col-auto">
                      <div className="icon icon-shape bg-warning text-white rounded-circle shadow">
                        <i className="fas fa-coins" />
                      </div>
                    </Col>
                  </Row>
                  <p className="mt-2 mb-0 text-muted text-sm">
                    Dari <strong>{summaryStats.overage_shifts || 0}</strong> shift dengan kelebihan uang fisik
                  </p>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>

      <Container className="mt--5" fluid>
        <Card className="shadow border-0 mb-4">
          <CardHeader className="bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
            <div>
              <h4 className="mb-0 text-dark font-weight-bold">
                <i className="fas fa-cash-register text-primary me-2" />
                Status Sesi Laci Kasir Aktif
              </h4>
            </div>
            {activeShift && (
              <Badge color="success" pill className="px-3 py-2">
                SHIFT SEDANG BERJALAN — {activeShift.shift_name}
              </Badge>
            )}
          </CardHeader>
          <CardBody>
            {loadingActive ? (
              <ActiveShiftSkeleton />
            ) : !activeShift ? (
              <div className="text-center py-4 px-3 bg-light rounded border">
                <i className="fas fa-cash-register fa-3x text-muted mb-3 d-block" />
                <h4 className="text-dark font-weight-bold">Belum Ada Shift Kasir yang Dibuka</h4>
                <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: 540 }}>
                  Buka shift kasir terlebih dahulu dan masukkan jumlah modal uang kembalian di laci agar seluruh uang tunai masuk/keluar terlacak per penanggung jawab.
                </p>
                <Button color="primary" onClick={onOpenShiftModal}>
                  <i className="fas fa-unlock me-1" /> Buka Shift Kasir Sekarang
                </Button>
              </div>
            ) : (
              <>
                <Row className="align-items-stretch">
                  <Col lg="3" md="6" className="mb-3 mb-lg-0">
                    <div className="p-3 border rounded bg-light h-100">
                      <div className="text-muted small font-weight-bold text-uppercase">
                        Modal Awal Laci
                      </div>
                      <div className="h3 font-weight-bold text-dark mt-1 mb-1">
                        {formatRupiah(activeShift.opening_cash)}
                      </div>
                      <div className="small text-muted">
                        Petugas: <strong>{activeShift.opened_by_name}</strong>
                      </div>
                      <div className="small text-muted">
                        Mulai: {dayjs(activeShift.opened_at).format('DD MMM YYYY HH:mm')}
                      </div>
                    </div>
                  </Col>

                  <Col lg="3" md="6" className="mb-3 mb-lg-0">
                    <div className="p-3 border rounded h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div className="text-muted small font-weight-bold text-uppercase">
                          Mutasi Kas Manual (Laci)
                        </div>
                        <div className="d-flex justify-content-between mt-2 small">
                          <span className="text-success">+ Masuk Manual:</span>
                          <strong>{formatRupiah(activeShift.cash_in_manual)}</strong>
                        </div>
                        <div className="d-flex justify-content-between mt-1 small">
                          <span className="text-danger">- Keluar Manual:</span>
                          <strong>{formatRupiah(activeShift.cash_out_manual)}</strong>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-top">
                        <Button
                          size="sm"
                          color="outline-warning"
                          block
                          onClick={onOpenMutationModal}
                        >
                          <i className="fas fa-exchange-alt me-1" /> Input Kas Masuk/Keluar
                        </Button>
                      </div>
                    </div>
                  </Col>

                  <Col lg="6" md="12">
                    {activeShift.blind_mode ? (
                      <div className="p-3 border border-warning rounded bg-secondary h-100 d-flex flex-column justify-content-between">
                        <div className="d-flex align-items-start align-items-sm-center">
                          <i className="fas fa-user-lock fa-2x text-warning me-3 mt-1 mt-sm-0" />
                          <div>
                            <h5 className="mb-1 text-dark font-weight-bold">
                              Proteksi Blind Count Aktif
                            </h5>
                            <p className="small text-muted mb-0">
                              Total uang tunai dari transaksi sistem disembunyikan selama shift berlangsung agar penghitungan fisik saat tutup kasir dilakukan secara jujur dan independen.
                            </p>
                          </div>
                        </div>
                        <div className="d-flex justify-content-end mt-3">
                          <Button color="danger" size="sm" onClick={onOpenCloseModal}>
                            <i className="fas fa-calculator me-1" /> Hitung Fisik & Tutup Shift
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 border border-primary rounded bg-neutral h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                            <span className="text-primary small font-weight-bold text-uppercase">
                              <i className="fas fa-eye me-1" /> Monitor Real-Time Owner / Admin
                            </span>
                            <Badge color="primary">LIVE SYSTEM CASH</Badge>
                          </div>
                          <Row className="small mb-2">
                            <Col sm="6" className="mb-1 mb-sm-0">
                              <div className="d-flex justify-content-between">
                                <span>+ Order & Pelunasan Tunai:</span>
                                <strong className="text-success">
                                  {formatRupiah(activeShift.cash_in_sales)}
                                </strong>
                              </div>
                              <div className="d-flex justify-content-between">
                                <span>+ Top-Up Deposit Tunai:</span>
                                <strong className="text-success">
                                  {formatRupiah(activeShift.cash_in_deposits)}
                                </strong>
                              </div>
                            </Col>
                            <Col sm="6">
                              <div className="d-flex justify-content-between">
                                <span>- Belanja Tunai:</span>
                                <strong className="text-danger">
                                  {formatRupiah(activeShift.cash_out_purchases)}
                                </strong>
                              </div>
                              <div className="d-flex justify-content-between border-top pt-1 mt-1">
                                <span className="font-weight-bold">Uang Seharusnya di Laci:</span>
                                <strong className="text-primary" style={{ fontSize: '1rem' }}>
                                  {formatRupiah(activeShift.expected_cash)}
                                </strong>
                              </div>
                            </Col>
                          </Row>
                        </div>
                        <div className="d-flex flex-wrap justify-content-end gap-2 mt-2">
                          <Button
                            size="sm"
                            color="outline-dark"
                            onClick={() => onOpenDetail(activeShift.id)}
                          >
                            <i className="fas fa-list-ul me-1" /> Lihat Rincian Arus Kas Shift Ini
                          </Button>
                          <Button size="sm" color="danger" onClick={onOpenCloseModal}>
                            <i className="fas fa-lock me-1" /> Tutup Shift & Audit
                          </Button>
                        </div>
                      </div>
                    )}
                  </Col>
                </Row>

                {/* Daftar Mutasi Manual pada Shift Aktif */}
                {activeShift.mutations && activeShift.mutations.length > 0 && (
                  <div className="mt-3 pt-3 border-top">
                    <h6 className="text-uppercase text-muted small font-weight-bold mb-2">
                      Catatan Kas Masuk / Keluar Manual Shift Ini
                    </h6>
                    <div className="table-responsive">
                      <Table size="sm" className="align-items-center mb-0 small">
                        <thead className="thead-light">
                          <tr>
                            <th>Jam</th>
                            <th>Tipe</th>
                            <th>Kategori</th>
                            <th>Keterangan</th>
                            <th>Petugas</th>
                            <th className="text-end">Nominal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeShift.mutations.map((m) => (
                            <tr key={m.id}>
                              <td className="text-nowrap">{dayjs(m.created_at).format('HH:mm')}</td>
                              <td>
                                <Badge color={m.mutation_type === 'IN' ? 'success' : 'warning'}>
                                  {m.mutation_type === 'IN' ? 'MASUK' : 'KELUAR'}
                                </Badge>
                              </td>
                              <td className="font-weight-bold">{m.category}</td>
                              <td>{m.description}</td>
                              <td>{m.user_name}</td>
                              <td
                                className={`text-end font-weight-bold text-nowrap ${
                                  m.mutation_type === 'IN' ? 'text-success' : 'text-danger'
                                }`}
                              >
                                {m.mutation_type === 'IN' ? '+' : '-'}
                                {formatRupiah(m.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </Container>
    </>
  );
};

export default ShiftSummaryCard;
