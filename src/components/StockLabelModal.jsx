import { Printer } from 'lucide-react';
import { formatDateShort } from '../lib/format';
import { printDocument } from '../lib/print';
import { Modal } from './ui';

export default function StockLabelModal({ item, settings, onClose }) {
  if (!item) return null;
  const width = settings?.receiptWidth === '80' ? '80' : '58';

  return (
    <Modal
      open
      onClose={onClose}
      title="Label Stok Bahan"
      subtitle={`${item.name} · kertas thermal ${width} mm`}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Tutup
          </button>
          <button type="button" className="btn btn-primary" onClick={() => printDocument(width)}>
            <Printer size={17} />
            Cetak Label
          </button>
        </>
      }
    >
      <div className="stock-label-paper" id="print-area">
        <div className="label-head">
          <strong>{settings?.storeName || 'ShoeCare Manager'}</strong>
          <span>Label Stok Bahan</span>
        </div>
        <div className="label-name">{item.name}</div>
        <div className="label-row">
          <span>Kategori</span>
          <strong>{item.category}</strong>
        </div>
        <div className="label-row">
          <span>Stok saat ini</span>
          <strong>
            {item.stock} {item.unit}
          </strong>
        </div>
        <div className="label-row">
          <span>Batas minimum</span>
          <strong>
            {item.minStock} {item.unit}
          </strong>
        </div>
        <div className="label-foot">
          {formatDateShort(new Date().toISOString())} · {item.id}
        </div>
      </div>
    </Modal>
  );
}
