import { MessageCircle, Send } from 'lucide-react';
import { ORDER_STATUS_META } from '../lib/constants';
import { buildStatusMessage, buildStatusWaLink, getStatusWaLabel } from '../lib/domain';
import { Badge, Modal } from './ui';

export default function WhatsAppModal({ order, settings, onClose }) {
  if (!order) return null;
  const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' };
  const message = buildStatusMessage(order, settings);
  const link = buildStatusWaLink(order, settings);

  return (
    <Modal
      open
      onClose={onClose}
      title="Kirim Notifikasi WhatsApp"
      subtitle={`${order.receiptNo} · ${order.customerName}`}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Nanti Saja
          </button>
          <a className="btn btn-wa" href={link} target="_blank" rel="noreferrer" onClick={onClose}>
            <Send size={16} />
            Kirim via WhatsApp
          </a>
        </>
      }
    >
      <div className="wa-modal-head">
        <span className="wa-modal-icon" aria-hidden="true">
          <MessageCircle size={20} />
        </span>
        <div>
          <strong>{order.customerName}</strong>
          <span>{order.whatsapp}</span>
        </div>
        <Badge tone={statusMeta.tone} dot>
          {statusMeta.label}
        </Badge>
      </div>

      <span className="wa-modal-label">Pratinjau pesan · {getStatusWaLabel(order.status)}</span>
      <pre className="wa-preview">{message}</pre>
      <p className="wa-modal-note">
        WhatsApp akan terbuka di tab baru dengan pesan yang sudah terisi. Periksa dulu sebelum menekan kirim.
      </p>
    </Modal>
  );
}
