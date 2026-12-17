import { useMemo, useState } from 'react';
import {
  CalendarDays,
  FileText,
  History,
  MessageCircle,
  Phone,
  Plus,
  Users,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '../lib/constants';
import {
  formatDateShort,
  formatDateTime,
  formatRupiah,
  formatShoe,
  getInitials,
} from '../lib/format';
import {
  buildCustomers,
  buildCustomerChatLink,
  getPaidAmount,
  getRemainingAmount,
  getServiceLabel,
  getStatusLabel,
} from '../lib/domain';
import {
  Badge,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
} from '../components/ui';
import ReceiptModal from '../components/ReceiptModal';

const AVATAR_COLORS = [
  '#126b52',
  '#3d6985',
  '#8a5a3b',
  '#6b5b7a',
  '#a85a33',
  '#4f6a64',
  '#7b7569',
  '#3f5f4a',
];

function avatarColor(id) {
  const text = String(id || '');
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function CustomersPage({ db, onNewOrder }) {
  const { orders, settings } = db;
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const customers = useMemo(() => buildCustomers(orders), [orders]);
  const selectedCustomer = customers.find((customer) => customer.id === selectedId) || null;

  const summary = useMemo(() => {
    const repeat = customers.filter((customer) => customer.orderCount > 1).length;
    const totalOrders = customers.reduce((sum, customer) => sum + customer.orderCount, 0);
    return { total: customers.length, repeat, totalOrders };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) => {
      const orderText = customer.orders
        .map((order) =>
          [
            order.receiptNo,
            order.shoe?.brand,
            order.shoe?.color,
            order.shoe?.material,
            getServiceLabel(order),
          ].join(' '),
        )
        .join(' ');
      return [customer.name, customer.whatsapp, customer.id, orderText].join(' ').toLowerCase().includes(query);
    });
  }, [customers, search]);

  const openReceiptFromCustomer = (order) => {
    setSelectedId(null);
    setReceiptOrder(order);
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Pelanggan"
        subtitle="Data pelanggan dari setiap order, unik per nomor WhatsApp."
        actions={
          <button type="button" className="btn btn-primary" onClick={onNewOrder}>
            <Plus size={16} />
            Buat Pesanan
          </button>
        }
      />

      <section className="mini-stat-grid" aria-label="Ringkasan pelanggan">
        <article className="mini-stat">
          <div>
            <span>Total pelanggan</span>
            <strong>{summary.total} <small>orang</small></strong>
          </div>
        </article>
        <article className="mini-stat">
          <div>
            <span>Pelanggan repeat</span>
            <strong>{summary.repeat} <small>orang</small></strong>
          </div>
        </article>
        <article className="mini-stat">
          <div>
            <span>Total order tercatat</span>
            <strong>{summary.totalOrders} <small>order</small></strong>
          </div>
        </article>
      </section>

      <section className="card table-card">
        <div className="customers-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari pelanggan"
            ariaLabel="Cari pelanggan"
            className="grow"
          />
          {search.trim() && (
            <span className="search-result-info">
              {filteredCustomers.length} dari {customers.length} pelanggan
            </span>
          )}
        </div>

        {customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Belum ada pelanggan"
            text="Pelanggan otomatis tersimpan di sini setiap kali Anda membuat order baru."
            action={
              <button type="button" className="btn btn-primary" onClick={onNewOrder}>
                <Plus size={16} />
                Buat Pesanan
              </button>
            }
          />
        ) : filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Pelanggan tidak ditemukan"
            text="Coba kata kunci lain, misalnya nama pelanggan atau nomor WhatsApp."
            action={
              <button type="button" className="btn btn-outline" onClick={() => setSearch('')}>
                Hapus Pencarian
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table customers-table">
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th>No WhatsApp</th>
                  <th>Total Order</th>
                  <th>Total Belanja</th>
                  <th>Kunjungan Terakhir</th>
                  <th className="align-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-cell">
                        <span className="avatar avatar-sm" style={{ backgroundColor: avatarColor(customer.id) }} aria-hidden="true">
                          {getInitials(customer.name)}
                        </span>
                        <div>
                          <span className="cell-strong">{customer.name}</span>
                          {customer.orderCount > 1 && <span className="cell-sub cell-success">Pelanggan repeat</span>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="cell-strong">{customer.whatsapp}</span>
                    </td>
                    <td>
                      <span className="order-count-pill">{customer.orderCount}x order</span>
                    </td>
                    <td>
                      <span className="cell-strong">{formatRupiah(customer.totalSpent)}</span>
                      {customer.totalSpent < customer.totalOrderValue && (
                        <span className="cell-sub cell-danger">
                          Sisa tagihan {formatRupiah(customer.totalOrderValue - customer.totalSpent)}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="cell-strong">{formatDateShort(customer.lastVisit)}</span>
                      <span className="cell-sub">{formatDateTime(customer.lastVisit, true).split(', ')[1]}</span>
                    </td>
                    <td>
                      <div className="table-actions table-actions-end">
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => setSelectedId(customer.id)}
                        >
                          <History size={14} />
                          Riwayat
                        </button>
                        <a
                          className="btn btn-soft-success btn-xs"
                          href={buildCustomerChatLink(customer, settings)}
                          target="_blank"
                          rel="noreferrer"
                          title={`Chat WhatsApp ${customer.name}`}
                        >
                          <MessageCircle size={14} />
                          Chat WA
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedCustomer && (
        <Modal
          open
          onClose={() => setSelectedId(null)}
          title="Riwayat Pelanggan"
          subtitle="Profil dan seluruh order milik pelanggan ini."
          size="lg"
          footer={
            <button type="button" className="btn btn-ghost" onClick={() => setSelectedId(null)}>
              Tutup
            </button>
          }
        >
          <div className="customer-profile">
            <span className="avatar avatar-lg" style={{ backgroundColor: avatarColor(selectedCustomer.id) }} aria-hidden="true">
              {getInitials(selectedCustomer.name)}
            </span>
            <div className="customer-profile-info">
              <h3>{selectedCustomer.name}</h3>
              <p>
                <Phone size={14} />
                {selectedCustomer.whatsapp}
                {selectedCustomer.orderCount > 1 && <Badge tone="teal">Pelanggan Repeat</Badge>}
              </p>
            </div>
            <a
              className="btn btn-wa btn-sm"
              href={buildCustomerChatLink(selectedCustomer, settings)}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} />
              Chat WA
            </a>
          </div>

          <div className="customer-stats">
            <div>
              <span>Total Order</span>
              <strong>{selectedCustomer.orderCount} <small>kali</small></strong>
            </div>
            <div>
              <span>Total Belanja (Dibayar)</span>
              <strong>{formatRupiah(selectedCustomer.totalSpent)}</strong>
            </div>
            <div>
              <span>Kunjungan Terakhir</span>
              <strong>{formatDateShort(selectedCustomer.lastVisit)}</strong>
            </div>
          </div>

          {selectedCustomer.totalSpent < selectedCustomer.totalOrderValue && (
            <div className="pay-note pay-note-warning customer-debt-note">
              <CalendarDays size={17} />
              <span>
                Total nilai order <strong>{formatRupiah(selectedCustomer.totalOrderValue)}</strong>, masih ada sisa
                tagihan <strong>{formatRupiah(selectedCustomer.totalOrderValue - selectedCustomer.totalSpent)}</strong>.
              </span>
            </div>
          )}

          <h4 className="section-label">Daftar Riwayat Order ({selectedCustomer.orderCount})</h4>
          <div className="customer-orders">
            {selectedCustomer.orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' };
              const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || { label: order.paymentStatus, tone: 'neutral' };
              const remaining = getRemainingAmount(order);
              return (
                <article key={order.id} className="customer-order-card">
                  <div className="customer-order-top">
                    <div>
                      <span className="mono order-receipt">{order.receiptNo}</span>
                      <small>{formatDateTime(order.createdAt)}</small>
                    </div>
                    <Badge tone={statusMeta.tone} dot>
                      {getStatusLabel(order.status)}
                    </Badge>
                  </div>
                  <div className="customer-order-mid">
                    <div>
                      <strong>{getServiceLabel(order)}</strong>
                      <span>{formatShoe(order)}</span>
                      {order.shoe?.condition && <small>Kondisi awal: {order.shoe.condition}</small>}
                    </div>
                    <strong className="customer-order-price">{formatRupiah(order.price)}</strong>
                  </div>
                  <div className="customer-order-bottom">
                    <div className="customer-order-pay">
                      <Badge tone={paymentMeta.tone}>{paymentMeta.label}</Badge>
                      <span>Dibayar {formatRupiah(getPaidAmount(order))}</span>
                      {remaining > 0 && <span className="text-danger">Sisa {formatRupiah(remaining)}</span>}
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => openReceiptFromCustomer(order)}
                    >
                      <FileText size={14} />
                      Lihat Nota
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </Modal>
      )}

      <ReceiptModal
        open={Boolean(receiptOrder)}
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
