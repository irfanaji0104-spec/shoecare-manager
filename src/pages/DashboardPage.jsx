import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Footprints,
  Inbox,
  PackageCheck,
  Plus,
  Sparkles,
  Wallet,
  Wind,
} from 'lucide-react';
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../lib/constants';
import {
  formatDateShort,
  formatDateTime,
  formatRupiah,
  formatShoe,
  getMonthRange,
  todayKey,
} from '../lib/format';
import {
  buildCashflow,
  countOrdersByStatus,
  getOrderSla,
  getPaidAmount,
  getRemainingAmount,
  getStockStatus,
  getStatusLabel,
  isLowStock,
} from '../lib/domain';
import { Badge, EmptyState, PageHeader } from '../components/ui';
import ReceiptModal from '../components/ReceiptModal';

const PIPELINE_ICONS = {
  antre: Inbox,
  proses: Sparkles,
  kering: Wind,
  siap: PackageCheck,
  selesai: CheckCircle2,
};

export default function DashboardPage({ db, onNavigate, onNewOrder }) {
  const { orders, manualIncomes, expenses, stockItems, settings } = db;
  const [receiptOrder, setReceiptOrder] = useState(null);

  const data = useMemo(() => {
    const today = todayKey();
    const month = getMonthRange();
    const cashToday = buildCashflow(orders, manualIncomes, expenses, today, today);
    const cashMonth = buildCashflow(orders, manualIncomes, expenses, month.startKey, month.endKey);
    const counts = countOrdersByStatus(orders);
    const activeOrders = orders.filter((order) => order.status !== 'selesai');
    const readyCount = counts.siap || 0;
    const inProgressCount = (counts.antre || 0) + (counts.proses || 0) + (counts.kering || 0);
    const slaOverdue = activeOrders.filter((order) => getOrderSla(order, settings).state === 'lewat').length;
    const lowStock = stockItems
      .filter(isLowStock)
      .map((item) => ({ ...item, statusInfo: getStockStatus(item) }))
      .sort((a, b) => {
        if (a.statusInfo.key !== b.statusInfo.key) return a.statusInfo.key === 'kritis' ? -1 : 1;
        return a.stock / Math.max(1, a.minStock) - b.stock / Math.max(1, b.minStock);
      });
    const recentOrders = [...orders]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 6);
    const totalOrders = orders.length;
    return {
      cashToday,
      cashMonth,
      counts,
      activeOrders,
      readyCount,
      inProgressCount,
      slaOverdue,
      lowStock,
      recentOrders,
      totalOrders,
    };
  }, [orders, manualIncomes, expenses, stockItems, settings]);

  const { cashToday, cashMonth, counts, activeOrders, readyCount, inProgressCount, slaOverdue, lowStock, recentOrders, totalOrders } = data;
  const netToday = cashToday.totalIncome - cashToday.totalExpense;
  const netMonth = cashMonth.net;

  return (
    <div className="page-stack">
      <PageHeader
        title="Dashboard"
        subtitle="Ringkasan order, pemasukan, dan stok bahan hari ini."
        actions={
          <>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('finance')}>
              <Wallet size={16} />
              Lihat Keuangan
            </button>
            <button type="button" className="btn btn-primary" onClick={onNewOrder}>
              <Plus size={16} />
              Buat Pesanan
            </button>
          </>
        }
      />

      <section className="metric-grid" aria-label="Metrik utama">
        <article className="metric-card">
          <span className="metric-label">Pemasukan bulan ini</span>
          <strong className="metric-value">{formatRupiah(cashMonth.totalIncome)}</strong>
          <div className="metric-foot">
            Hari ini <b>{formatRupiah(cashToday.totalIncome)}</b>
          </div>
        </article>

        <article className="metric-card">
          <span className="metric-label">Pengeluaran bulan ini</span>
          <strong className="metric-value">{formatRupiah(cashMonth.totalExpense)}</strong>
          <div className="metric-foot">
            Hari ini <b>{formatRupiah(cashToday.totalExpense)}</b>
          </div>
        </article>

        <article className="metric-card metric-key">
          <span className="metric-label">Laba bersih bulan ini</span>
          <strong className="metric-value">{formatRupiah(netMonth)}</strong>
          <div className="metric-foot">
            Hari ini <b className={netToday < 0 ? 'is-negative' : ''}>{formatRupiah(netToday)}</b>
          </div>
        </article>

        <article className="metric-card">
          <span className="metric-label">Sepatu aktif</span>
          <strong className="metric-value">
            {activeOrders.length} <small>sepatu</small>
          </strong>
          <div className="metric-foot">
            <b>{readyCount}</b> siap ambil · <b>{inProgressCount}</b> dalam proses
            {slaOverdue > 0 && (
              <>
                {' '}
                · <b className="metric-danger">{slaOverdue} lewat SLA</b>
              </>
            )}
          </div>
        </article>
      </section>

      <section className="dashboard-two-col">
        <article className="card pipeline-card">
          <div className="card-head">
            <div>
              <h2>Alur Pengerjaan</h2>
              <p>
                {activeOrders.length} sepatu aktif dari total {totalOrders} order. Pilih tahap untuk membuka papan status.
              </p>
            </div>
            <button type="button" className="link-btn" onClick={() => onNavigate('orders', 'semua')}>
              Lihat papan
              <ArrowRight size={16} />
            </button>
          </div>

          {totalOrders > 0 && (
            <div className="pipeline-bar" aria-hidden="true">
              {ORDER_STATUSES.map((status) => {
                const count = counts[status] || 0;
                if (!count) return null;
                return (
                  <span
                    key={status}
                    style={{ width: `${(count / totalOrders) * 100}%`, backgroundColor: ORDER_STATUS_META[status].color }}
                    title={`${ORDER_STATUS_META[status].label}: ${count} order`}
                  />
                );
              })}
            </div>
          )}

          <div className="pipeline-list">
            {ORDER_STATUSES.map((status, index) => {
              const meta = ORDER_STATUS_META[status];
              const Icon = PIPELINE_ICONS[status];
              const count = counts[status] || 0;
              return (
                <button
                  key={status}
                  type="button"
                  className={`pipeline-step ${status === 'selesai' ? 'is-done' : ''}`}
                  onClick={() => onNavigate('orders', status)}
                >
                  <span className="pipeline-num">{index + 1}</span>
                  <span className="pipeline-icon">
                    <Icon size={16} />
                  </span>
                  <span className="pipeline-info">
                    <strong>{meta.label}</strong>
                    <small>{meta.description}</small>
                  </span>
                  <span className="pipeline-count">
                    {count}
                    <small>order</small>
                  </span>
                  <ArrowRight size={16} className="pipeline-arrow" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </article>

        <article className="card stock-alert-card">
          <div className="card-head">
            <div>
              <h2>Peringatan Stok</h2>
              <p>
                {lowStock.length > 0
                  ? `${lowStock.length} bahan mencapai atau di bawah batas minimum.`
                  : 'Semua bahan berada di atas batas minimum.'}
              </p>
            </div>
            <button type="button" className="link-btn" onClick={() => onNavigate('stock')}>
              Kelola stok
              <ArrowRight size={16} />
            </button>
          </div>

          {lowStock.length === 0 ? (
            <EmptyState
              compact
              icon={CheckCircle2}
              title="Stok aman"
              text="Tidak ada bahan yang perlu segera direstock."
            />
          ) : (
            <div className="alert-list">
              {lowStock.slice(0, 5).map((item) => (
                <div key={item.id} className="alert-item">
                  <span className={`alert-icon alert-icon-${item.statusInfo.key}`}>
                    <AlertTriangle size={17} />
                  </span>
                  <div className="alert-info">
                    <strong>{item.name}</strong>
                    <span>
                      Sisa <b>{item.stock} {item.unit}</b> · minimum {item.minStock} {item.unit}
                    </span>
                  </div>
                  <Badge tone={item.statusInfo.tone}>{item.statusInfo.label}</Badge>
                </div>
              ))}
              {lowStock.length > 5 && (
                <button type="button" className="alert-more" onClick={() => onNavigate('stock')}>
                  +{lowStock.length - 5} bahan lain perlu restock
                </button>
              )}
            </div>
          )}
        </article>
      </section>

      <section className="card table-card">
        <div className="card-head table-card-head">
          <div>
            <h2>Order Terbaru</h2>
            <p>Pantau order yang baru masuk dan status pengerjaannya.</p>
          </div>
          <button type="button" className="link-btn" onClick={() => onNavigate('orders', 'semua')}>
            Lihat semua
            <ArrowRight size={16} />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            icon={Footprints}
            title="Belum ada order"
            text="Mulai catat order pertama agar ringkasan toko terlihat di sini."
                          action={
              <button type="button" className="btn btn-primary" onClick={onNewOrder}>
                <Plus size={16} />
                Buat Pesanan
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Pelanggan & Sepatu</th>
                  <th>Status</th>
                  <th>Pembayaran</th>
                  <th className="align-right">Total</th>
                  <th className="align-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => {
                  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || { label: order.paymentStatus, tone: 'neutral' };
                  const remaining = getRemainingAmount(order);
                  return (
                    <tr key={order.id}>
                      <td>
                        <span className="cell-strong mono">{order.receiptNo}</span>
                        <span className="cell-sub">{formatDateTime(order.createdAt)}</span>
                      </td>
                      <td>
                        <span className="cell-strong">{order.customerName}</span>
                        <span className="cell-sub">{formatShoe(order)}</span>
                      </td>
                      <td>
                        <Badge tone={ORDER_STATUS_META[order.status]?.tone || 'neutral'} dot>
                          {getStatusLabel(order.status)}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={paymentMeta.tone}>{paymentMeta.label}</Badge>
                        {remaining > 0 && (
                          <span className="cell-sub cell-danger">Sisa {formatRupiah(remaining)}</span>
                        )}
                      </td>
                      <td className="align-right">
                        <span className="cell-strong">{formatRupiah(order.price)}</span>
                        <span className="cell-sub">Dibayar {formatRupiah(getPaidAmount(order))}</span>
                      </td>
                      <td className="align-right">
                        <button
                          type="button"
                          className="icon-btn icon-btn-soft"
                          onClick={() => setReceiptOrder(order)}
                          title="Lihat nota digital"
                          aria-label={`Lihat nota ${order.receiptNo}`}
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ReceiptModal
        open={Boolean(receiptOrder)}
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
