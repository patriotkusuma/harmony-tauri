import React from 'react';
import { useCashierAudit } from 'hooks/useCashierAudit';
import ShiftSummaryCard from 'components/organisms/cashier/ShiftSummaryCard';
import ShiftHistoryTable from 'components/organisms/cashier/ShiftHistoryTable';
import ShiftModals from 'components/organisms/cashier/ShiftModals';

const CashierAudit = () => {
  const {
    activeShift,
    isPrivileged,
    historyItems,
    summaryStats,
    selectedShiftDetail,
    loadingActive,
    loadingHistory,
    submitting,
    filters,
    setFilters,
    fetchShiftHistory,
    refreshAll,

    openModal,
    setOpenModal,
    openForm,
    setOpenForm,
    handleOpenShift,

    mutationModal,
    setMutationModal,
    mutationForm,
    setMutationForm,
    handleAddMutation,

    closeModal,
    setCloseModal,
    denominations,
    updateDenominationQty,
    denominationTotal,
    manualActualCash,
    setManualActualCash,
    effectiveActualCash,
    closingNotes,
    setClosingNotes,
    resetCloseForm,
    handleCloseShift,

    detailModal,
    setDetailModal,
    handleOpenDetail,
    handleReviewShift,
  } = useCashierAudit();

  const handleFilterChange = (key, val) => {
    const next = { ...filters, [key]: val, page: 1 };
    setFilters(next);
    fetchShiftHistory(next);
  };

  const handleOpenMutationModal = () => {
    setMutationForm({
      mutation_type: 'OUT',
      category: 'Operasional Laci',
      amount: '',
      description: '',
    });
    setMutationModal(true);
  };

  return (
    <>
      <ShiftSummaryCard
        activeShift={activeShift}
        summaryStats={summaryStats}
        loadingActive={loadingActive}
        loadingHistory={loadingHistory}
        onRefresh={refreshAll}
        onOpenShiftModal={() => setOpenModal(true)}
        onOpenMutationModal={handleOpenMutationModal}
        onOpenCloseModal={() => setCloseModal(true)}
        onOpenDetail={handleOpenDetail}
      />

      <ShiftHistoryTable
        historyItems={historyItems}
        loadingHistory={loadingHistory}
        filters={filters}
        onFilterChange={handleFilterChange}
        onOpenDetail={handleOpenDetail}
      />

      <ShiftModals
        openModal={openModal}
        onToggleOpenModal={() => setOpenModal((prev) => !prev)}
        openForm={openForm}
        setOpenForm={setOpenForm}
        onOpenShift={handleOpenShift}
        mutationModal={mutationModal}
        onToggleMutationModal={() => setMutationModal((prev) => !prev)}
        mutationForm={mutationForm}
        setMutationForm={setMutationForm}
        onAddMutation={handleAddMutation}
        closeModal={closeModal}
        onToggleCloseModal={() => setCloseModal((prev) => !prev)}
        activeShift={activeShift}
        denominations={denominations}
        updateDenominationQty={updateDenominationQty}
        denominationTotal={denominationTotal}
        manualActualCash={manualActualCash}
        setManualActualCash={setManualActualCash}
        effectiveActualCash={effectiveActualCash}
        closingNotes={closingNotes}
        setClosingNotes={setClosingNotes}
        resetCloseForm={resetCloseForm}
        onCloseShift={handleCloseShift}
        detailModal={detailModal}
        onToggleDetailModal={() => setDetailModal((prev) => !prev)}
        selectedShiftDetail={selectedShiftDetail}
        isPrivileged={isPrivileged}
        onReviewShift={handleReviewShift}
        submitting={submitting}
      />
    </>
  );
};

export default CashierAudit;
