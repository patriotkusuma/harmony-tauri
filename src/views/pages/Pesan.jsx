import React, { useEffect, useState } from 'react';

// Layout & Custom Hook
import Order from 'layouts/Order';
import { useOrderManagement } from 'hooks/useOrderManagement';

// Organisms
import OrderHeader from 'components/organisms/OrderHeader';
import OrderPackageGrid from 'components/organisms/OrderPackageGrid';
import OrderCustomerBar from 'components/organisms/OrderCustomerBar';
import OrderCartSection from 'components/organisms/OrderCartSection';
import OrderCheckoutSection from 'components/organisms/OrderCheckoutSection';

// Modals
import CustomerModal from 'components/Modals/CustomerModal';
import PaymentModal from 'components/Modals/PaymentModal';
import RFIDAttachLastOrderModal from 'components/Modals/RFIDAttachLastOrderModal';
import ShortcutHelpModal from 'components/molecules/ShortcutHelpModal';

const PESAN_SHORTCUT_GROUPS = [
    {
        title: 'Pelanggan & Aksi Utama',
        items: [
            { label: 'Pilih / tambah pelanggan', keys: ['F2'] },
            { label: 'Cetak struk terakhir', keys: ['F3'] },
            { label: 'Pasang RFID ke pesanan terakhir', keys: ['F4'] },
            { label: 'Cetak nama label cuci', keys: ['F5'] },
            { label: 'Aktif/nonaktif Antar / Jemput', keys: ['F6'] },
            { label: 'Ganti Bayar Nanti / Sekarang', keys: ['F7'] },
            { label: 'Simpan pesanan / lanjut bayar', keys: ['F8'] },
            { label: 'Fokus ubah jumlah di keranjang', keys: ['F9'] },
        ],
    },
    {
        title: 'Katalog & Keranjang (Pindah Panel)',
        items: [
            { label: 'Pindah panel Paket ↔ Keranjang', keys: ['Ctrl+Tab', '`'] },
            { label: 'Fokus panel Paket / Keranjang', keys: ['Ctrl+←', 'Ctrl+→', 'F9'] },
            { label: 'Cari paket cucian', keys: ['/'] },
            { label: 'Pindah kategori (di panel Paket)', keys: ['[', ']'] },
            { label: 'Sorot paket / item keranjang', keys: ['↑', '↓', '←', '→'] },
            { label: 'Tambah paket terpilih', keys: ['Enter', 'Spasi'] },
            { label: 'Ubah qty item keranjang', keys: ['← / →', '+ / -'] },
            { label: 'Ketik qty manual', keys: ['Enter'] },
            { label: 'Kalkulator jumlah item keranjang', keys: ['C'] },
            { label: 'Hapus item / kosongkan keranjang', keys: ['Del', 'Shift+Del'] },
            { label: 'Tutup modal / panduan', keys: ['Esc'] },
            { label: 'Buka panduan pintasan', keys: ['?'] },
        ],
    },
    {
        title: 'Di Dalam Modal',
        items: [
            { label: 'Pilih pelanggan (daftar hasil)', keys: ['↑', '↓', 'Enter'] },
            { label: 'Ganti metode bayar (Tunai/QRIS/TF)', keys: ['Alt+1–3'] },
            { label: 'Konfirmasi bayar & simpan', keys: ['Enter'] },
        ],
    },
];

