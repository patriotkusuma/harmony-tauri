import React from "react";
import dayjs from "dayjs";
import { useOrderStore } from "store/orderStore";

const STATUS_TABS = [
  { value: "", label: "Semua Status", icon: "fas fa-layer-group" },
  { value: "cuci", label: "Sedang Dicuci", icon: "fas fa-soap" },
  { value: "selesai", label: "Siap Diambil", icon: "fas fa-check-double" },
  { value: "diambil", label: "Sudah Diambil", icon: "fas fa-box-open" },
  { value: "batal", label: "Dibatalkan", icon: "fas fa-ban" },
];

const OrderFilter = () => {
  const filters = useOrderStore((state) => state.filters);
  const setFilters = useOrderStore((state) => state.setFilters);
  const resetFilters = useOrderStore((state) => state.resetFilters);
  const viewMode = useOrderStore((state) => state.viewMode);

  const hasActiveFilter = Boolean(
    filters.status || filters.search || filters.dateFrom || filters.dateTo
  );

  const applyDatePreset = (preset) => {
    const today = dayjs().format("YYYY-MM-DD");
    if (preset === "today") {
      setFilters({ dateFrom: today, dateTo: today, page: 1 });
    } else if (preset === "yesterday") {
      const y = dayjs().subtract(1, "day").format("YYYY-MM-DD");
      setFilters({ dateFrom: y, dateTo: y, page: 1 });
    } else if (preset === "7d") {
      const start = dayjs().subtract(6, "day").format("YYYY-MM-DD");
      setFilters({ dateFrom: start, dateTo: today, page: 1 });
    }
  };

  const todayStr = dayjs().format("YYYY-MM-DD");
  const yesterdayStr = dayjs().subtract(1, "day").format("YYYY-MM-DD");
  const weekStr = dayjs().subtract(6, "day").format("YYYY-MM-DD");

  const activePreset =
    filters.dateFrom === todayStr && filters.dateTo === todayStr
      ? "today"
      : filters.dateFrom === yesterdayStr && filters.dateTo === yesterdayStr
        ? "yesterday"
        : filters.dateFrom === weekStr && filters.dateTo === todayStr
          ? "7d"
          : "";

  return (
    <section className="rw-filter" aria-label="Filter transaksi">
      {/* Baris 1: Tab Status 1-Klik */}
      <div className="rw-filter__top">
        <div className="rw-tabs" role="tablist" aria-label="Filter status pesanan">
          {STATUS_TABS.map((tab) => {
            const active = (filters.status || "") === tab.value;
            return (
              <button
                key={tab.value || "all"}
                type="button"
                role="tab"
                aria-selected={active}
                className={`rw-tab ${active ? "is-active" : ""}`}
                onClick={() => setFilters({ status: tab.value, page: 1 })}
              >
                <i className={tab.icon} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="rw-presets" role="group" aria-label="Pilihan tanggal cepat">
          <button
            type="button"
            className={`rw-preset ${activePreset === "today" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("today")}
          >
            Hari Ini
          </button>
          <button
            type="button"
            className={`rw-preset ${activePreset === "yesterday" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("yesterday")}
          >
            Kemarin
          </button>
          <button
            type="button"
            className={`rw-preset ${activePreset === "7d" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("7d")}
          >
            7 Hari
          </button>
          {hasActiveFilter && (
            <button
              type="button"
              className="rw-preset rw-preset--reset"
              onClick={resetFilters}
              title="Hapus semua filter pencarian"
            >
              <i className="fas fa-times" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Baris 2: Cari, Tanggal, Tampilkan */}
      <div className="rw-filter__grid">
        <div className="rw-field rw-field--search">
          <label htmlFor="search-input" className="rw-label">
            Cari Kode Pesanan / Nama Pelanggan
          </label>
          <div className="rw-search">
            <i className="fas fa-search rw-search__icon" aria-hidden="true" />
            <input
              id="search-input"
              type="text"
              className="rw-input rw-input--search"
              value={filters.search || ""}
              onChange={(e) => setFilters({ search: e.target.value, page: 1 })}
              placeholder="Ketik kode nota, nama, atau nomor HP..."
            />
            {filters.search ? (
              <button
                type="button"
                className="rw-search__clear"
                onClick={() => setFilters({ search: "", page: 1 })}
                aria-label="Hapus kata kunci pencarian"
              >
                <i className="fas fa-times" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            ) : (
              <kbd className="rw-search__key" title="Tekan / untuk langsung mencari">/</kbd>
            )}
          </div>
        </div>

        <div className="rw-field">
          <label htmlFor="rw-date-from" className="rw-label">Dari Tanggal</label>
          <input
            id="rw-date-from"
            type="date"
            className="rw-input"
            value={filters.dateFrom || ""}
            onChange={(e) => setFilters({ dateFrom: e.target.value || null, page: 1 })}
          />
        </div>

        <div className="rw-field">
          <label htmlFor="rw-date-to" className="rw-label">Sampai Tanggal</label>
          <input
            id="rw-date-to"
            type="date"
            className="rw-input"
            value={filters.dateTo || ""}
            onChange={(e) => setFilters({ dateTo: e.target.value || null, page: 1 })}
          />
        </div>

        <div className="rw-field rw-field--perpage">
          <label htmlFor="rw-per-page" className="rw-label">Tampilkan</label>
          <select
            id="rw-per-page"
            value={filters.rowPerPage}
            onChange={(e) => setFilters({ rowPerPage: Number(e.target.value), page: 1 })}
            className="rw-input"
          >
            {viewMode === "list" ? (
              <>
                <option value="10">10 baris</option>
                <option value="25">25 baris</option>
                <option value="50">50 baris</option>
              </>
            ) : (
              <>
                <option value="12">12 kartu</option>
                <option value="24">24 kartu</option>
                <option value="36">36 kartu</option>
              </>
            )}
          </select>
        </div>
      </div>

      <style>{`
        .rw-filter {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 11px 14px;
          margin-bottom: 12px;
          background: #ffffff;
          border: 1.5px solid #cbd5e1;
          border-radius: 12px;
        }
        .rw-filter__top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .rw-tabs {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }
        .rw-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 11px;
          border-radius: 8px;
          border: 1.5px solid #cbd5e1;
          background: #f8fafc;
          color: #1e293b;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .rw-tab:hover {
          background: #eff6ff;
          border-color: #2563eb;
          color: #1d4ed8;
        }
        .rw-tab.is-active {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #ffffff;
        }
        .rw-presets {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .rw-preset {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 32px;
          padding: 0 10px;
          border-radius: 7px;
          border: 1.5px solid #94a3b8;
          background: #ffffff;
          color: #1e293b;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
        }
        .rw-preset:hover {
          background: #eff6ff;
          border-color: #1d4ed8;
          color: #1d4ed8;
        }
        .rw-preset.is-active {
          background: #dbeafe;
          border-color: #1d4ed8;
          color: #1e3a8a;
        }
        .rw-preset--reset {
          background: #fef2f2;
          border-color: #f87171;
          color: #991b1b;
        }
        .rw-preset--reset:hover {
          background: #fee2e2;
          border-color: #dc2626;
          color: #7f1d1d;
        }
        .rw-filter__grid {
          display: grid;
          grid-template-columns: minmax(260px, 1.8fr) minmax(160px, 1fr) minmax(160px, 1fr) minmax(130px, 0.7fr);
          gap: 12px;
          align-items: end;
        }
        .rw-field {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .rw-label {
          margin-bottom: 4px;
          font-size: 0.75rem;
          font-weight: 700;
          color: #334155;
        }
        .rw-input {
          width: 100%;
          height: 37px;
          padding: 0 10px;
          border: 1.5px solid #94a3b8;
          border-radius: 9px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 0.84rem;
          font-weight: 600;
        }
        .rw-input:focus {
          outline: none;
          background: #ffffff;
          border-color: #1d4ed8;
          box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2);
        }
        .rw-search {
          position: relative;
          display: flex;
          align-items: center;
        }
        .rw-search__icon {
          position: absolute;
          left: 13px;
          color: #475569;
          font-size: 0.95rem;
          pointer-events: none;
        }
        .rw-input--search {
          padding-left: 38px;
          padding-right: 76px;
        }
        .rw-search__clear {
          position: absolute;
          right: 6px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 30px;
          padding: 0 9px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          background: #e2e8f0;
          color: #0f172a;
          font-size: 0.75rem;
          font-weight: 800;
          cursor: pointer;
        }
        .rw-search__key {
          position: absolute;
          right: 10px;
          min-width: 24px;
          height: 24px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          background: #e2e8f0;
          border: 1px solid #cbd5e1;
          color: #334155;
          font-size: 0.75rem;
          font-weight: 800;
          font-family: inherit;
          pointer-events: none;
        }

        /* Dark mode */
        body.dark-mode .rw-filter {
          background: #131b2c;
          border-color: #334155;
        }
        body.dark-mode .rw-tab {
          background: #1e293b;
          border-color: #475569;
          color: #e2e8f0;
        }
        body.dark-mode .rw-tab.is-active {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }
        body.dark-mode .rw-preset {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }
        body.dark-mode .rw-preset.is-active {
          background: rgba(37, 99, 235, 0.3);
          border-color: #60a5fa;
          color: #dbeafe;
        }
        body.dark-mode .rw-preset--reset {
          background: rgba(185, 28, 28, 0.25);
          border-color: #ef4444;
          color: #fee2e2;
        }
        body.dark-mode .rw-label { color: #f1f5f9; }
        body.dark-mode .rw-input {
          background: #0f172a;
          border-color: #475569;
          color: #f8fafc;
        }
        body.dark-mode .rw-search__icon { color: #cbd5e1; }
        body.dark-mode .rw-search__clear,
        body.dark-mode .rw-search__key {
          background: #1e293b;
          border-color: #475569;
          color: #f1f5f9;
        }

        @media (max-width: 991.98px) {
          .rw-filter__grid {
            grid-template-columns: 1fr 1fr;
          }
          .rw-field--search { grid-column: span 2; }
        }
        @media (max-width: 575.98px) {
          .rw-filter__grid { grid-template-columns: 1fr; }
          .rw-field--search { grid-column: span 1; }
        }
      `}</style>
    </section>
  );
};

export default OrderFilter;
