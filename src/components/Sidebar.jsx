import {
  Boxes,
  ClipboardList,
  Database,
  Footprints,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { databaseBackend } from '../services/database';
import { ROLE_LABELS } from '../services/auth';
import { getInitials } from '../lib/format';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['owner'] },
  { id: 'orders', label: 'Order & Status', icon: ClipboardList, roles: ['owner', 'operator'] },
  { id: 'finance', label: 'Keuangan', icon: Wallet, roles: ['owner'] },
  { id: 'stock', label: 'Stok Bahan', icon: Boxes, roles: ['owner', 'operator'] },
  { id: 'customers', label: 'Pelanggan', icon: Users, roles: ['owner', 'operator'] },
];

export default function Sidebar({
  page,
  onNavigate,
  settings,
  open,
  onClose,
  counts,
  role = 'operator',
  account,
  onOpenAccount,
  onLogout,
}) {
  const handleNavigate = (target) => {
    onNavigate(target);
    onClose?.();
  };

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navigasi utama">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <Footprints size={18} />
          </div>
          <div className="brand-text">
            <strong title={settings.storeName}>{settings.storeName}</strong>
            <span>Manajemen Toko</span>
          </div>
          <button type="button" className="sidebar-close" onClick={onClose} aria-label="Tutup menu">
            <X size={18} />
          </button>
        </div>

        {role === 'operator' && (
          <button
            type="button"
            className="btn btn-primary sidebar-cta"
            onClick={() => handleNavigate('new-order')}
            aria-current={page === 'new-order' ? 'page' : undefined}
          >
            <Plus size={16} />
            Buat Pesanan
          </button>
        )}

        <nav className="sidebar-nav">
          <span className="nav-section-label">Menu</span>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} />
                <span className="nav-label">{item.label}</span>
                {item.id === 'orders' && counts.activeOrders > 0 && (
                  <span className="nav-count">{counts.activeOrders}</span>
                )}
                {item.id === 'stock' && counts.lowStock > 0 && (
                  <span className={`nav-count ${counts.criticalStock > 0 ? 'nav-count-danger' : 'nav-count-warning'}`}>
                    {counts.lowStock}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          {role === 'owner' && (
            <button
              type="button"
              className={`nav-item ${page === 'settings' ? 'active' : ''}`}
              onClick={() => handleNavigate('settings')}
              aria-current={page === 'settings' ? 'page' : undefined}
            >
              <Settings size={16} />
              <span className="nav-label">Pengaturan</span>
            </button>
          )}

          {role === 'owner' && (
            <div className="sidebar-note">
              <Database size={15} aria-hidden="true" />
              <p>
                {databaseBackend === 'supabase'
                  ? 'Data tersimpan di database Supabase.'
                  : 'Data tersimpan otomatis di perangkat ini.'}
                <span>{databaseBackend === 'supabase' ? 'Database · Supabase' : 'Mode lokal · browser'}</span>
              </p>
            </div>
          )}

          <div className="sidebar-user">
            <button
              type="button"
              className="sidebar-user-btn"
              onClick={onOpenAccount}
              title="Akun & keamanan"
              aria-label="Buka akun dan keamanan"
            >
              <span className="sidebar-user-avatar" aria-hidden="true">
                <ShieldCheck size={15} />
              </span>
              <span className="sidebar-user-info">
                <strong>{account?.username || getInitials(settings.storeName)}</strong>
                <small>{ROLE_LABELS[role] || role}</small>
              </span>
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-soft sidebar-logout"
              onClick={onLogout}
              title="Keluar"
              aria-label="Keluar dari aplikasi"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
