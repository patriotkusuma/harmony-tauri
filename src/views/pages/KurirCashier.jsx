import React, { useEffect } from 'react';
import {
  Container, Row, Col, Card, CardBody, CardHeader, Button, Badge, Table, Input, Spinner,
} from 'reactstrap';
import dayjs from 'dayjs';
import Swal from 'sweetalert2';
import Header from 'components/Headers/Header';
import { useKurirStore } from 'store/kurirStore';

const rupiah = (n) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

const badgeSetoran = (status) => {
  const map = { Pending: 'warning', Diterima: 'success', Ditolak: 'danger' };
  return <Badge color={map[status] || 'secondary'} pill>{status}</Badge>;
};

/**
 * Halaman pelacakan uang kurir: berapa yang masih dibawa, berapa yang sudah
 * disetor, dan verifikasi setoran oleh kasir/admin/owner.
 */
const KurirCashier = () => {
  const {
    saldo, cod, setoran,
    loadingSaldo, loadingCod, loadingSetoran, submitting,
    filterCod, filterSetoran,
    setFilterCod, setFilterSetoran,
    fetchSaldo, fetchCod, fetchSetoran, verifySetoran,
  } = useKurirStore();

  useEffect(() => {
    fetchSaldo();
    fetchCod();
    fetchSetoran();
  }, [fetchSaldo, fetchCod, fetchSetoran]);

  const totalDibawa = saldo.reduce((a, k) => a + (Number(k.total_dibawa) || 0), 0);
  const totalPending = saldo.reduce((a, k) => a + (Number(k.total_setoran_pending) || 0), 0);

  const handleVerify = async (row, accept) => {
    let keterangan;
    if (accept) {
      const c = await Swal.fire({
        title: 'Terima setoran?',
        html: `Uang <b>${rupiah(row.amount)}</b> dari <b>${row.kurir_name}</b> akan masuk laci kasir shift aktif.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, terima',
        cancelButtonText: 'Batal',
      });
      if (!c.isConfirmed) return;
    } else {
      const c = await Swal.fire({
        title: 'Tolak setoran',
        input: 'text',
        inputLabel: 'Alasan penolakan',
        inputPlaceholder: 'mis. jumlah uang tidak sesuai',
        showCancelButton: true,
        confirmButtonText: 'Tolak',
        cancelButtonText: 'Batal',
        inputValidator: (v) => (!v ? 'Alasan wajib diisi' : undefined),
      });
      if (!c.isConfirmed) return;
      keterangan = c.value;
    }
    await verifySetoran(row.id, accept, keterangan);
  };

  return (
    <>
      <Header />
      <Container className="mt--6 pb-5" fluid>
        <Row>
          <Col xl="4" md="6" className="mb-4">
            <Card className="shadow border-0">
              <CardBody>
                <div className="text-xs font-weight-bold text-uppercase text-muted mb-1">Uang di tangan kurir</div>
                <div className="h1 font-weight-bold text-warning mb-0">{rupiah(totalDibawa)}</div>
                <small className="text-muted">COD belum disetor ke kasir</small>
              </CardBody>
            </Card>
          </Col>
          <Col xl="4" md="6" className="mb-4">
            <Card className="shadow border-0">
              <CardBody>
                <div className="text-xs font-weight-bold text-uppercase text-muted mb-1">Setoran menunggu verifikasi</div>
                <div className="h1 font-weight-bold text-info mb-0">{rupiah(totalPending)}</div>
                <small className="text-muted">Belum masuk laci kasir</small>
              </CardBody>
            </Card>
          </Col>
          <Col xl="4" md="12" className="mb-4">
            <Card className="shadow border-0">
              <CardBody>
                <div className="text-xs font-weight-bold text-uppercase text-muted mb-1">Jumlah kurir aktif</div>
                <div className="h1 font-weight-bold text-primary mb-0">{saldo.length}</div>
                <small className="text-muted">Punya catatan COD / setoran</small>
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Saldo per kurir */}
        <Card className="shadow border-0 mb-4">
          <CardHeader className="bg-white border-0 d-flex justify-content-between align-items-center">
            <h3 className="mb-0 text-dark font-weight-bold">Saldo per Kurir</h3>
            <Button size="sm" color="light" onClick={fetchSaldo} disabled={loadingSaldo}>
              <i className="fas fa-sync-alt me-1" /> Muat ulang
            </Button>
          </CardHeader>
          <CardBody className="pt-0">
            {loadingSaldo ? (
              <div className="text-center py-4"><Spinner color="primary" /></div>
            ) : saldo.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">Belum ada kurir dengan catatan COD.</p>
            ) : (
              <div className="table-responsive">
                <Table className="align-items-center table-flush" responsive>
                  <thead className="thead-light">
                    <tr>
                      <th>Kurir</th>
                      <th className="text-end">Uang dibawa</th>
                      <th className="text-end">Setoran pending</th>
                      <th className="text-end">Jumlah pesanan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {saldo.map((k) => (
                      <tr key={k.id_kurir}>
                        <td className="font-weight-bold text-dark">{k.kurir_name || `#${k.id_kurir}`}</td>
                        <td className="text-end text-warning font-weight-bold">{rupiah(k.total_dibawa)}</td>
                        <td className="text-end text-info font-weight-bold">{rupiah(k.total_setoran_pending)}</td>
                        <td className="text-end">{k.jumlah_cod}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Setoran */}
        <Card className="shadow border-0 mb-4">
          <CardHeader className="bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h3 className="mb-0 text-dark font-weight-bold">Setoran Kurir</h3>
            <div className="d-flex gap-2">
              <Input
                type="select"
                bsSize="sm"
                className="w-auto"
                value={filterSetoran.status}
                onChange={(e) => {
                  setFilterSetoran({ status: e.target.value, page: 1 });
                  setTimeout(fetchSetoran, 0);
                }}
              >
                <option value="">Semua status</option>
                <option value="Pending">Pending</option>
                <option value="Diterima">Diterima</option>
                <option value="Ditolak">Ditolak</option>
              </Input>
            </div>
          </CardHeader>
          <CardBody className="pt-0">
            {loadingSetoran ? (
              <div className="text-center py-4"><Spinner color="primary" /></div>
            ) : setoran.items.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">Tidak ada setoran.</p>
            ) : (
              <div className="table-responsive">
                <Table className="align-items-center table-flush" responsive>
                  <thead className="thead-light">
                    <tr>
                      <th>Tanggal</th>
                      <th>Kurir</th>
                      <th className="text-end">Jumlah</th>
                      <th>Status</th>
                      <th>Diverifikasi</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {setoran.items.map((s) => (
                      <tr key={s.id}>
                        <td>{s.created_at ? dayjs(s.created_at).format('DD/MM/YYYY HH:mm') : '-'}</td>
                        <td className="font-weight-bold text-dark">{s.kurir_name || `#${s.id_kurir}`}</td>
                        <td className="text-end font-weight-bold">{rupiah(s.amount)}</td>
                        <td>{badgeSetoran(s.status)}</td>
                        <td className="text-sm">
                          {s.verified_by_name || '-'}
                          {s.verified_at ? ` · ${dayjs(s.verified_at).format('DD/MM HH:mm')}` : ''}
                        </td>
                        <td className="text-end">
                          {s.status === 'Pending' ? (
                            <>
                              <Button
                                size="sm"
                                color="success"
                                className="me-1"
                                disabled={submitting}
                                onClick={() => handleVerify(s, true)}
                              >
                                Terima
                              </Button>
                              <Button
                                size="sm"
                                color="danger"
                                disabled={submitting}
                                onClick={() => handleVerify(s, false)}
                              >
                                Tolak
                              </Button>
                            </>
                          ) : (
                            <span className="text-muted text-sm">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </CardBody>
        </Card>

        {/* COD */}
        <Card className="shadow border-0">
          <CardHeader className="bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h3 className="mb-0 text-dark font-weight-bold">Uang COD Dibawa Kurir</h3>
            <Input
              type="select"
              bsSize="sm"
              className="w-auto"
              value={filterCod.status}
              onChange={(e) => {
                setFilterCod({ status: e.target.value, page: 1 });
                setTimeout(fetchCod, 0);
              }}
            >
              <option value="">Semua status</option>
              <option value="Dibawa">Dibawa</option>
              <option value="Disetor">Disetor</option>
            </Input>
          </CardHeader>
          <CardBody className="pt-0">
            {loadingCod ? (
              <div className="text-center py-4"><Spinner color="primary" /></div>
            ) : cod.items.length === 0 ? (
              <p className="text-muted text-center py-4 mb-0">Belum ada COD tercatat.</p>
            ) : (
              <div className="table-responsive">
                <Table className="align-items-center table-flush" responsive>
                  <thead className="thead-light">
                    <tr>
                      <th>Tanggal</th>
                      <th>Kode Pesanan</th>
                      <th>Kurir</th>
                      <th className="text-end">Nilai COD</th>
                      <th className="text-end">Sudah disetor</th>
                      <th className="text-end">Sisa</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cod.items.map((c) => (
                      <tr key={c.id}>
                        <td>{c.created_at ? dayjs(c.created_at).format('DD/MM/YYYY HH:mm') : '-'}</td>
                        <td className="font-weight-bold text-dark">{c.kode_pesan}</td>
                        <td>{c.kurir_name || `#${c.id_kurir}`}</td>
                        <td className="text-end">{rupiah(c.amount)}</td>
                        <td className="text-end text-success">{rupiah(c.settled_amount)}</td>
                        <td className="text-end font-weight-bold text-warning">{rupiah(c.sisa)}</td>
                        <td>
                          <Badge color={c.status === 'Disetor' ? 'success' : 'warning'} pill>{c.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </CardBody>
        </Card>
      </Container>
    </>
  );
};

export default KurirCashier;
