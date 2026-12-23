import React from 'react';
import {
  OpenShiftModal,
  CashMutationModal,
  BlindCloseShiftModal,
} from 'components/organisms/cashier_audit/CashierAuditModals';
import { ShiftAuditDetailModal } from 'components/organisms/cashier_audit/ShiftAuditDetailModal';

const ShiftModals = ({
  openModal,
  onToggleOpenModal,
  openForm,
  setOpenForm,
  onOpenShift,

  mutationModal,
  onToggleMutationModal,
  mutationForm,
  setMutationForm,
  onAddMutation,

  closeModal,
  onToggleCloseModal,
  activeShift,
  denominations,
  updateDenominationQty,
  denominationTotal,
  manualActualCash,
  setManualActualCash,
  effectiveActualCash,
  closingNotes,
  setClosingNotes,
  resetCloseForm,
  onCloseShift,

  detailModal,
  onToggleDetailModal,
  selectedShiftDetail,
  isPrivileged,
  onReviewShift,
  submitting,
}) => {
  return (
    <>
      <OpenShiftModal
        isOpen={openModal}
        toggle={onToggleOpenModal}
        form={openForm}
        setForm={setOpenForm}
        onSubmit={onOpenShift}
        submitting={submitting}
      />

      <CashMutationModal
        isOpen={mutationModal}
        toggle={onToggleMutationModal}
        form={mutationForm}
        setForm={setMutationForm}
        onSubmit={onAddMutation}
        submitting={submitting}
      />

      <BlindCloseShiftModal
        isOpen={closeModal}
        toggle={onToggleCloseModal}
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
        onSubmit={onCloseShift}
        submitting={submitting}
      />

      <ShiftAuditDetailModal
        isOpen={detailModal}
        toggle={onToggleDetailModal}
        shift={selectedShiftDetail}
        isPrivileged={isPrivileged}
        onSaveReview={onReviewShift}
        submitting={submitting}
      />
    </>
  );
};

export default ShiftModals;
