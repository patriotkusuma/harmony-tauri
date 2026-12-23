/* ================================================================
   Kasir — Modal: CustomerModal (Ramah Mata & Mudah Dipahami)
   ----------------------------------------------------------------
   - Input besar 46px dengan label jelas (14px) dan kontras tinggi
   - Daftar pelanggan lapang, nama lengkap terbaca tegas (17px)
   - Klik baris langsung memilih & menutup modal
   - Tombol pelanggan baru besar & jelas di kanan bawah
   ================================================================ */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Button,
    Dropdown,
    DropdownItem,
    DropdownMenu,
    DropdownToggle,
    Input,
    Modal,
    ModalBody,
    ModalFooter,
    ModalHeader,
} from 'reactstrap';
import InitialsAvatar from 'components/atoms/customer/InitialsAvatar';
import CustomerInsightLine from 'components/molecules/customer/CustomerInsightLine';
import { COUNTRY_LIST } from 'utils/countryList';
import { whatsappInstance } from 'services/whatsapp-instance';
import { toast } from 'react-toastify';

const DEFAULT_COUNTRY = '62';

const CustomerModal = ({
    isOpen,
    toggle,
    pelanggan = [],
    isSearchingCustomers = false,
    onSearch,
    onSelectCustomer,
    onUseNewCustomer,
}) => {
    const [queryNama, setQueryNama] = useState('');
    const [phoneBody, setPhoneBody] = useState('');
    const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY);
    const [countryOpen, setCountryOpen] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const [waStatus, setWaStatus] = useState(null);
    const [isCheckingWa, setIsCheckingWa] = useState(false);
    const [activeIdx, setActiveIdx] = useState(0);
    const nameInputRef = useRef(null);
    const resultsRef = useRef(null);

    const selectedCountry = COUNTRY_LIST.find((c) => c.code === countryCode) || COUNTRY_LIST[0];
    const fullPhone = phoneBody ? `${countryCode}${phoneBody}` : '';
    const trimmedName = queryNama.trim();
    const hasQuery = Boolean(trimmedName || phoneBody);
    const canUseNew = trimmedName.length > 0;

    const filteredCountries = useMemo(() => {
        const keyword = countrySearch.trim().toLowerCase();
        if (!keyword) return COUNTRY_LIST;
        return COUNTRY_LIST.filter(
            (c) => c.name.toLowerCase().includes(keyword) || c.code.includes(keyword)
        );
    }, [countrySearch]);

    useEffect(() => {
        if (!isOpen) {
            setQueryNama('');
            setPhoneBody('');
            setCountryCode(DEFAULT_COUNTRY);
            setCountrySearch('');
            setCountryOpen(false);
            setWaStatus(null);
            setIsCheckingWa(false);
            setActiveIdx(0);
            onSearch?.('', '');
            return;
        }

        setActiveIdx(0);
        onSearch?.('', '');
    }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        setActiveIdx(0);
    }, [pelanggan]);

    useEffect(() => {
        if (!isOpen || activeIdx < 0 || !resultsRef.current) return;
        const row = resultsRef.current.querySelector(`[data-cust-idx="${activeIdx}"]`);
        row?.scrollIntoView({ block: 'nearest' });
    }, [activeIdx, isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const searchPhone = phoneBody.length >= 3 ? fullPhone : '';

        if (!trimmedName && !searchPhone) {
            onSearch?.('', '');
            return;
        }

        onSearch?.(trimmedName, searchPhone);
    }, [isOpen, trimmedName, fullPhone, phoneBody.length]); // eslint-disable-line react-hooks/exhaustive-deps

    const handlePhoneChange = (event) => {
        let digits = event.target.value.replace(/\D/g, '');

        if (digits.startsWith('0')) digits = digits.slice(1);
        if (digits.startsWith(countryCode)) digits = digits.slice(countryCode.length);

        setPhoneBody(digits);
        setWaStatus(null);
    };

    const handleCheckWhatsApp = async () => {
        if (!fullPhone || fullPhone.length < 9) {
            toast.warning('Isi nomor WhatsApp dulu ya.');
            return;
        }

        setIsCheckingWa(true);
        setWaStatus('loading');

        try {
            const jid = `${fullPhone.replace(/\D/g, '')}@s.whatsapp.net`;
            const response = await whatsappInstance.get('/user/check', {
                params: { phone: jid },
                headers: { 'X-Device-Id': 'harmony-gebang' },
            });

            const isOnWa = response.data?.results?.is_on_whatsapp;
            setWaStatus(isOnWa ? 'active' : 'inactive');
        } catch (error) {
            console.error('Error checking WhatsApp:', error);
            setWaStatus(null);
            toast.error('Gagal mengecek nomor WhatsApp.');
        } finally {
            setIsCheckingWa(false);
        }
    };

    const handleSelect = (customer) => {
        onSelectCustomer?.(customer);
        onSearch?.('', '');
        toggle?.();
    };

    const handleUseNew = () => {
        if (!canUseNew) return;

        onUseNewCustomer?.({ nama: trimmedName, telpon: fullPhone });
        onSearch?.('', '');
        toggle?.();
    };

    const handleSearchKeyDown = (event) => {
        if (countryOpen) return;
        if (event.key === 'ArrowDown' && pelanggan.length > 0) {
            event.preventDefault();
            setActiveIdx((prev) => Math.min(pelanggan.length - 1, prev + 1));
        } else if (event.key === 'ArrowUp' && pelanggan.length > 0) {
            event.preventDefault();
            setActiveIdx((prev) => Math.max(0, prev - 1));
        } else if (event.key === 'Enter') {
            if (hasQuery && pelanggan.length > 0 && pelanggan[activeIdx]) {
                event.preventDefault();
                handleSelect(pelanggan[activeIdx]);
            } else if (canUseNew) {
                event.preventDefault();
                handleUseNew();
            }
        }
    };

    return (
        <Modal
            centered
            size="lg"
            isOpen={isOpen}
            autoFocus={false}
            onOpened={() => nameInputRef.current?.focus()}
            toggle={toggle}
            contentClassName="customer-picker__content"
        >
            <ModalHeader toggle={toggle} className="customer-picker__header">
                <span className="customer-picker__title">Pilih Pelanggan</span>
                <span className="customer-picker__subtitle">
                    Ketik nama atau nomor HP untuk mencari pelanggan lama, atau buat nama baru.
                </span>
            </ModalHeader>

            <ModalBody className="p-0">
                <div className="customer-picker__search">
                    <div className="customer-picker__field">
                        <label className="customer-picker__label" htmlFor="customer-search-name">
                            Nama Pelanggan
                        </label>
                        <Input
                            innerRef={nameInputRef}
                            id="customer-search-name"
                            className="customer-picker__input"
                            placeholder="Contoh: Bu Siti..."
                            value={queryNama}
                            onChange={(e) => setQueryNama(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            autoComplete="off"
                        />
                    </div>

                    <div className="customer-picker__field">
                        <label className="customer-picker__label" htmlFor="customer-search-phone">
                            Nomor WhatsApp <span>(opsional)</span>
                        </label>
                        <div className="customer-picker__phone">
                            <Dropdown
                                isOpen={countryOpen}
                                toggle={() => setCountryOpen((prev) => !prev)}
                            >
                                <DropdownToggle caret className="customer-picker__country">
                                    <span>{selectedCountry.flag}</span>
                                    <span>+{selectedCountry.code}</span>
                                </DropdownToggle>
                                <DropdownMenu
                                    end
                                    className="customer-picker__country-menu"
                                >
                                    <div className="customer-picker__country-search">
                                        <Input
                                            type="text"
                                            placeholder="Cari negara / kode..."
                                            value={countrySearch}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={(e) => setCountrySearch(e.target.value)}
                                        />
                                    </div>
                                    {filteredCountries.map((country) => (
                                        <DropdownItem
                                            key={`${country.code}-${country.name}`}
                                            onClick={() => {
                                                setCountryCode(country.code);
                                                setCountryOpen(false);
                                                setCountrySearch('');
                                                setWaStatus(null);
                                            }}
                                            className="d-flex align-items-center"
                                        >
                                            <span className="me-2">{country.flag}</span>
                                            <span className="flex-fill">{country.name}</span>
                                            <span className="text-muted">+{country.code}</span>
                                        </DropdownItem>
                                    ))}
                                </DropdownMenu>
                            </Dropdown>

                            <Input
                                id="customer-search-phone"
                                className="customer-picker__input customer-picker__phone-input"
                                inputMode="tel"
                                placeholder="81234567890"
                                value={phoneBody}
                                onChange={handlePhoneChange}
                                onKeyDown={handleSearchKeyDown}
                                autoComplete="off"
                            />

                            <button
                                type="button"
                                className={`customer-picker__wa-check ${waStatus === 'active' ? 'is-active' : ''} ${waStatus === 'inactive' ? 'is-inactive' : ''}`}
                                onClick={handleCheckWhatsApp}
                                disabled={isCheckingWa || phoneBody.length < 3}
                                title="Cek apakah nomor terdaftar di WhatsApp"
                                aria-label="Cek nomor WhatsApp"
                            >
                                {isCheckingWa ? (
                                    <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                                ) : waStatus === 'active' ? (
                                    <i className="fas fa-check-circle" aria-hidden="true" />
                                ) : waStatus === 'inactive' ? (
                                    <i className="fas fa-times-circle" aria-hidden="true" />
                                ) : (
                                    <i className="fab fa-whatsapp" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                        {waStatus === 'active' && (
                            <small className="customer-picker__wa-note is-active">Nomor terdaftar di WhatsApp</small>
                        )}
                        {waStatus === 'inactive' && (
                            <small className="customer-picker__wa-note is-inactive">Nomor belum terdaftar di WhatsApp</small>
                        )}
                    </div>
                </div>

                <div className="customer-picker__results slim-scroll" ref={resultsRef}>
                    {isSearchingCustomers ? (
                        <div className="customer-picker__state">
                            <i className="fas fa-circle-notch fa-spin" aria-hidden="true" />
                            <span>Sedang mencari pelanggan...</span>
                        </div>
                    ) : !hasQuery ? (
                        <div className="customer-picker__state customer-picker__state--muted">
                            <i className="fas fa-search" aria-hidden="true" />
                            <span>Mulai ketik nama atau nomor WhatsApp di atas.</span>
                        </div>
                    ) : pelanggan.length > 0 ? (
                        <>
                            <div className="customer-picker__result-count">
                                {pelanggan.length} pelanggan ditemukan — klik salah satu untuk memilih
                            </div>
                            {pelanggan.map((plg, idx) => (
                                <button
                                    key={plg.id ?? `${plg.nama}-${plg.telpon}`}
                                    type="button"
                                    data-cust-idx={idx}
                                    className={`customer-picker__row${idx === activeIdx ? ' is-kb-active' : ''}`}
                                    onMouseEnter={() => setActiveIdx(idx)}
                                    onClick={() => handleSelect(plg)}
                                >
                                    <InitialsAvatar name={plg.nama} size={46} />
                                    <span className="customer-picker__row-body">
                                        <span className="customer-picker__row-top">
                                            <span className="customer-picker__row-name">{plg.nama}</span>
                                            {plg.telpon && (
                                                <span className="customer-picker__row-phone">
                                                    <i className="fab fa-whatsapp" aria-hidden="true" /> {plg.telpon}
                                                </span>
                                            )}
                                        </span>
                                        <CustomerInsightLine insights={plg.insights} showDebt size="sm" />
                                        {plg.keterangan && (
                                            <span className="customer-picker__row-note">{plg.keterangan}</span>
                                        )}
                                    </span>
                                    <span className="customer-picker__row-pick">
                                        <span>Pilih</span>
                                        <i className="fas fa-chevron-right" aria-hidden="true" />
                                    </span>
                                </button>
                            ))}
                        </>
                    ) : (
                        <div className="customer-picker__empty">
                            <i className="fas fa-user-plus" aria-hidden="true" />
                            <div>
                                <strong>Belum ada pelanggan yang cocok.</strong>
                                <span>Jika ini pelanggan baru, klik tombol “Pakai Nama Ini” di kanan bawah.</span>
                            </div>
                        </div>
                    )}
                </div>
            </ModalBody>

            <ModalFooter className="customer-picker__footer">
                <Button className="customer-picker__cancel" onClick={toggle}>
                    Batal
                </Button>

                <div className="customer-picker__footer-right">
                    <span className="customer-picker__new-hint">Pelanggan baru?</span>
                    <Button
                        color="primary"
                        className="customer-picker__new-btn"
                        disabled={!canUseNew}
                        onClick={handleUseNew}
                    >
                        <i className="fas fa-user-plus me-2" aria-hidden="true" />
                        Pakai Nama Ini
                    </Button>
                </div>
            </ModalFooter>

            <style>{`
                .customer-picker__content {
                    border: 0 !important;
                    border-radius: 16px !important;
                    overflow: hidden;
                    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.3);
                }
                .customer-picker__header {
                    border-bottom: 1.5px solid #cbd5e1 !important;
                    padding: 18px 22px !important;
                    align-items: flex-start;
                }
                .customer-picker__title {
                    display: block;
                    font-size: 1.25rem;
                    font-weight: 800;
                    color: #0f172a;
                    line-height: 1.2;
                }
                .customer-picker__subtitle {
                    display: block;
                    margin-top: 4px;
                    font-size: 0.875rem;
                    font-weight: 500;
                    color: #475569;
                }
                .customer-picker__search {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 14px;
                    padding: 16px 22px;
                    background: #f1f5f9;
                    border-bottom: 1.5px solid #cbd5e1;
                }
                .customer-picker__field { min-width: 0; }
                .customer-picker__label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 0.875rem;
                    font-weight: 800;
                    color: #0f172a;
                }
                .customer-picker__label span {
                    font-weight: 600;
                    color: #475569;
                }
                .customer-picker__input {
                    height: 46px;
                    border: 1.5px solid #64748b !important;
                    border-radius: 10px !important;
                    background: #ffffff !important;
                    color: #0f172a !important;
                    font-size: 1rem !important;
                    font-weight: 600 !important;
                    box-shadow: none !important;
                }
                .customer-picker__input:focus {
                    border-color: #1d4ed8 !important;
                    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2) !important;
                }
                .customer-picker__phone {
                    display: flex;
                    align-items: stretch;
                    gap: 8px;
                }
                .customer-picker__phone .dropdown { flex-shrink: 0; }
                .customer-picker__country {
                    height: 46px;
                    min-width: 88px;
                    padding: 0 12px;
                    border: 1.5px solid #64748b !important;
                    border-radius: 10px !important;
                    background: #ffffff !important;
                    color: #0f172a !important;
                    font-size: 0.9375rem !important;
                    font-weight: 700 !important;
                    box-shadow: none !important;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                }
                .customer-picker__country-menu {
                    min-width: 270px;
                    max-height: 300px;
                    overflow-y: auto;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 12px;
                    box-shadow: 0 14px 30px rgba(15, 23, 42, 0.2);
                    padding: 8px;
                }
                .customer-picker__country-search {
                    position: sticky;
                    top: -8px;
                    z-index: 2;
                    background: #ffffff;
                    padding: 4px 4px 8px;
                }
                .customer-picker__country-search input {
                    height: 40px;
                    font-size: 0.9375rem;
                }
                .customer-picker__country-menu .dropdown-item {
                    border-radius: 8px;
                    font-size: 0.9375rem;
                    padding: 9px 12px;
                }
                .customer-picker__phone-input { flex: 1; min-width: 0; }
                .customer-picker__wa-check {
                    width: 46px;
                    flex-shrink: 0;
                    border: 1.5px solid #64748b;
                    border-radius: 10px;
                    background: #ffffff;
                    color: #047857;
                    font-size: 1.2rem;
                    cursor: pointer;
                }
                .customer-picker__wa-check:hover:not(:disabled) { background: #ecfdf5; border-color: #047857; }
                .customer-picker__wa-check:disabled { color: #94a3b8; border-color: #cbd5e1; cursor: not-allowed; }
                .customer-picker__wa-check.is-active { background: #ecfdf5; border-color: #047857; }
                .customer-picker__wa-check.is-inactive { color: #b91c1c; background: #fef2f2; border-color: #dc2626; }
                .customer-picker__wa-note {
                    display: inline-block;
                    margin-top: 5px;
                    font-size: 0.8125rem;
                    font-weight: 700;
                }
                .customer-picker__wa-note.is-active { color: #065f46; }
                .customer-picker__wa-note.is-inactive { color: #991b1b; }
                .customer-picker__results {
                    min-height: 250px;
                    max-height: min(50vh, 410px);
                    overflow-y: auto;
                    padding: 14px 18px 8px;
                    background: #f8fafc;
                }
                .customer-picker__result-count {
                    padding: 0 2px 10px;
                    font-size: 0.8125rem;
                    font-weight: 700;
                    color: #334155;
                }
                .customer-picker__row {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    width: 100%;
                    padding: 12px 14px;
                    margin-bottom: 10px;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 12px;
                    background: #ffffff;
                    text-align: left;
                    cursor: pointer;
                    transition: border-color 0.15s ease, background 0.15s ease;
                }
                .customer-picker__row:hover,
                .customer-picker__row:focus-visible {
                    border-color: #1d4ed8;
                    background: #eff6ff;
                    outline: none;
                }
                .customer-picker__row-body {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                }
                .customer-picker__row-top {
                    display: flex;
                    align-items: baseline;
                    gap: 10px;
                    flex-wrap: wrap;
                }
                .customer-picker__row-name {
                    font-size: 1.0625rem;
                    font-weight: 800;
                    color: #0f172a;
                    line-height: 1.25;
                }
                .customer-picker__row-phone {
                    font-size: 0.875rem;
                    font-weight: 700;
                    color: #334155;
                    white-space: nowrap;
                    font-variant-numeric: tabular-nums;
                }
                .customer-picker__row-phone i { color: #15803d; }
                .customer-picker__row-note {
                    font-size: 0.8125rem;
                    color: #475569;
                    font-weight: 500;
                }
                .customer-picker__row-pick {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 7px 12px;
                    border-radius: 8px;
                    background: #eff6ff;
                    border: 1px solid #bfdbfe;
                    color: #1d4ed8;
                    font-size: 0.8125rem;
                    font-weight: 800;
                    flex-shrink: 0;
                }
                .customer-picker__row:hover .customer-picker__row-pick {
                    background: #1d4ed8;
                    border-color: #1d4ed8;
                    color: #ffffff;
                }
                .customer-picker__state,
                .customer-picker__empty {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    min-height: 220px;
                    padding: 20px;
                    text-align: center;
                    color: #1d4ed8;
                }
                .customer-picker__state i { font-size: 1.6rem; }
                .customer-picker__state span {
                    font-size: 0.9375rem;
                    font-weight: 600;
                    color: #334155;
                }
                .customer-picker__state--muted i { color: #64748b; }
                .customer-picker__empty {
                    flex-direction: row;
                    justify-content: flex-start;
                    min-height: 0;
                    padding: 18px;
                    border: 1.5px dashed #94a3b8;
                    border-radius: 12px;
                    background: #ffffff;
                    text-align: left;
                }
                .customer-picker__empty > i {
                    width: 44px;
                    height: 44px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background: #dbeafe;
                    color: #1d4ed8;
                    font-size: 1.15rem;
                    flex-shrink: 0;
                }
                .customer-picker__empty strong {
                    display: block;
                    font-size: 1rem;
                    color: #0f172a;
                }
                .customer-picker__empty span {
                    display: block;
                    margin-top: 3px;
                    font-size: 0.875rem;
                    color: #334155;
                    line-height: 1.4;
                }
                .customer-picker__footer {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    border-top: 1.5px solid #cbd5e1 !important;
                    padding: 14px 22px !important;
                    background: #ffffff;
                }
                .customer-picker__cancel {
                    min-height: 44px;
                    padding: 0 20px !important;
                    border: 1.5px solid #94a3b8 !important;
                    border-radius: 10px !important;
                    background: #ffffff !important;
                    color: #0f172a !important;
                    font-weight: 800 !important;
                    font-size: 0.9375rem !important;
                }
                .customer-picker__footer-right {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .customer-picker__new-hint {
                    font-size: 0.875rem;
                    font-weight: 600;
                    color: #334155;
                }
                .customer-picker__new-btn {
                    min-height: 44px;
                    border-radius: 10px !important;
                    padding: 0 20px !important;
                    background: #1d4ed8 !important;
                    border-color: #1d4ed8 !important;
                    font-size: 0.9375rem !important;
                    font-weight: 800 !important;
                }
                .customer-picker__new-btn:disabled {
                    background: #e2e8f0 !important;
                    border-color: #cbd5e1 !important;
                    color: #475569 !important;
                    opacity: 1 !important;
                }

                /* ── Dark mode ─────────────────────────────────────── */
                body.dark-mode .customer-picker__content {
                    background: #131b2c;
                    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.8);
                }
                body.dark-mode .customer-picker__header {
                    background: #131b2c;
                    border-bottom-color: #334155 !important;
                }
                body.dark-mode .customer-picker__header .btn-close { filter: invert(1) grayscale(1); opacity: .8; }
                body.dark-mode .customer-picker__title { color: #f8fafc; }
                body.dark-mode .customer-picker__subtitle { color: #cbd5e1; }
                body.dark-mode .customer-picker__search {
                    background: #0f172a;
                    border-bottom-color: #334155;
                }
                body.dark-mode .customer-picker__label { color: #f1f5f9; }
                body.dark-mode .customer-picker__label span { color: #cbd5e1; }
                body.dark-mode .customer-picker__input,
                body.dark-mode .customer-picker__country {
                    background: #1e293b !important;
                    border-color: #475569 !important;
                    color: #f8fafc !important;
                }
                body.dark-mode .customer-picker__input::placeholder { color: #94a3b8; }
                body.dark-mode .customer-picker__country-menu {
                    background: #1e293b;
                    border-color: #475569;
                }
                body.dark-mode .customer-picker__country-search { background: #1e293b; }
                body.dark-mode .customer-picker__country-menu .dropdown-item { color: #f1f5f9; }
                body.dark-mode .customer-picker__country-menu .dropdown-item:hover {
                    background: #26354d;
                    color: #ffffff;
                }
                body.dark-mode .customer-picker__wa-check {
                    background: #1e293b;
                    border-color: #475569;
                    color: #4ade80;
                }
                body.dark-mode .customer-picker__wa-note.is-active { color: #4ade80; }
                body.dark-mode .customer-picker__wa-note.is-inactive { color: #fca5a5; }
                body.dark-mode .customer-picker__results { background: #0f172a; }
                body.dark-mode .customer-picker__result-count { color: #cbd5e1; }
                body.dark-mode .customer-picker__row {
                    background: #1e293b;
                    border-color: #475569;
                }
                body.dark-mode .customer-picker__row:hover,
                body.dark-mode .customer-picker__row:focus-visible {
                    background: #26354d;
                    border-color: #60a5fa;
                }
                body.dark-mode .customer-picker__row-name { color: #f8fafc; }
                body.dark-mode .customer-picker__row-phone { color: #e2e8f0; }
                body.dark-mode .customer-picker__row-note { color: #cbd5e1; }
                body.dark-mode .customer-picker__row-pick {
                    background: rgba(37, 99, 235, 0.25);
                    border-color: rgba(96, 165, 250, 0.45);
                    color: #bfdbfe;
                }
                body.dark-mode .customer-picker__state span { color: #cbd5e1; }
                body.dark-mode .customer-picker__empty {
                    background: #1e293b;
                    border-color: #475569;
                }
                body.dark-mode .customer-picker__empty strong { color: #f8fafc; }
                body.dark-mode .customer-picker__empty span { color: #cbd5e1; }
                body.dark-mode .customer-picker__footer {
                    background: #131b2c;
                    border-top-color: #334155 !important;
                }
                body.dark-mode .customer-picker__cancel {
                    background: #1e293b !important;
                    border-color: #475569 !important;
                    color: #f1f5f9 !important;
                }
                body.dark-mode .customer-picker__new-hint { color: #cbd5e1; }
                body.dark-mode .customer-picker__new-btn:disabled {
                    background: #1e293b !important;
                    border-color: #475569 !important;
                    color: #cbd5e1 !important;
                }

                .customer-picker__row.is-kb-active {
                    background: #eff6ff;
                    border-color: #1d4ed8 !important;
                    box-shadow: inset 4px 0 0 #1d4ed8;
                }
                body.dark-mode .customer-picker__row.is-kb-active {
                    background: rgba(37, 99, 235, 0.25);
                    border-color: #60a5fa !important;
                    box-shadow: inset 4px 0 0 #60a5fa;
                }

                @media (max-width: 575.98px) {
                    .customer-picker__search { grid-template-columns: 1fr; padding: 14px 16px; }
                    .customer-picker__footer { flex-direction: column-reverse; align-items: stretch; padding: 12px 16px !important; }
                    .customer-picker__footer-right { justify-content: space-between; }
                    .customer-picker__new-hint { display: none; }
                    .customer-picker__new-btn { width: 100%; }
                    .customer-picker__row-pick span { display: none; }
                }
            `}</style>
        </Modal>
    );
};

export default CustomerModal;