const Pesan = () => {
    const {
        // State
        cartItems,
        estimasi,
        subTotal,
        category,
        nama,
        telpon,
        idPelanggan,
        pelanggan,
        customerInsights,
        isSearchingCustomers,
        isLunas,
        setIsLunas,
        isCustomerModalOpen,
        isPaymentModalOpen,
        isRFIDAttachOpen,
        valueBayar,
        setValueBayar,
        tipeBayar,
        setTipeBayar,
        antar,
        setAntar,
        gabungBill,
        setGabungBill,
        keterangan,
        setKeterangan,
        isOrderButtonDisabled,
        isSubmitting,
        kode_pesan,

        // Actions
        addCart,
        updateCart,
        removeOneCart,
        clearCart,
        searchCategory,
        searchCustomers,
        selectCustomer,
        selectNewCustomer,
        handlePrintNama,
        fetchAndPrintLastOrder,
        submitOrder,
        handleOrderSubmission,
        toggleCustomerModal,
        togglePaymentModal,
        toggleRFIDAttach,
        sendConfirmationWA,
    } = useOrderManagement();

    const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
    const [activePane, setActivePane] = useState('catalog'); // 'catalog' | 'cart'

    useEffect(() => {
        const handlePaneAndHelpKey = (e) => {
            if (e.key === 'Escape' && shortcutHelpOpen) {
                e.preventDefault();
                setShortcutHelpOpen(false);
                return;
            }
            const anyModalOpen = Boolean(
                shortcutHelpOpen ||
                isCustomerModalOpen ||
                isPaymentModalOpen ||
                isRFIDAttachOpen ||
                document.querySelector('.modal.show') ||
                document.querySelector('.swal2-container')
            );
            if (anyModalOpen) return;

            const target = document.activeElement;
            const tag = target?.tagName;
            const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || Boolean(target?.isContentEditable);

            // Ctrl+Tab (bekerja langsung di Tauri WebView; di browser pakai ` atau Ctrl+←/→)
            if (e.ctrlKey && !e.altKey && !e.metaKey && e.key === 'Tab') {
                e.preventDefault();
                if (isTyping) target.blur();
                setActivePane((prev) => (prev === 'catalog' ? 'cart' : 'catalog'));
                return;
            }
            // Backtick (`) tepat di atas Tab — aman dari shortcut OS Linux/Windows
            if (e.key === '`' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setActivePane((prev) => (prev === 'catalog' ? 'cart' : 'catalog'));
                return;
            }
            // Ctrl + ← / → untuk langsung lompat ke Paket atau Keranjang
            if (e.ctrlKey && !e.altKey && !e.metaKey && e.key === 'ArrowRight') {
                e.preventDefault();
                if (isTyping) target.blur();
                setActivePane('cart');
                return;
            }
            if (e.ctrlKey && !e.altKey && !e.metaKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                if (isTyping) target.blur();
                setActivePane('catalog');
                return;
            }
            // F9 langsung aktifkan panel keranjang
            if (e.key === 'F9') {
                e.preventDefault();
                if (isTyping) target.blur();
                setActivePane('cart');
                return;
            }
            if (!isTyping && e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                setShortcutHelpOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handlePaneAndHelpKey);
        return () => window.removeEventListener('keydown', handlePaneAndHelpKey);
    }, [shortcutHelpOpen, isCustomerModalOpen, isPaymentModalOpen, isRFIDAttachOpen]);

    return (
        <Order>
            <div className="kasir-surface">
                <div className="kasir-page">
                    <div className="kasir-workspace">
                        {/* Kiri: Header/shortcut sejajar di atas katalog paket */}
                        <div className="kasir-workspace__catalog">
                            <OrderHeader
                                kodePesan={kode_pesan}
                                onPrintNama={handlePrintNama}
                                onPrintLastOrder={fetchAndPrintLastOrder}
                                onRFIDAttach={toggleRFIDAttach}
                                onOpenShortcuts={() => setShortcutHelpOpen(true)}
                            />

                            <div className="kasir-workspace__catalog-grid">
                                <OrderPackageGrid
                                    categories={category}
                                    cartItems={cartItems}
                                    onAddCart={addCart}
                                    onSearch={searchCategory}
                                    isActivePane={activePane === 'catalog'}
                                    onActivatePane={() => setActivePane('catalog')}
                                />
                            </div>
                        </div>

                        {/* Kanan: Langsung naik paling atas — pelanggan, keranjang, pembayaran */}
                        <aside className="kasir-workspace__order" aria-label="Panel pesanan">
                            <div className="kasir-ticket">
                                <OrderCustomerBar
                                    nama={nama}
                                    telpon={telpon}
                                    customerInsights={customerInsights}
                                    isExistingCustomer={Boolean(idPelanggan)}
                                    onChoose={toggleCustomerModal}
                                />

                                <OrderCartSection
                                    cartItems={cartItems}
                                    onUpdateCart={updateCart}
                                    onRemoveCart={removeOneCart}
                                    onClearCart={clearCart}
                                    categories={category}
                                    isActivePane={activePane === 'cart'}
                                    onActivatePane={() => setActivePane('cart')}
                                />

                                <OrderCheckoutSection
                                    nama={nama}
                                    telpon={telpon}
                                    estimasi={estimasi}
                                    subTotal={subTotal}
                                    isLunas={isLunas}
                                    setIsLunas={setIsLunas}
                                    antar={antar}
                                    setAntar={setAntar}
                                    gabungBill={gabungBill}
                                    setGabungBill={setGabungBill}
                                    keterangan={keterangan}
                                    setKeterangan={setKeterangan}
                                    onSubmitOrder={handleOrderSubmission}
                                    isOrderDisabled={isOrderButtonDisabled}
                                    isSubmitting={isSubmitting}
                                    onSendConfirmation={sendConfirmationWA}
                                    customerInsights={customerInsights}
                                    cartItems={cartItems}
                                />
                            </div>
                        </aside>
                    </div>
                </div>
            </div>

            {/* Modals */}
            <CustomerModal
                isOpen={isCustomerModalOpen}
                toggle={toggleCustomerModal}
                pelanggan={pelanggan}
                isSearchingCustomers={isSearchingCustomers}
                onSearch={searchCustomers}
                onSelectCustomer={selectCustomer}
                onUseNewCustomer={selectNewCustomer}
            />

            <RFIDAttachLastOrderModal
                isOpen={isRFIDAttachOpen}
                toggle={toggleRFIDAttach}
            />

            <PaymentModal
                isOpen={isPaymentModalOpen}
                toggle={togglePaymentModal}
                valueBayar={valueBayar}
                setValueBayar={setValueBayar}
                tipeBayar={tipeBayar}
                setTipeBayar={setTipeBayar}
                subTotal={subTotal}
                nama={nama}
                isSubmitting={isSubmitting}
                onSubmitPayment={submitOrder}
            />

            <ShortcutHelpModal
                isOpen={shortcutHelpOpen}
                toggle={() => setShortcutHelpOpen((prev) => !prev)}
                title="Pintasan Keyboard — Buat Pesanan"
                groups={PESAN_SHORTCUT_GROUPS}
            />

            <style>{`
                /* Kanvas matte tenang agar mata tidak cepat lelah saat shift panjang */
                .kasir-surface {
                    margin: -26px -1.5rem -3rem;
                    padding: 10px 1.5rem 12px;
                    min-height: calc(100vh - 74px);
                    background: #e9eef5;
                    border-top-left-radius: 20px;
                    border-top-right-radius: 20px;
                    box-shadow: 0 -4px 20px rgba(15, 23, 42, .08);
                    color: #0f172a;
                }
                .kasir-page {
                    max-width: 1760px;
                    margin: 0 auto;
                }
                .kasir-workspace {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) 460px;
                    gap: 14px;
                    height: calc(100vh - 96px);
                    min-height: 520px;
                    align-items: stretch;
                }
                .kasir-workspace > * { min-height: 0; }
                .kasir-workspace__catalog {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    min-width: 0;
                    min-height: 0;
                    height: 100%;
                }
                .kasir-workspace__catalog-grid {
                    flex: 1;
                    min-height: 0;
                    min-width: 0;
                }
                .kasir-workspace__order {
                    display: flex;
                    min-width: 0;
                    min-height: 0;
                    height: 100%;
                }
                .kasir-ticket {
                    --kasir-radius: 16px;
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                    min-width: 0;
                    min-height: 0;
                    background: #ffffff;
                    border: 1.5px solid #cbd5e1;
                    border-radius: var(--kasir-radius);
                    box-shadow: 0 8px 24px -12px rgba(15, 23, 42, .14);
                }
                .kasir-ticket > .kasir-cust {
                    border-top-left-radius: calc(var(--kasir-radius) - 2px);
                    border-top-right-radius: calc(var(--kasir-radius) - 2px);
                }
                .kasir-ticket > .kasir-co {
                    border-bottom-left-radius: calc(var(--kasir-radius) - 2px);
                    border-bottom-right-radius: calc(var(--kasir-radius) - 2px);
                }

                /* Fokus keyboard tegas & mudah terlihat */
                .kasir-surface button:focus-visible,
                .kasir-surface input:focus-visible,
                .kasir-surface textarea:focus-visible {
                    outline: 3px solid #2563eb;
                    outline-offset: 2px;
                }

                /* ── Dark mode ─────────────────────────────────────── */
                body.dark-mode .kasir-surface {
                    background: #0b1120;
                    color: #f1f5f9;
                    box-shadow: 0 -4px 20px rgba(0, 0, 0, .4);
                }
                body.dark-mode .kasir-ticket {
                    background: #131b2c;
                    border-color: #334155;
                    box-shadow: 0 12px 32px -16px rgba(0, 0, 0, .85);
                }
                body.dark-mode .kasir-surface button:focus-visible,
                body.dark-mode .kasir-surface input:focus-visible,
                body.dark-mode .kasir-surface textarea:focus-visible {
                    outline-color: #60a5fa;
                }

                @media (max-height: 820px) and (min-width: 992px) {
                    .kasir-surface {
                        padding-top: 8px;
                        padding-bottom: 10px;
                    }
                    .kasir-workspace {
                        height: calc(100vh - 92px);
                        min-height: 500px;
                    }
                    .kasir-workspace__catalog { gap: 10px; }
                    .kasir-cust { padding: 8px 12px; }
                    .kasir-cust--selected { gap: 6px; }
                    .kasir-cust--empty { min-height: 58px; padding: 8px 12px; }
                    .kasir-cart__head { padding: 7px 12px; }
                }
                @media (max-width: 1279.98px) {
                    .kasir-workspace {
                        grid-template-columns: minmax(0, 1fr) 416px;
                        gap: 14px;
                    }
                }
                @media (max-width: 991.98px) {
                    .kasir-workspace {
                        grid-template-columns: 1fr;
                        height: auto;
                        min-height: 0;
                    }
                    .kasir-workspace__catalog { height: auto; }
                    .kasir-workspace__catalog-grid { height: auto; }
                    .kasir-workspace__order { height: auto; }
                    .kasir-ticket { --kasir-radius: 16px; }
                }
                @media (max-width: 767.98px) {
                    .kasir-surface {
                        margin: -4px -1rem 0;
                        padding: 10px 1rem 14px;
                        border-top-left-radius: 16px;
                        border-top-right-radius: 16px;
                    }
                }
                @media (max-width: 575.98px) {
                    .kasir-workspace { gap: 12px; }
                }
            `}</style>
        </Order>
    );
};

export default Pesan;
