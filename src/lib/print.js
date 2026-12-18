/**
 * Cetak nota / label ke printer thermal.
 * Lebar kertas diatur dari Pengaturan (58 mm atau 80 mm).
 */
let cleanupTimer = null;
let cleanupActive = null;

export function printDocument(widthMm = '58') {
  if (typeof window === 'undefined') return;
  if (cleanupTimer) {
    window.clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }
  cleanupActive?.();

  const width = String(widthMm) === '80' ? '80' : '58';
  const styleId = 'thermal-page-style';
  const existing = document.getElementById(styleId);
  if (existing) existing.remove();

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `@media print { @page { size: ${width}mm auto; margin: 2mm; } }`;
  document.head.appendChild(style);
  document.body.classList.add('print-thermal', `print-${width}`);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    style.remove();
    document.body.classList.remove('print-thermal', 'print-58', 'print-80');
    window.removeEventListener('afterprint', cleanup);
    if (cleanupActive === cleanup) cleanupActive = null;
    if (cleanupTimer) {
      window.clearTimeout(cleanupTimer);
      cleanupTimer = null;
    }
  };
  cleanupActive = cleanup;
  window.addEventListener('afterprint', cleanup);
  window.print();
  cleanupTimer = window.setTimeout(cleanup, 60000);
}
