import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dayjs from "dayjs";
import "assets/css/harmony-datepicker.css";

const SUPPORTED_TYPES = new Set(["date", "datetime-local", "time"]);

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
const WEEKDAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const TIME_PRESETS = ["08:00", "12:00", "17:00", "20:00"];

const pad2 = (n) => String(n).padStart(2, "0");

function isEligibleInput(el) {
  if (!el || el.tagName !== "INPUT") return false;
  if (!SUPPORTED_TYPES.has(el.type)) return false;
  if (el.disabled || el.readOnly) return false;
  if (el.dataset?.nativePicker === "true") return false;
  return true;
}

function setNativeInputValue(input, nextValue) {
  if (!input || !document.body.contains(input)) return;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  if (!setter) return;
  setter.call(input, nextValue);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function parseInputValue(type, raw) {
  const now = dayjs();
  if (!raw) {
    return {
      hasDate: false,
      date: now.startOf("day"),
      hour: now.hour(),
      minute: now.minute(),
    };
  }
  if (type === "time") {
    const m = /^(\d{1,2}):(\d{2})/.exec(raw);
    return {
      hasDate: true,
      date: now.startOf("day"),
      hour: m ? Math.min(23, Math.max(0, Number(m[1]))) : now.hour(),
      minute: m ? Math.min(59, Math.max(0, Number(m[2]))) : now.minute(),
    };
  }
  const parsed = dayjs(raw);
  if (!parsed.isValid()) {
    return {
      hasDate: false,
      date: now.startOf("day"),
      hour: now.hour(),
      minute: now.minute(),
    };
  }
  return {
    hasDate: true,
    date: parsed.startOf("day"),
    hour: parsed.hour(),
    minute: parsed.minute(),
  };
}

function formatForInput(type, dateObj, hour, minute) {
  if (type === "time") return `${pad2(hour)}:${pad2(minute)}`;
  if (type === "datetime-local") return `${dateObj.format("YYYY-MM-DD")}T${pad2(hour)}:${pad2(minute)}`;
  return dateObj.format("YYYY-MM-DD");
}

function parseBoundaryDate(raw) {
  if (!raw) return null;
  const parsed = dayjs(raw.length > 10 ? raw.slice(0, 10) : raw);
  return parsed.isValid() ? parsed.startOf("day") : null;
}

function buildCalendarCells(viewDate) {
  const startOfMonth = viewDate.startOf("month");
  // Monday = 0 ... Sunday = 6
  const startOffset = (startOfMonth.day() + 6) % 7;
  const firstCell = startOfMonth.subtract(startOffset, "day");
  return Array.from({ length: 42 }, (_, idx) => {
    const d = firstCell.add(idx, "day");
    return {
      date: d,
      key: d.format("YYYY-MM-DD"),
      day: d.date(),
      isOutside: d.month() !== viewDate.month(),
      isSunday: d.day() === 0,
    };
  });
}

function computePosition(anchorEl, popoverEl) {
  if (!anchorEl || !popoverEl) return { top: -9999, left: -9999 };
  const rect = anchorEl.getBoundingClientRect();
  const popRect = popoverEl.getBoundingClientRect();
  const margin = 8;
  const gap = 6;

  let top = rect.bottom + gap;
  if (top + popRect.height > window.innerHeight - margin) {
    const above = rect.top - popRect.height - gap;
    top = above >= margin ? above : Math.max(margin, window.innerHeight - popRect.height - margin);
  }

  let left = rect.left;
  if (left + popRect.width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - popRect.width - margin);
  }
  if (left < margin) left = margin;

  return { top: Math.round(top), left: Math.round(left) };
}

