import { useEffect, useState } from 'react';
import { BadgeCheck, Wallet } from 'lucide-react';
import { PAYMENT_METHODS } from '../lib/constants';
import { formatRupiah } from '../lib/format';
import { getPaidAmount, getRemainingAmount } from '../lib/domain';
import { Field, Modal } from './ui';

export default function PaymentModal({ open, order, onClose, onConfirm, completeAfter = false }) {
  const remaining = order ? getRemainingAmount(order) : 0;
  const paid = order ? getPaidAmount(order) : 0;
  const lastMethod = order
    ? [...(order.payments || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.method
    : null;
  const [method, setMethod] = useState('Tunai');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setMethod(PAYMENT_METHODS.includes(lastMethod) ? lastMethod : 'Tunai');
    setError('');
  }, [open, order?.id, lastMethod]);

  if (!open || !order) return null;

  const handleConfirm = () => {
    if (remaining <= 0) {
      setError('Order ini sudah lunas.');
      return;
    }
    if (!PAYMENT_METHODS.includes(method)) {
      setError('Metode pembayaran tidak valid.');
      return;
    }
    onConfirm({ amount: remaining, method, completeAfter });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={completeAfter ? 'Lunasi & Selesaikan Order' : 'Lunasi Sisa Pembayaran'}
      subtitle={`${order.receiptNo} · ${order.customerName}`}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={remaining <= 0}>
            <Wallet size={17} />
            Terima Pembayaran
          </button>
        </>
      }
    >
      <div className="pay-modal-total">
        <span>Sisa Pembayaran</span>
        <strong>{formatRupiah(remaining)}</strong>
        <small>Pembayaran akan langsung tercatat di menu Keuangan hari ini.</small>
      </div>

      <div className="pay-modal-breakdown">
        <div>
          <span>Total Biaya</span>
          <strong>{formatRupiah(order.price)}</strong>
        </div>
        <div>
          <span>Sudah Dibayar</span>
          <strong>{formatRupiah(paid)}</strong>
        </div>
      </div>

      <Field label="Metode Pembayaran" htmlFor="payment-method" required error={error}>
        <select id="payment-method" className="input" value={method} onChange={(event) => setMethod(event.target.value)}>
          {PAYMENT_METHODS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </Field>

      {completeAfter && (
        <div className="pay-note pay-note-success">
          <BadgeCheck size={18} />
          <span>
            Setelah pembayaran diterima, status order otomatis berubah menjadi <strong>Selesai</strong>.
          </span>
        </div>
      )}
    </Modal>
  );
}
