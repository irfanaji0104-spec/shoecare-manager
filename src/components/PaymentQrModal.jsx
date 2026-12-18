import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, MessageCircle, QrCode } from 'lucide-react';
import { PAYMENT_METHODS } from '../lib/constants';
import { formatRupiah, waLink } from '../lib/format';
import { getPaidAmount, getRemainingAmount } from '../lib/domain';
import { buildPaymentQr } from '../lib/qris';
import { Modal } from './ui';

export default function PaymentQrModal({ order, settings, onClose, onConfirmPaid }) {
  const remaining = order ? getRemainingAmount(order) : 0;
  const qr = useMemo(
    () => (order && remaining > 0 ? buildPaymentQr(order, settings, remaining) : null),
    [order, settings, remaining],
  );
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState('');
  const [method, setMethod] = useState('QRIS');

  useEffect(() => {
    if (!qr?.text) return undefined;
    let active = true;
    setDataUrl('');
    setError('');
    QRCode.toDataURL(qr.text, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#1e1d19', light: '#fffefb' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError('QR gagal dibuat. Coba tutup lalu buka lagi.');
      });
    return () => {
      active = false;
    };
  }, [qr?.text]);

  if (!order || !qr) return null;

  const paid = getPaidAmount(order);
  const paidMethod = qr.type === 'qris' ? 'QRIS' : method;
  const waMessage =
    qr.type === 'qris'
      ? `Halo ${order.customerName}, tagihan order *${order.receiptNo}* di ${settings?.storeName || 'ShoeCare Manager'} sebesar *${formatRupiah(
          remaining,
        )}*. Silakan scan QRIS yang kami kirim atau tunjukkan saat datang. Terima kasih.`
      : `Halo ${order.customerName}, tagihan order *${order.receiptNo}* di ${settings?.storeName || 'ShoeCare Manager'} sebesar *${formatRupiah(
          remaining,
        )}*. Kode pembayaran Anda: *${qr.code}*. Tunjukkan kode ini ke kasir saat membayar. Terima kasih.`;

  return (
    <Modal
      open
      onClose={onClose}
      title="QRIS & Kode Pembayaran"
      subtitle={`${order.receiptNo} · ${order.customerName}`}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Tutup
          </button>
          <a
            className="btn btn-outline"
            href={waLink(order.whatsapp, waMessage)}
            target="_blank"
            rel="noreferrer"
            title="Kirim kode atau info QRIS ke WhatsApp pelanggan"
          >
            <MessageCircle size={16} />
            Kirim ke WhatsApp
          </a>
          <button type="button" className="btn btn-primary" onClick={() => onConfirmPaid(order, qr, paidMethod)}>
            <CheckCircle2 size={17} />
            Konfirmasi Pembayaran Diterima
          </button>
        </>
      }
    >
      <div className="pay-modal-total">
        <span>Sisa Tagihan</span>
        <strong>{formatRupiah(remaining)}</strong>
        <small>
          Total {formatRupiah(order.price)} · sudah dibayar {formatRupiah(paid)}
        </small>
      </div>

      <div className="qr-panel">
        <div className="qr-frame">
          {dataUrl ? (
            <img src={dataUrl} alt={`QR pembayaran order ${order.receiptNo}`} width="220" height="220" />
          ) : (
            <div className="qr-loading">
              <QrCode size={28} />
              <span>{error || 'Membuat QR…'}</span>
            </div>
          )}
        </div>
        <div className="qr-info">
          <span className="qr-kind">{qr.type === 'qris' ? 'QRIS dinamis' : 'Kode pembayaran order'}</span>
          {qr.type === 'qris' ? (
            <>
              <strong>Nominal sudah terisi otomatis</strong>
              <p>Pelanggan scan QR ini dengan aplikasi e-wallet atau m-banking. Pembayaran masuk ke rekening QRIS toko.</p>
            </>
          ) : (
            <>
              <strong className="mono">{qr.code}</strong>
              <p>
                QR berisi kode pembayaran unik order ini. Pelanggan membayar sesuai nominal, lalu Anda konfirmasi di
                bawah. Pemilik bisa menambah payload QRIS statis di Pengaturan agar QR berisi QRIS asli.
              </p>
            </>
          )}
        </div>
      </div>

      {qr.type === 'code' && (
        <div className="qr-method">
          <span className="field-label-static">Metode pembayaran diterima</span>
          <div className="segmented" role="group" aria-label="Metode pembayaran diterima">
            {PAYMENT_METHODS.map((option) => (
              <button
                key={option}
                type="button"
                className={`segmented-item ${method === option ? 'active' : ''}`}
                onClick={() => setMethod(option)}
                aria-pressed={method === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="wa-modal-note">
        Setelah dana diterima, tekan <strong>Konfirmasi Pembayaran Diterima</strong>. Status pembayaran order otomatis
        menjadi <strong>Lunas</strong> dan tercatat di Keuangan dengan metode <strong>{paidMethod}</strong>.
      </div>
    </Modal>
  );
}
