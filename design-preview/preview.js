/* Review wrapper only. The application's inline scripts are copied unchanged. */
const frame = document.getElementById('app');

async function loadPreview() {
  const response = await fetch('../index.html');
  if (!response.ok) throw new Error('Не удалось прочитать index.html. Открой демонстрацию через локальный HTTP-сервер.');
  const source = await response.text();
  const doc = new DOMParser().parseFromString(source, 'text/html');
  // The demo never loads the real Telegram SDK or sends requests to production.
  doc.querySelectorAll('script[src^="https://"], link[href^="https://fonts."]').forEach(node => node.remove());
  const base = doc.createElement('base');
  base.href = new URL('../', location.href).href;
  doc.head.prepend(base);
  const policy = doc.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'none'";
  doc.head.prepend(policy);
  const sheet = doc.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = 'design-preview/soft-clay.css';
  doc.head.append(sheet);
  const sandbox = doc.createElement('script');
  sandbox.src = 'design-preview/preview-data.js';
  sandbox.dataset.scenario = new URLSearchParams(location.search).get('state') || 'default';
  doc.body.append(sandbox);
  // Presentation-only substitutions. IDs, data attributes and controls stay intact.
  doc.querySelector('.preparations-title').textContent = 'Заготовки';
  doc.querySelectorAll('.hc-ico,.table-link-icon,.table-link-arrow,.receipt-scan-ico,.cash-source-ico').forEach(node => node.setAttribute('aria-hidden', 'true'));
  doc.getElementById('backBtn').textContent = 'Назад';
  doc.getElementById('banqPrev').setAttribute('aria-label', 'Предыдущий месяц');
  doc.getElementById('banqNext').setAttribute('aria-label', 'Следующий месяц');
  frame.srcdoc = '<!doctype html>\n' + doc.documentElement.outerHTML;
}
loadPreview().catch(error => {
  const message = document.createElement('p');
  message.textContent = error.message;
  frame.replaceWith(message);
});
