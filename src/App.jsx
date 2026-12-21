import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Menu, Plus, Settings } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import { Toast } from './components/ui';
import OrderFormModal from './components/OrderFormModal';
import LoginScreen from './components/LoginScreen';
import AccountModal from './components/AccountModal';
import WhatsAppModal from './components/WhatsAppModal';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import NewOrderPage from './pages/NewOrderPage';
import FinancePage from './pages/FinancePage';
import StockPage from './pages/StockPage';
import CustomersPage from './pages/CustomersPage';
import SettingsPage from './pages/SettingsPage';
import { createEmptyDatabase, databaseBackend, initializeDatabase, saveDatabase } from './services/database';
import { changePassword, getSession, onSignedOut, signIn, signOut } from './services/auth';
import { getPaidAmount, getStockStatus, isLowStock } from './lib/domain';
import { formatFullDateWithDay, generateReceiptNo } from './lib/format';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  orders: 'Order & Status',
  'new-order': 'Buat Pesanan',
  finance: 'Keuangan',
  stock: 'Stok Bahan',
  customers: 'Pelanggan',
  settings: 'Pengaturan',
};

const OWNER_ONLY_PAGES = new Set(['dashboard', 'finance', 'settings']);

function canAccessPage(target, role) {
  if (target === 'new-order') return role === 'operator';
  if (role === 'owner') return true;
  return !OWNER_ONLY_PAGES.has(target);
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [auth, setAuth] = useState(undefined);
  const [db, setDb] = useState(null);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState('dashboard');
  const [orderStatusFilter, setOrderStatusFilter] = useState('semua');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orderModal, setOrderModal] = useState({ open: false, order: null });
  const [accountOpen, setAccountOpen] = useState(false);
  const [waTarget, setWaTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const storageWarned = useRef(false);

  const notify = useCallback((message, tone = 'success') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, tone, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  /* Periksa sesi login yang tersimpan saat aplikasi dibuka. */
  useEffect(() => {
    let active = true;
    getSession()
      .then((session) => {
        if (active) setAuth(session);
      })
      .catch(() => {
        if (active) setAuth(null);
      });
    const unsubscribe = onSignedOut(() => {
      if (active) setAuth(null);
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  /* Halaman awal sesuai peran, dan arahkan operator bila membuka halaman pemilik. */
  useEffect(() => {
    if (auth === undefined) return;
    if (!auth) {
      setPage('dashboard');
      return;
    }
    if (!canAccessPage(page, auth.role)) {
      setPage(auth.role === 'owner' ? 'dashboard' : 'orders');
    }
  }, [auth, page]);

  useEffect(() => {
    if (!auth) return;
    setPage(auth.role === 'owner' ? 'dashboard' : 'orders');
  }, [auth?.user?.id, auth?.role]);

  /* Muat data dari Supabase (atau localStorage bila database belum diatur). */
  useEffect(() => {
    if (!auth) {
      setDb(null);
      setReady(false);
      return undefined;
    }
    let active = true;
    setReady(false);
    setDb(null);
    storageWarned.current = false;
    initializeDatabase(auth.role)
      .then((loaded) => {
        if (!active) return;
        setDb(loaded);
        setReady(true);
      })
      .catch((error) => {
        console.error('Data ShoeCare Manager gagal dimuat.', error);
        if (!active) return;
        setDb((previous) => previous || createEmptyDatabase());
        setReady(true);
        notify(
          databaseBackend === 'supabase'
            ? 'Data gagal dimuat dari Supabase. Periksa koneksi internet lalu muat ulang halaman.'
            : 'Data gagal dimuat dari browser.',
          'error',
        );
      });
    return () => {
      active = false;
    };
  }, [auth, notify]);

  /* Simpan otomatis setiap state berubah (ke Supabase atau localStorage). */
  useEffect(() => {
    if (!ready || !db || !auth) return undefined;
    let cancelled = false;
    const delay = databaseBackend === 'supabase' ? 300 : 0;
    const timer = window.setTimeout(() => {
      saveDatabase(db, auth.role).then((success) => {
        if (cancelled || success || storageWarned.current) return;
        storageWarned.current = true;
        notify(
          databaseBackend === 'supabase'
            ? 'Data gagal dikirim ke database Supabase. Periksa koneksi internet.'
            : 'Data gagal disimpan di browser. Periksa ruang penyimpanan atau mode privat.',
          'error',
        );
      });
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [db, ready, auth, notify]);

  useEffect(() => {
    const storeName = db?.settings?.storeName;
    if (!storeName) return;
    document.title = `${storeName} — Manajemen Toko Cuci Sepatu`;
  }, [db]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const handleLogin = useCallback(async (username, password) => {
    const session = await signIn(username, password);
    setAuth(session);
    return session;
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
    } catch (error) {
      // Tetap bersihkan sesi di sisi aplikasi.
    }
    setAuth(null);
    setDb(null);
    setReady(false);
    setSidebarOpen(false);
    setAccountOpen(false);
  }, []);

  const handleChangePassword = useCallback(
    async (newPassword) => {
      await changePassword(newPassword);
      notify('Sandi berhasil diganti.');
    },
    [notify],
  );

  const navigate = useCallback(
    (target, filter) => {
      const role = auth?.role;
      const safeTarget = canAccessPage(target, role) ? target : role === 'owner' ? 'dashboard' : 'orders';
      if (safeTarget === 'orders') setOrderStatusFilter(filter || 'semua');
      setPage(safeTarget);
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [auth?.role],
  );

  const openNewOrder = useCallback(() => {
    if (auth?.role !== 'operator') return;
    navigate('new-order');
  }, [auth?.role, navigate]);

  const openEditOrder = useCallback((order) => {
    setOrderModal({ open: true, order });
  }, []);

  const closeOrderModal = useCallback(() => {
    setOrderModal({ open: false, order: null });
  }, []);

  /* Buat order baru dari halaman Buat Pesanan. Mengembalikan order yang tersimpan. */
  const handleCreateOrder = useCallback(
    (payload) => {
      if (auth?.role !== 'operator') return null;
      const now = new Date();
      const receiptNo = generateReceiptNo(db?.orders ?? [], now);
      const newOrder = {
        id: makeId('ord'),
        receiptNo,
        createdAt: now.toISOString(),
        statusSince: now.toISOString(),
        customerName: payload.customerName,
        whatsapp: payload.whatsapp,
        shoe: payload.shoe,
        serviceType: payload.serviceType,
        serviceName: payload.serviceName,
        price: payload.price,
        estimatedDone: payload.estimatedDone,
        status: 'antre',
        paymentStatus: payload.paymentStatus,
        payments:
          payload.paymentStatus !== 'belum' && payload.paymentAmount > 0
            ? [
                {
                  id: makeId('pay'),
                  date: now.toISOString(),
                  amount: payload.paymentAmount,
                  method: payload.paymentMethod,
                  label: payload.paymentStatus === 'dp' ? 'DP' : 'Pelunasan',
                },
              ]
            : [],
      };

      setDb((previous) => ({ ...previous, orders: [newOrder, ...previous.orders] }));
      notify(`Order ${receiptNo} untuk ${payload.customerName} berhasil dibuat.`);
      return newOrder;
    },
    [auth?.role, db?.orders, notify],
  );

  /* Simpan perubahan order dari modal edit. */
  const handleOrderUpdate = (payload) => {
    const now = new Date();
    const editing = orderModal.order;
    if (!editing) return;

    const statusChanged = payload.status !== editing.status;
    setDb((previous) => ({
      ...previous,
      orders: previous.orders.map((order) => {
        if (order.id !== editing.id) return order;
        const oldPaid = getPaidAmount(order);
        const diff = Math.round(payload.paymentAmount - oldPaid);
        const payments = [...(order.payments || [])];
        if (diff !== 0) {
          payments.push({
            id: makeId('pay'),
            date: now.toISOString(),
            amount: diff,
            method: payload.paymentMethod,
            label: diff > 0 ? (payload.paymentStatus === 'dp' ? 'DP' : 'Pelunasan') : 'Koreksi Pembayaran',
          });
        }
        return {
          ...order,
          customerName: payload.customerName,
          whatsapp: payload.whatsapp,
          shoe: payload.shoe,
          serviceType: payload.serviceType,
          serviceName: payload.serviceName,
          price: payload.price,
          estimatedDone: payload.estimatedDone,
          status: payload.status,
          statusSince: statusChanged ? now.toISOString() : order.statusSince || order.createdAt,
          paymentStatus: payload.paymentStatus,
          payments,
        };
      }),
    }));
    notify(`Order ${editing.receiptNo} berhasil diperbarui.`);
    if (statusChanged && payload.status !== 'antre') {
      setWaTarget({
        ...editing,
        customerName: payload.customerName,
        whatsapp: payload.whatsapp,
        shoe: payload.shoe,
        serviceType: payload.serviceType,
        serviceName: payload.serviceName,
        price: payload.price,
        estimatedDone: payload.estimatedDone,
        status: payload.status,
        statusSince: now.toISOString(),
        paymentStatus: payload.paymentStatus,
      });
    }
    closeOrderModal();
  };

  const handleSaveSettings = (newSettings) => {
    setDb((previous) => ({ ...previous, settings: newSettings }));
    notify('Pengaturan berhasil disimpan.');
  };

  const counts = useMemo(() => {
    const orders = db?.orders ?? [];
    const stockItems = db?.stockItems ?? [];
    return {
      activeOrders: orders.filter((order) => order.status !== 'selesai').length,
      lowStock: stockItems.filter(isLowStock).length,
      criticalStock: stockItems.filter((item) => getStockStatus(item).key === 'kritis').length,
    };
  }, [db?.orders, db?.stockItems]);

  const role = auth?.role || 'operator';
  const safePage = canAccessPage(page, role) ? page : 'orders';
  const currentTitle = PAGE_TITLES[safePage] || (NAV_ITEMS.find((item) => item.id === safePage)?.label ?? 'Dashboard');

  const renderPage = () => {
    switch (safePage) {
      case 'orders':
        return (
          <OrdersPage
            db={db}
            setDb={setDb}
            notify={notify}
            role={role}
            statusFilter={orderStatusFilter}
            setStatusFilter={setOrderStatusFilter}
            onNewOrder={openNewOrder}
            onEditOrder={openEditOrder}
            onNotifyOrder={setWaTarget}
          />
        );
      case 'new-order':
        return (
          <NewOrderPage
            orders={db.orders}
            settings={db.settings}
            onCreate={handleCreateOrder}
            onNavigate={navigate}
            notify={notify}
          />
        );
      case 'finance':
        return <FinancePage db={db} setDb={setDb} notify={notify} />;
      case 'stock':
        return <StockPage db={db} setDb={setDb} notify={notify} role={role} />;
      case 'customers':
        return <CustomersPage db={db} />;
      case 'settings':
        return <SettingsPage settings={db.settings} onSave={handleSaveSettings} />;
      case 'dashboard':
      default:
        return <DashboardPage db={db} onNavigate={navigate} />;
    }
  };

  if (auth === undefined) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <div className="app-loading-mark" aria-hidden="true" />
        <p>Memeriksa sesi…</p>
      </div>
    );
  }

  if (!auth) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!db) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <div className="app-loading-mark" aria-hidden="true" />
        <p>Memuat data toko…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        page={safePage}
        onNavigate={navigate}
        settings={db.settings}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        counts={counts}
        role={role}
        account={{
          username: auth.user.username,
          email: auth.user.email,
          role,
        }}
        onOpenAccount={() => setAccountOpen(true)}
        onLogout={handleLogout}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn topbar-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-store" title={db.settings.storeName}>
              {db.settings.storeName}
            </span>
            <span className="topbar-sep" aria-hidden="true">
              /
            </span>
            <span className="topbar-page">{currentTitle}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">
              <CalendarDays size={14} aria-hidden="true" />
              {formatFullDateWithDay(new Date())}
            </span>
            <span className="topbar-saved">
              <i aria-hidden="true" />
              {databaseBackend === 'supabase' ? 'Tersimpan di Supabase' : 'Tersimpan otomatis'}
            </span>
            {role === 'operator' && safePage !== 'new-order' && (
              <button
                type="button"
                className="btn btn-primary btn-sm topbar-cta"
                onClick={openNewOrder}
                title="Buat pesanan baru"
                aria-label="Buat pesanan baru"
              >
                <Plus size={15} />
                <span>Buat Pesanan</span>
              </button>
            )}
            {role === 'owner' && (
              <button
                type="button"
                className="icon-btn topbar-settings"
                onClick={() => navigate('settings')}
                title="Pengaturan"
                aria-label="Buka pengaturan"
              >
                <Settings size={17} />
              </button>
            )}
          </div>
        </header>

        <main className="main-content" key={safePage}>
          {renderPage()}
        </main>
      </div>

      <OrderFormModal
        open={orderModal.open}
        order={orderModal.order}
        orders={db.orders}
        onClose={closeOrderModal}
        onSubmit={handleOrderUpdate}
      />

      <AccountModal
        open={accountOpen}
        account={{
          username: auth.user.username,
          email: auth.user.email,
          role,
        }}
        onClose={() => setAccountOpen(false)}
        onChangePassword={handleChangePassword}
      />

      {waTarget && (
        <WhatsAppModal
          order={waTarget}
          settings={db.settings}
          onClose={() => setWaTarget(null)}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}
