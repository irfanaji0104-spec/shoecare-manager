import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Footprints,
  LayoutGrid,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  Table2,
  Timer,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../lib/constants';
import {
  downloadCsv,
  formatDateShort,
  formatDateTime,
  formatRupiah,
  todayKey,
} from '../lib/format';
import {
  buildStatusWaLink,
  countOrdersByStatus,
  getNextStatus,
  getOrderSla,
  getOrdersCsvData,
  getPaidAmount,
  getPaymentStatusLabel,
  getRemainingAmount,
  getServiceLabel,
  getStatusLabel,
  isOrderOverdue,
} from '../lib/domain';
import { Badge, ConfirmDialog, EmptyState, PageHeader, SearchInput } from '../components/ui';
import PaymentModal from '../components/PaymentModal';
import ReceiptModal from '../components/ReceiptModal';
import PaymentQrModal from '../components/PaymentQrModal';

const NEXT_ACTION_LABEL = {
  antre: 'Mulai Proses',
  proses: 'Masuk Tahap Kering',
  kering: 'Tandai Siap Ambil',
};

function OrderCard({
  order,
  settings,
  canManage,
  onNext,
  onPay,
  onQr,
  onReceipt,
  onEdit,
  onDelete,
}) {
  const nextStatus = getNextStatus(order.status);
  const remaining = getRemainingAmount(order);
  const paid = getPaidAmount(order);
  const overdue = isOrderOverdue(order);
  const sla = getOrderSla(order, settings);
  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || { label: order.paymentStatus, tone: 'neutral' };
  const statusLink = buildStatusWaLink(order, settings);
  const readyLink = buildStatusWaLink({ ...order, status: 'siap' }, settings);

  return (
    <article className={`order-card status-${order.status} sla-${sla?.state || 'aman'}`}>
      <div className="order-card-top">
        <span className="order-receipt mono">{order.receiptNo}</span>
        <span className="order-date">{formatDateShort(order.createdAt)}</span>
      </div>

      <div className="order-customer">
        <div className="order-customer-info">
          <h4>{order.customerName}</h4>
          <span>
            <Phone size={12} aria-hidden="true" />
            {order.whatsapp}
          </span>
        </div>
        <Badge tone={paymentMeta.tone}>{paymentMeta.label}</Badge>
      </div>

      <div className="order-shoe">
        <span className="order-shoe-icon">
          <Footprints size={16} />
        </span>
        <div>
          <strong>
            {order.shoe?.brand} {order.shoe?.color}
          </strong>
          <span>
            Uk. {order.shoe?.size} · {order.shoe?.material}
          </span>
        </div>
      </div>

      {order.shoe?.condition && <p className="order-condition">“{order.shoe.condition}”</p>}

      <div className="order-service-row">
        <span className="order-service">{getServiceLabel(order)}</span>
        <strong>{formatRupiah(order.price)}</strong>
      </div>

      <div className="order-meta-row">
        <span className={overdue ? 'overdue' : ''}>
          <CalendarDays size={13} aria-hidden="true" />
          Est. {formatDateShort(order.estimatedDone)}
          {overdue ? ' · lewat' : ''}
        </span>
        <span>Dibayar {formatRupiah(paid)}</span>
      </div>

      {sla && sla.state !== 'selesai' && (
        <span className={`sla-chip sla-chip-${sla.state}`} title={`Batas waktu tahap ${getStatusLabel(order.status)}: ${sla.limitDays} hari`}>
          <Timer size={12} aria-hidden="true" />
          {sla.label}
        </span>
      )}

      {remaining > 0 && (
        <div className="order-remaining">
          <span>Sisa tagihan</span>
          <strong>{formatRupiah(remaining)}</strong>
        </div>
      )}

      <div className="order-actions-main">
        {nextStatus && nextStatus !== 'selesai' && (
          <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => onNext(order, nextStatus)}>
            {NEXT_ACTION_LABEL[order.status] || `Pindah ke ${getStatusLabel(nextStatus)}`}
            <ArrowRight size={15} />
          </button>
        )}
        {nextStatus === 'selesai' && (
          <>
            <a className="btn btn-soft-success btn-sm btn-block" href={readyLink} target="_blank" rel="noreferrer">
              <MessageCircle size={16} />
              Kirim Notif Siap Ambil
            </a>
            <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => onNext(order, nextStatus)}>
              {remaining > 0 ? 'Selesaikan & Lunasi' : 'Selesaikan'}
              <CheckCircle2 size={15} />
            </button>
          </>
        )}
        {order.status === 'selesai' && (
          <div className="order-done">
            <CheckCircle2 size={16} />
            Pekerjaan selesai
          </div>
        )}
      </div>

      {remaining > 0 && (
        <div className="order-pay-row">
          {order.status !== 'siap' && (
            <button type="button" className="btn btn-soft-emerald btn-sm" onClick={() => onPay(order, false)}>
              <Wallet size={15} />
              Lunasi Sisa
            </button>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onQr(order)} title="Tampilkan QRIS atau kode pembayaran">
            <QrCode size={15} />
            QRIS / Kode Bayar
          </button>
        </div>
      )}

      <div className="order-card-foot">
        <button type="button" className="icon-btn icon-btn-soft" onClick={() => onReceipt(order)} title="Lihat nota digital" aria-label={`Lihat nota ${order.receiptNo}`}>
          <FileText size={17} />
        </button>
        <a className="icon-btn icon-btn-soft icon-btn-wa" href={statusLink} target="_blank" rel="noreferrer" title="Kirim notifikasi WhatsApp sesuai status" aria-label={`Kirim notifikasi WhatsApp ${order.receiptNo}`}>
          <MessageCircle size={17} />
        </a>
        {canManage && (
          <>
            <button type="button" className="icon-btn icon-btn-soft" onClick={() => onEdit(order)} title="Edit order" aria-label={`Edit order ${order.receiptNo}`}>
              <Pencil size={17} />
            </button>
            <button type="button" className="icon-btn icon-btn-soft icon-btn-danger" onClick={() => onDelete(order)} title="Hapus order" aria-label={`Hapus order ${order.receiptNo}`}>
              <Trash2 size={17} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default function OrdersPage({
  db,
  setDb,
  notify,
  role = 'owner',
  statusFilter,
  setStatusFilter,
  onNewOrder,
  onEditOrder,
  onNotifyOrder,
}) {
  const { orders, settings } = db;
  const isOwner = role === 'owner';
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('semua');
  const [view, setView] = useState('board');
  const [slaFilter, setSlaFilter] = useState('semua');
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [qrTarget, setQrTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeStatus = ORDER_STATUSES.includes(statusFilter) ? statusFilter : 'semua';

  const statusCounts = useMemo(() => countOrdersByStatus(orders), [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (activeStatus !== 'semua' && order.status !== activeStatus) return false;
      if (paymentFilter !== 'semua' && order.paymentStatus !== paymentFilter) return false;
      if (slaFilter !== 'semua') {
        const sla = getOrderSla(order, settings);
        if (slaFilter === 'lewat' && sla?.state !== 'lewat') return false;
        if (slaFilter === 'mendekati' && sla?.state !== 'mendekati') return false;
      }
      if (!query) return true;
      const haystack = [
        order.receiptNo,
        order.customerName,
        order.whatsapp,
        order.shoe?.brand,
        order.shoe?.color,
        order.shoe?.size,
        order.shoe?.material,
        order.shoe?.condition,
        getServiceLabel(order),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [orders, activeStatus, paymentFilter, slaFilter, settings, search]);

  const visibleCounts = useMemo(() => countOrdersByStatus(filteredOrders), [filteredOrders]);

  const boardOrders = useMemo(
    () =>
      [...filteredOrders].sort(
        (a, b) =>
          String(a.estimatedDone).localeCompare(String(b.estimatedDone)) ||
          String(a.createdAt).localeCompare(String(b.createdAt)),
      ),
    [filteredOrders],
  );

  const tableOrders = useMemo(
    () => [...filteredOrders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [filteredOrders],
  );

  const visibleStatuses = activeStatus === 'semua' ? ORDER_STATUSES : [activeStatus];
  const hasActiveFilters = Boolean(search.trim()) || paymentFilter !== 'semua' || activeStatus !== 'semua' || slaFilter !== 'semua';

  const resetFilters = () => {
    setSearch('');
    setPaymentFilter('semua');
    setSlaFilter('semua');
    setStatusFilter('semua');
  };

  const changeStatus = (order, newStatus, successMessage) => {
    const updated = { ...order, status: newStatus, statusSince: new Date().toISOString() };
    setDb((previous) => ({
      ...previous,
      orders: previous.orders.map((item) => (item.id === order.id ? updated : item)),
    }));
    if (successMessage) notify(successMessage);
    else if (newStatus === 'siap') notify(`${order.receiptNo} siap diambil. Kirim notifikasi WA ke pelanggan.`, 'info');
    else notify(`${order.receiptNo} dipindahkan ke ${getStatusLabel(newStatus)}.`);
    if (newStatus !== 'antre') onNotifyOrder?.(updated);
  };

  const handleNext = (order, nextStatus) => {
    if (nextStatus === 'selesai' && getRemainingAmount(order) > 0) {
      setPaymentTarget({ order, completeAfter: true });
      return;
    }
    changeStatus(order, nextStatus);
  };

  const handlePay = (order, completeAfter) => {
    setPaymentTarget({ order, completeAfter });
  };

  const handlePaymentConfirm = ({ method }) => {
    if (!paymentTarget) return;
    const { order, completeAfter } = paymentTarget;
    const now = new Date();
    let charged = 0;

    setDb((previous) => {
      const current = previous.orders.find((item) => item.id === order.id);
      if (!current) return previous;
      const remaining = getRemainingAmount(current);
      if (remaining <= 0) return previous;
      charged = remaining;
      const payment = {
        id: `pay-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        date: now.toISOString(),
        amount: remaining,
        method,
        label: 'Pelunasan',
      };
      return {
        ...previous,
        orders: previous.orders.map((item) =>
          item.id === order.id
            ? {
                ...item,
                payments: [...(item.payments || []), payment],
                paymentStatus: 'lunas',
                status: completeAfter ? 'selesai' : item.status,
                statusSince: completeAfter ? now.toISOString() : item.statusSince || item.createdAt,
              }
            : item,
        ),
      };
    });

    const updated = { ...order, status: completeAfter ? 'selesai' : order.status, statusSince: now.toISOString() };
    setPaymentTarget(null);
    if (completeAfter) {
      notify(`Pembayaran ${formatRupiah(charged)} diterima. Order ${order.receiptNo} selesai.`);
      onNotifyOrder?.(updated);
    } else {
      notify(`Pembayaran ${formatRupiah(charged)} diterima. Order ${order.receiptNo} lunas.`);
    }
  };

  /* Konfirmasi pembayaran QRIS/kode bayar: otomatis menandai order lunas. */
  const handleQrPaid = (order, qr, method = 'QRIS') => {
    const now = new Date();
    let charged = 0;
    setDb((previous) => {
      const current = previous.orders.find((item) => item.id === order.id);
      if (!current) return previous;
      const remaining = getRemainingAmount(current);
      if (remaining <= 0) return previous;
      charged = remaining;
      const payment = {
        id: `pay-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        date: now.toISOString(),
        amount: remaining,
        method,
        label: 'Pelunasan',
      };
      return {
        ...previous,
        orders: previous.orders.map((item) =>
          item.id === order.id
            ? {
                ...item,
                payments: [...(item.payments || []), payment],
                paymentStatus: 'lunas',
              }
            : item,
        ),
      };
    });
    setQrTarget(null);
    if (charged > 0) {
      const via = qr?.type === 'qris' ? 'QRIS' : `${method}${qr?.code ? ` (${qr.code})` : ''}`;
      notify(`Pembayaran ${formatRupiah(charged)} via ${via} diterima. Order ${order.receiptNo} lunas.`);
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDb((previous) => ({
      ...previous,
      orders: previous.orders.filter((item) => item.id !== target.id),
    }));
    setDeleteTarget(null);
    notify(`Order ${target.receiptNo} telah dihapus.`);
  };

  const handleExport = () => {
    if (tableOrders.length === 0) {
      notify('Tidak ada order yang cocok untuk diekspor.', 'info');
      return;
    }
    const { headers, rows } = getOrdersCsvData(tableOrders);
    downloadCsv(`order-shoecare-${todayKey()}.csv`, headers, rows);
    notify(`${rows.length} order berhasil diekspor ke CSV.`);
  };

  const renderTableView = () => (
    <div className="table-wrap">
      <table className="data-table orders-table">
        <thead>
          <tr>
            <th>Nota</th>
            <th>Pelanggan</th>
            <th>Sepatu</th>
            <th>Layanan</th>
            <th>Estimasi</th>
            <th>Status</th>
            <th>Pembayaran</th>
            <th className="align-right">Total</th>
            <th className="align-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {tableOrders.map((order) => {
            const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || { label: order.paymentStatus, tone: 'neutral' };
            const remaining = getRemainingAmount(order);
            const overdue = isOrderOverdue(order);
            const sla = getOrderSla(order, settings);
            return (
              <tr key={order.id}>
                <td>
                  <span className="cell-strong mono">{order.receiptNo}</span>
                  <span className="cell-sub">{formatDateTime(order.createdAt)}</span>
                </td>
                <td>
                  <span className="cell-strong">{order.customerName}</span>
                  <span className="cell-sub">{order.whatsapp}</span>
                </td>
                <td>
                  <span className="cell-strong">
                    {order.shoe?.brand} {order.shoe?.color}
                  </span>
                  <span className="cell-sub">
                    Uk. {order.shoe?.size} · {order.shoe?.material}
                  </span>
                </td>
                <td>
                  <span className="cell-strong">{getServiceLabel(order)}</span>
                  <span className="cell-sub">Dibayar {formatRupiah(getPaidAmount(order))}</span>
                </td>
                <td>
                  <span className={`cell-strong ${overdue ? 'text-danger' : ''}`}>{formatDateShort(order.estimatedDone)}</span>
                  {overdue && <span className="cell-sub cell-danger">Lewat estimasi</span>}
                  {sla && sla.state !== 'selesai' && (
                    <span className={`sla-chip sla-chip-${sla.state}`}>
                      <Timer size={11} aria-hidden="true" />
                      {sla.label}
                    </span>
                  )}
                </td>
                <td>
                  <Badge tone={ORDER_STATUS_META[order.status]?.tone || 'neutral'} dot>
                    {getStatusLabel(order.status)}
                  </Badge>
                </td>
                <td>
                  <Badge tone={paymentMeta.tone}>{paymentMeta.label}</Badge>
                  {remaining > 0 && <span className="cell-sub cell-danger">Sisa {formatRupiah(remaining)}</span>}
                </td>
                <td className="align-right">
                  <span className="cell-strong">{formatRupiah(order.price)}</span>
                </td>
                <td>
                  <div className="table-actions">
                    <button type="button" className="icon-btn icon-btn-soft" onClick={() => setReceiptOrder(order)} title="Lihat nota digital" aria-label={`Lihat nota ${order.receiptNo}`}>
                      <FileText size={16} />
                    </button>
                    <a
                      className="icon-btn icon-btn-soft icon-btn-wa"
                      href={buildStatusWaLink(order, settings)}
                      target="_blank"
                      rel="noreferrer"
                      title="Kirim notifikasi WhatsApp sesuai status"
                      aria-label="Kirim pesan WhatsApp"
                    >
                      <MessageCircle size={16} />
                    </a>
                    {remaining > 0 && (
                      <> 
                        <button type="button" className="icon-btn icon-btn-soft" onClick={() => setQrTarget(order)} title="QRIS / kode pembayaran" aria-label={`Tampilkan QR pembayaran ${order.receiptNo}`}>
                          <QrCode size={16} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-soft icon-btn-success" onClick={() => handlePay(order, false)} title="Lunasi sisa pembayaran" aria-label={`Lunasi order ${order.receiptNo}`}>
                          <Wallet size={16} />
                        </button>
                      </>
                    )}
                    {isOwner && (
                      <>
                        <button type="button" className="icon-btn icon-btn-soft" onClick={() => onEditOrder(order)} title="Edit order" aria-label={`Edit order ${order.receiptNo}`}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-soft icon-btn-danger" onClick={() => setDeleteTarget(order)} title="Hapus order" aria-label={`Hapus order ${order.receiptNo}`}>
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="page-stack">
      <PageHeader
        title="Order & Status"
        subtitle="Pantau sepatu dari antrean sampai siap diambil."
        actions={
          <>
            <button type="button" className="btn btn-outline" onClick={handleExport}>
              <Download size={16} />
              Export CSV
            </button>
            {role === 'operator' && (
              <button type="button" className="btn btn-primary" onClick={onNewOrder}>
                <Plus size={16} />
                Buat Pesanan
              </button>
            )}
          </>
        }
      />

      <section className="card orders-control-card">
        <div className="filter-chips" role="group" aria-label="Filter status order">
          <button
            type="button"
            className={`filter-chip ${activeStatus === 'semua' ? 'active' : ''}`}
            onClick={() => setStatusFilter('semua')}
          >
            Semua
            <span>{orders.length}</span>
          </button>
          {ORDER_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`filter-chip ${activeStatus === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              <i style={{ backgroundColor: ORDER_STATUS_META[status].color }} aria-hidden="true" />
              {ORDER_STATUS_META[status].label}
              <span>{statusCounts[status] || 0}</span>
            </button>
          ))}
        </div>

        <div className="orders-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari order"
            ariaLabel="Cari order"
            className="grow"
          />
          <select
            className="input toolbar-select"
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
            aria-label="Filter status pembayaran"
          >
            <option value="semua">Semua pembayaran</option>
            <option value="belum">Belum Bayar</option>
            <option value="dp">DP</option>
            <option value="lunas">Lunas</option>
          </select>
          <select
            className="input toolbar-select"
            value={slaFilter}
            onChange={(event) => setSlaFilter(event.target.value)}
            aria-label="Filter batas waktu SLA"
          >
            <option value="semua">Semua SLA</option>
            <option value="mendekati">Mendekati SLA</option>
            <option value="lewat">Lewat SLA</option>
          </select>
          <div className="view-toggle" role="group" aria-label="Tampilan order">
            <button
              type="button"
              className={view === 'board' ? 'active' : ''}
              onClick={() => setView('board')}
              title="Tampilan papan Kanban"
              aria-pressed={view === 'board'}
            >
              <LayoutGrid size={16} />
              Papan
            </button>
            <button
              type="button"
              className={view === 'table' ? 'active' : ''}
              onClick={() => setView('table')}
              title="Tampilan tabel"
              aria-pressed={view === 'table'}
            >
              <Table2 size={16} />
              Tabel
            </button>
          </div>
        </div>
      </section>

      {filteredOrders.length === 0 ? (
        <section className="card">
          <EmptyState
            icon={ClipboardList}
            title={orders.length === 0 ? 'Belum ada order' : 'Order tidak ditemukan'}
            text={
              orders.length === 0
                ? role === 'operator'
                  ? 'Mulai dengan membuat order pertama untuk pelanggan Anda.'
                  : 'Order yang dibuat operator akan tampil di sini.'
                : 'Coba ubah kata kunci atau reset filter untuk melihat semua order.'
            }
            action={
              orders.length === 0 ? (
                role === 'operator' && (
                  <button type="button" className="btn btn-primary" onClick={onNewOrder}>
                    <Plus size={16} />
                    Buat Pesanan
                  </button>
                )
              ) : (
                hasActiveFilters && (
                  <button type="button" className="btn btn-outline" onClick={resetFilters}>
                    <RotateCcw size={16} />
                    Reset Filter
                  </button>
                )
              )
            }
          />
        </section>
      ) : view === 'board' ? (
        <div className={`kanban ${visibleStatuses.length === 1 ? 'single' : ''}`}>
          {visibleStatuses.map((status) => {
            const meta = ORDER_STATUS_META[status];
            const columnOrders = boardOrders.filter((order) => order.status === status);
            return (
              <div className="kanban-col" key={status}>
                <div className="kanban-head">
                  <span className="kanban-dot" style={{ backgroundColor: meta.color }} aria-hidden="true" />
                  <h3>{meta.label}</h3>
                  <span className="kanban-count">{visibleCounts[status] || 0}</span>
                </div>
                <div className="kanban-cards">
                  {columnOrders.length === 0 ? (
                    <div className="kanban-empty">Belum ada order di tahap ini.</div>
                  ) : (
                    columnOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        settings={settings}
                        canManage={isOwner}
                        onNext={handleNext}
                        onPay={handlePay}
                        onQr={setQrTarget}
                        onReceipt={setReceiptOrder}
                        onEdit={onEditOrder}
                        onDelete={setDeleteTarget}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="card table-card">{renderTableView()}</section>
      )}

      <ReceiptModal
        open={Boolean(receiptOrder)}
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
      />

      <PaymentModal
        open={Boolean(paymentTarget)}
        order={paymentTarget?.order}
        completeAfter={Boolean(paymentTarget?.completeAfter)}
        onClose={() => setPaymentTarget(null)}
        onConfirm={handlePaymentConfirm}
      />

      {qrTarget && (
        <PaymentQrModal
          order={qrTarget}
          settings={settings}
          onClose={() => setQrTarget(null)}
          onConfirmPaid={handleQrPaid}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus order ini?"
        message={
          deleteTarget
            ? `Order ${deleteTarget.receiptNo} atas nama ${deleteTarget.customerName} akan dihapus permanen. Semua pembayaran order ini juga akan hilang dari catatan keuangan.`
            : ''
        }
        confirmLabel="Ya, Hapus Order"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
