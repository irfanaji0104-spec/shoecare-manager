import { CheckCircle2, Footprints, MessageCircle, Printer } from 'lucide-react';
import {
  ORDER_STATUS_META,
  PAYMENT_METHODS,
} from '../lib/constants';
import {
  formatDateLong,
  formatDateTime,
  formatRupiah,
  formatShoe,
} from '../lib/format';
import {
  buildOrderWaLink,
  buildStatusWaLink,
  getPaidAmount,
  getPaymentStatusLabel,
  getRemainingAmount,
  getServiceLabel,
} from '../lib/domain';
import { printDocument } from '../lib/print';
import { Badge, Modal } from './ui';

const STATUS_SEND_LABEL = {
  antre: 'Kirim Konfirmasi',
  proses: 'Kirim Info Proses',
  kering: 'Kirim Info Kering',
  siap: 'Kirim Siap Ambil',
  selesai: 'Kirim Info Selesai',
};

export default function ReceiptModal({ open, order, settings, onClose }) {
  if (!open || !order) return null;

  const paid = getPaidAmount(order);
  const remaining = getRemainingAmount(order);
  const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' };
  const lastPayment = [...(order.payments || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const confirmLink = buildOrderWaLink(order, settings, 'confirm');
  const statusLink = buildStatusWaLink(order, settings);

  const handlePrint = () => {
    printDocument(settings.receiptWidth);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nota Digital"
      subtitle="Siap dicetak, di-screenshot, atau dikirim ke WhatsApp pelanggan."
      size="receipt"
      className="receipt-modal"
      footer={
        <div className="receipt-actions-wrap">
          <div className="receipt-actions">
            <button type="button" className="btn btn-outline" onClick={handlePrint} title={`Cetak ke printer thermal ${settings.receiptWidth === '80' ? '80' : '58'} mm`}>
              <Printer size={17} />
              Cetak Nota
            </button>
            <a className="btn btn-soft-primary" href={confirmLink} target="_blank" rel="noreferrer">
              <MessageCircle size={17} />
              Kirim Konfirmasi
            </a>
            <a className="btn btn-wa" href={statusLink} target="_blank" rel="noreferrer">
              <CheckCircle2 size={17} />
              {STATUS_SEND_LABEL[order.status] || 'Kirim Info Status'}
            </a>
          </div>
          <p className="receipt-actions-note">
            Cetak nota memakai lebar kertas thermal {settings.receiptWidth === '80' ? '80' : '58'} mm (bisa diubah di
            Pengaturan).
          </p>
        </div>
      }
    >
      <div className="receipt-paper" id="print-area">
        <div className="receipt-top">
          <div className="receipt-logo" aria-hidden="true">
            <Footprints size={26} />
          </div>
          <h2>{settings.storeName}</h2>
          <p className="receipt-tagline">{settings.tagline}</p>
          <p className="receipt-contact">
            {[settings.address, settings.phone].filter(Boolean).join(' · ')}
          </p>
        </div>

        <div className="receipt-divider" />

        <div className="receipt-meta">
          <div>
            <span>Nomor Nota</span>
            <strong className="receipt-number">{order.receiptNo}</strong>
          </div>
          <div className="align-right">
            <span>Tanggal Order</span>
            <strong>{formatDateTime(order.createdAt)}</strong>
          </div>
        </div>

        <div className="receipt-block">
          <h4>Pelanggan</h4>
          <div className="receipt-two-col">
            <div>
              <span>Nama</span>
              <strong>{order.customerName}</strong>
            </div>
            <div className="align-right">
              <span>WhatsApp</span>
              <strong>{order.whatsapp}</strong>
            </div>
          </div>
        </div>

        <div className="receipt-block">
          <h4>Detail Sepatu</h4>
          <div className="receipt-detail-grid">
            <div>
              <span>Merek</span>
              <strong>{order.shoe?.brand || '-'}</strong>
            </div>
            <div>
              <span>Warna</span>
              <strong>{order.shoe?.color || '-'}</strong>
            </div>
            <div>
              <span>Ukuran</span>
              <strong>{order.shoe?.size || '-'}</strong>
            </div>
            <div>
              <span>Bahan</span>
              <strong>{order.shoe?.material || '-'}</strong>
            </div>
          </div>
          <p className="receipt-condition">
            <span>Kondisi awal:</span> {order.shoe?.condition || 'Tidak ada catatan khusus.'}
          </p>
        </div>

        <div className="receipt-block">
          <h4>Layanan</h4>
          <div className="receipt-service">
            <div>
              <strong>{getServiceLabel(order)}</strong>
              <span>{formatShoe(order)}</span>
            </div>
            <strong className="receipt-service-price">{formatRupiah(order.price)}</strong>
          </div>
        </div>

        <div className="receipt-totals">
          <div>
            <span>Total Biaya</span>
            <strong>{formatRupiah(order.price)}</strong>
          </div>
          <div>
            <span>Sudah Dibayar{lastPayment ? ` (${lastPayment.method})` : ''}</span>
            <strong>{formatRupiah(paid)}</strong>
          </div>
          <div className="receipt-grand-total">
            <span>Sisa Pembayaran</span>
            <strong>{formatRupiah(remaining)}</strong>
          </div>
        </div>

        <div className="receipt-status-row">
          <span>Status Pembayaran</span>
          <Badge tone={order.paymentStatus === 'lunas' ? 'success' : order.paymentStatus === 'dp' ? 'warning' : 'danger'} dot>
            {getPaymentStatusLabel(order.paymentStatus)}
          </Badge>
        </div>

        <div className="receipt-info-grid">
          <div>
            <span>Estimasi Selesai</span>
            <strong>{formatDateLong(order.estimatedDone)}</strong>
          </div>
          <div className="align-right">
            <span>Status Pengerjaan</span>
            <strong>{statusMeta.label}</strong>
          </div>
        </div>

        <div className="receipt-divider" />

        <p className="receipt-thanks">Terima kasih telah mempercayakan sepatu Anda kepada kami.</p>
        <p className="receipt-footnote">
          Simpan nota ini sebagai bukti pengambilan. Hubungi {settings.phone || 'toko'} bila ada pertanyaan.
        </p>
      </div>
    </Modal>
  );
}