const GlobalDateTimePicker = () => {
  const [active, setActive] = useState(null);
  // active = { input, type, minDate, maxDate }
  const [selectedDate, setSelectedDate] = useState(() => dayjs().startOf("day"));
  const [hasSelection, setHasSelection] = useState(false);
  const [viewDate, setViewDate] = useState(() => dayjs().startOf("month"));
  const [viewMode, setViewMode] = useState("days"); // "days" | "months"
  const [hour, setHour] = useState(() => dayjs().hour());
  const [minute, setMinute] = useState(() => dayjs().minute());
  const [coords, setCoords] = useState({ top: -9999, left: -9999 });

  const popoverRef = useRef(null);
  const hourColRef = useRef(null);
  const minColRef = useRef(null);
  const activeInputRef = useRef(null);

  activeInputRef.current = active?.input || null;

  const closePicker = useCallback(() => {
    setActive(null);
    setViewMode("days");
  }, []);

  const openForInput = useCallback((input) => {
    if (!isEligibleInput(input)) return;
    const type = input.type;
    const parsed = parseInputValue(type, input.value);
    setSelectedDate(parsed.date);
    setHasSelection(parsed.hasDate);
    setViewDate(parsed.date.startOf("month"));
    setViewMode("days");
    setHour(parsed.hour);
    setMinute(parsed.minute);
    setActive({
      input,
      type,
      minDate: type === "time" ? null : parseBoundaryDate(input.min),
      maxDate: type === "time" ? null : parseBoundaryDate(input.max),
    });
  }, []);

  const updatePosition = useCallback(() => {
    if (!active?.input || !popoverRef.current) return;
    if (!document.body.contains(active.input)) {
      closePicker();
      return;
    }
    setCoords(computePosition(active.input, popoverRef.current));
  }, [active, closePicker]);

  useLayoutEffect(() => {
    if (active) {
      updatePosition();
    }
  }, [active, viewMode, updatePosition]);

  // Auto-scroll kolom jam & menit ke nilai terpilih saat dibuka
  useEffect(() => {
    if (!active || active.type === "date") return;
    const scrollCol = (colEl, value) => {
      if (!colEl) return;
      const target = colEl.querySelector(`[data-val="${value}"]`);
      if (target) {
        colEl.scrollTop = Math.max(0, target.offsetTop - colEl.clientHeight / 2 + target.offsetHeight / 2);
      }
    };
    const id = requestAnimationFrame(() => {
      scrollCol(hourColRef.current, hour);
      scrollCol(minColRef.current, minute);
    });
    return () => cancelAnimationFrame(id);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  // Intersepsi global semua <input type="date | datetime-local | time">
  useEffect(() => {
    const handleClick = (e) => {
      const target = e.target;
      if (popoverRef.current && popoverRef.current.contains(target)) return;
      const label = target?.closest?.("label");
      if (label && activeInputRef.current && label.control === activeInputRef.current) return;
      if (isEligibleInput(target)) {
        e.preventDefault();
        if (activeInputRef.current === target) {
          closePicker();
        } else {
          openForInput(target);
        }
        return;
      }
      if (activeInputRef.current && target !== activeInputRef.current) {
        closePicker();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && activeInputRef.current) {
        e.preventDefault();
        e.stopPropagation();
        closePicker();
        return;
      }
      if (isEligibleInput(e.target) && (e.key === "Enter" || e.key === " " || e.key === "F4" || e.key === "ArrowDown")) {
        e.preventDefault();
        openForInput(e.target);
      }
    };

    const handleScrollOrResize = (e) => {
      if (!activeInputRef.current) return;
      if (popoverRef.current && e.target instanceof Node && popoverRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    // Patch showPicker() agar panggilan programatik juga memanggil picker bertema Harmony
    const proto = window.HTMLInputElement.prototype;
    const origShowPicker = proto.showPicker;
    if (typeof origShowPicker === "function") {
      proto.showPicker = function patchedShowPicker(...args) {
        if (isEligibleInput(this)) {
          openForInput(this);
          return;
        }
        return origShowPicker.apply(this, args);
      };
    }

    document.addEventListener("click", handleClick, true);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      if (typeof origShowPicker === "function") {
        proto.showPicker = origShowPicker;
      }
    };
  }, [openForInput, closePicker, updatePosition]);

  const calendarCells = useMemo(() => buildCalendarCells(viewDate), [viewDate]);
  const todayKey = dayjs().format("YYYY-MM-DD");
  const selectedKey = hasSelection ? selectedDate.format("YYYY-MM-DD") : "";

  const isDateDisabled = useCallback(
    (d) => {
      if (!active) return false;
      if (active.minDate && d.isBefore(active.minDate, "day")) return true;
      if (active.maxDate && d.isAfter(active.maxDate, "day")) return true;
      return false;
    },
    [active]
  );

  const handlePickDay = (dateObj) => {
    if (!active || isDateDisabled(dateObj)) return;
    setSelectedDate(dateObj);
    setHasSelection(true);
    setViewDate(dateObj.startOf("month"));
    if (active.type === "date") {
      setNativeInputValue(active.input, formatForInput("date", dateObj, hour, minute));
      closePicker();
    }
  };

  const handleApply = () => {
    if (!active) return;
    const baseDate = hasSelection ? selectedDate : dayjs().startOf("day");
    setNativeInputValue(active.input, formatForInput(active.type, baseDate, hour, minute));
    closePicker();
  };

  const handleNowOrToday = () => {
    if (!active) return;
    const now = dayjs();
    const today = now.startOf("day");
    if (active.type !== "time" && isDateDisabled(today)) return;
    setSelectedDate(today);
    setHasSelection(true);
    setViewDate(today.startOf("month"));
    setHour(now.hour());
    setMinute(now.minute());
    setNativeInputValue(active.input, formatForInput(active.type, today, now.hour(), now.minute()));
    closePicker();
  };

  const handleClear = () => {
    if (!active) return;
    setNativeInputValue(active.input, "");
    closePicker();
  };

  if (!active) return null;

  const isDateOnly = active.type === "date";
  const isTimeOnly = active.type === "time";
  const isDateTime = active.type === "datetime-local";

  const isTodayDisabled = Boolean(active && !isTimeOnly && isDateDisabled(dayjs().startOf("day")));

  const previewText = isTimeOnly
    ? `${pad2(hour)}:${pad2(minute)}`
    : `${DAYS_SHORT[selectedDate.day()]}, ${selectedDate.date()} ${MONTHS_SHORT[selectedDate.month()]} ${selectedDate.year()} · ${pad2(hour)}:${pad2(minute)}`;

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={isTimeOnly ? "Pilih Jam" : isDateTime ? "Pilih Tanggal & Jam" : "Pilih Tanggal"}
      className={`hdp-popover ${isTimeOnly ? "hdp-popover--time" : isDateTime ? "hdp-popover--datetime" : "hdp-popover--date"}`}
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
      // Mencegah focus-trap modal Bootstrap mencuri fokus saat klik tombol popover
      onMouseDown={(e) => e.preventDefault()}
    >
      {!isDateOnly && (
        <div className="hdp-preview">
          <span className="hdp-preview__label">{isTimeOnly ? "Waktu Dipilih" : "Tanggal & Jam"}</span>
          <span className="hdp-preview__value">{previewText}</span>
        </div>
      )}

      <div className="hdp-body">
        {!isTimeOnly && (
          <div className="hdp-cal">
            <div className="hdp-cal__head">
              <button
                type="button"
                className="hdp-nav-btn"
                title={viewMode === "days" ? "Bulan sebelumnya" : "Tahun sebelumnya"}
                onClick={() =>
                  setViewDate((prev) => (viewMode === "days" ? prev.subtract(1, "month") : prev.subtract(1, "year")))
                }
              >
                <i className="fas fa-chevron-left" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="hdp-month-btn"
                title={viewMode === "days" ? "Pilih bulan & tahun" : "Kembali ke kalender"}
                onClick={() => setViewMode((m) => (m === "days" ? "months" : "days"))}
              >
                <span>
                  {viewMode === "days"
                    ? `${MONTHS_ID[viewDate.month()]} ${viewDate.year()}`
                    : `${viewDate.year()}`}
                </span>
                <i className={`fas fa-chevron-${viewMode === "days" ? "down" : "up"}`} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="hdp-nav-btn"
                title={viewMode === "days" ? "Bulan berikutnya" : "Tahun berikutnya"}
                onClick={() =>
                  setViewDate((prev) => (viewMode === "days" ? prev.add(1, "month") : prev.add(1, "year")))
                }
              >
                <i className="fas fa-chevron-right" aria-hidden="true" />
              </button>
            </div>

            {viewMode === "days" ? (
              <>
                <div className="hdp-weekdays">
                  {WEEKDAYS_ID.map((wd, idx) => (
                    <div key={wd} className={`hdp-weekday${idx === 6 ? " is-sun" : ""}`}>
                      {wd}
                    </div>
                  ))}
                </div>
                <div className="hdp-days">
                  {calendarCells.map((cell) => {
                    const isSelected = cell.key === selectedKey;
                    const isToday = cell.key === todayKey;
                    const disabled = isDateDisabled(cell.date);
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        disabled={disabled}
                        className={[
                          "hdp-day",
                          cell.isOutside ? "is-outside" : "",
                          cell.isSunday ? "is-sun" : "",
                          isToday ? "is-today" : "",
                          isSelected ? "is-selected" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        onClick={() => handlePickDay(cell.date)}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="hdp-months">
                {MONTHS_SHORT.map((mLabel, mIdx) => {
                  const isActiveMonth = viewDate.month() === mIdx;
                  return (
                    <button
                      key={mLabel}
                      type="button"
                      className={`hdp-month-cell${isActiveMonth ? " is-active" : ""}`}
                      onClick={() => {
                        setViewDate((prev) => prev.month(mIdx));
                        setViewMode("days");
                      }}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!isDateOnly && (
          <div className="hdp-time">
            <div className="hdp-time__title">
              <span>Jam</span>
              <span>Menit</span>
            </div>
            <div className="hdp-time__cols">
              <div className="hdp-time__col" ref={hourColRef}>
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    data-val={h}
                    className={`hdp-time__opt${hour === h ? " is-selected" : ""}`}
                    onClick={() => setHour(h)}
                  >
                    {pad2(h)}
                  </button>
                ))}
              </div>
              <div className="hdp-time__col" ref={minColRef}>
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-val={m}
                    className={`hdp-time__opt${minute === m ? " is-selected" : ""}`}
                    onClick={() => setMinute(m)}
                  >
                    {pad2(m)}
                  </button>
                ))}
              </div>
            </div>

            {isTimeOnly && (
              <div className="hdp-time__presets">
                {TIME_PRESETS.map((preset) => {
                  const [ph, pm] = preset.split(":").map(Number);
                  return (
                    <button
                      key={preset}
                      type="button"
                      className="hdp-preset-btn"
                      onClick={() => {
                        setHour(ph);
                        setMinute(pm);
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="hdp-foot">
        <div className="hdp-foot__left">
          <button
            type="button"
            className="hdp-btn hdp-btn--ghost"
            disabled={isTodayDisabled}
            onClick={handleNowOrToday}
          >
            {isDateOnly ? "Hari Ini" : "Sekarang"}
          </button>
          <button type="button" className="hdp-btn hdp-btn--danger" onClick={handleClear}>
            Hapus
          </button>
        </div>
        {isDateOnly ? (
          <button type="button" className="hdp-btn hdp-btn--ghost" onClick={closePicker}>
            Tutup
          </button>
        ) : (
          <button type="button" className="hdp-btn hdp-btn--primary" onClick={handleApply}>
            Terapkan
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};

export default GlobalDateTimePicker;
