import {
  Boxes,
  ClipboardList,
  Database,
  Footprints,
  LayoutDashboard,
  Plus,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { databaseBackend } from '../services/database';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Order & Status', icon: ClipboardList },
  { id: 'finance', label: 'Keuangan', icon: Wallet },
  { id: 'stock', label: 'Stok Bahan', icon: Boxes },
  { id: 'customers', label: 'Pelanggan', icon: Users },
];

export default function Sidebar({ page, onNavigate, settings, open, onClose, counts }) {
  const handleNavigate = (target) => {
    onNavigate(target);
    onClose?.();
  };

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

        <button
          type="button"
          className="btn btn-primary sidebar-cta"
          onClick={() => handleNavigate('new-order')}
          aria-current={page === 'new-order' ? 'page' : undefined}
        >
          <Plus size={16} />
          Buat Pesanan
        </button>

        <nav className="sidebar-nav">
          <span className="nav-section-label">Menu</span>
          {NAV_ITEMS.map((item) => {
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
          <button
            type="button"
            className={`nav-item ${page === 'settings' ? 'active' : ''}`}
            onClick={() => handleNavigate('settings')}
            aria-current={page === 'settings' ? 'page' : undefined}
          >
            <Settings size={16} />
            <span className="nav-label">Pengaturan</span>
          </button>
          <div className="sidebar-note">
            <Database size={15} aria-hidden="true" />
            <p>
              {databaseBackend === 'supabase'
                ? 'Data tersimpan di database Supabase.'
                : 'Data tersimpan otomatis di perangkat ini.'}
              <span>{databaseBackend === 'supabase' ? 'Database · Supabase' : 'Mode lokal · browser'}</span>
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
