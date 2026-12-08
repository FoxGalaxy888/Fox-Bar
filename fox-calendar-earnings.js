(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('earn-dialog');
  const form = byId('earn-form');
  const submit = form.querySelector('[type=submit]');
  const fields = ['received', 'bar', 'revenue', 'restaurant', 'fines'];
  const dateField = form.elements.shiftDate;
  const formatter = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:2});
  const money = n => formatter.format(n) + ' ₽';
  const cents = n => Math.round(Number(n || 0) * 100);
  const calendarMonth = () => isoDate(banqMonthDate).slice(0,7);
  const demo = ['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('tips-demo');
  const demoKey = 'fox.calendar.earnings.demo.v1';
  let displayed = '', days = {}, state = '', requestNumber = 0, editorDate = '', editorSession = 0;

  async function request(month, entry) {
    if (demo) {
      const ledger = JSON.parse(localStorage.getItem(demoKey) || 'null') || {
        [isoDate(new Date())]: {received:5000,bar:500,revenue:50000,restaurant:800,fines:100}
      };
      if (entry) {
        ledger[entry.date] = Object.assign({}, ledger[entry.date], entry);
        localStorage.setItem(demoKey, JSON.stringify(ledger));
      }
      return Object.fromEntries(Object.entries(ledger).filter(([date]) => date.startsWith(month+'-')));
    }
    const auth = receiptAuthParams();
    if (!auth.telegramInitData) throw new Error('Для просмотра заработка откройте FO’X в Telegram.');
    const params = new URLSearchParams({...auth, action:entry?'foxEarningsSave':'foxEarningsMonth', month, ...entry});
    const response = await fetch(STOCK_API_URL, {method:'POST', body:params});
    const result = await response.json();
    if (!response.ok || !result.ok || !result.days) throw new Error(result.error || 'Не удалось получить данные о заработке.');
    return result.days;
  }

  function paint() {
    const totals = {tips:0,restaurant:0,fines:0,total:0};
    const daily = {};
    for (const [date, row] of Object.entries(days)) {
      const tips = cents(row.received) - cents(row.bar);
      const restaurant = cents(row.restaurant), fines = cents(row.fines);
      daily[date] = tips + restaurant - fines;
      totals.tips += tips;
      totals.restaurant += restaurant;
      totals.fines += fines;
      totals.total += daily[date];
    }
    for (const [name, value] of Object.entries(totals)) {
      byId('earn-'+name).textContent = state === 'ready' ? money((name === 'fines' ? -value || 0 : value)/100) : '—';
    }
    for (const cell of document.querySelectorAll('#banqCalendar [data-date]')) {
      const value = daily[cell.dataset.date];
      if (value === undefined) delete cell.dataset.earning;
      else cell.dataset.earning = formatter.format(value/100);
    }
  }

  async function load(force=false) {
    const month = calendarMonth();
    if (!force && displayed === month) { paint(); return; }
    displayed = month;
    const token = ++requestNumber;
    state = 'loading';
    days = {};
    paint();
    const status = byId('earn-status');
    status.textContent = 'Загрузка заработка…';
    try {
      const result = await request(month);
      if (token !== requestNumber) return;
      days = result;
      state = 'ready';
      status.textContent = demo ? 'Тестовые данные на этом ПК' : '';
    } catch (error) {
      if (token !== requestNumber) return;
      state = 'error';
      status.textContent = error.message;
    }
    paint();
  }

  function calculate() {
    const [received,bar,revenue] = fields.map(key => form.elements[key].valueAsNumber);
    form.elements.bar.setCustomValidity(bar > received ? 'Сумма бару больше полученных чаевых.' : '');
    byId('earn-calc').textContent = 'Чаевые после отдачи бару: '+money((cents(received)-cents(bar))/100)+' · Отдано бару, % от выручки: '+(revenue > 0 ? formatter.format(100*(bar||0)/revenue)+'%' : '—');
  }

  byId('earn-open').onclick = () => {
    form.reset();
    dateField.value = isoDate(new Date());
    dialog.showModal();
    loadEntry();
  };
  dateField.oninput = loadEntry;
  async function loadEntry() {
    const session = ++editorSession;
    editorDate = dateField.value;
    const message = byId('earn-message');
    fields.forEach(key => {
      form.elements[key].value = '';
      form.elements[key].disabled = true;
    });
    submit.disabled = true;
    byId('earn-close').disabled = false;
    byId('earn-calc').textContent = '';
    if (!editorDate || !dateField.validity.valid) { message.textContent = 'Выберите дату смены.'; return; }
    message.textContent = 'Загрузка…';
    try {
      const records = await request(editorDate.slice(0,7));
      if (session !== editorSession) return;
      const row = records[editorDate];
      fields.forEach(key => {
        form.elements[key].value = row?.[key] ?? (['restaurant','fines'].includes(key) ? 0 : '');
        form.elements[key].disabled = false;
      });
      submit.disabled = false;
      message.textContent = '';
      calculate();
    } catch (error) { if (session === editorSession) message.textContent = error.message; }
  }
  form.oninput = event => { if (event.target !== dateField) calculate(); };
  byId('earn-close').onclick = () => dialog.close();
  dialog.onclose = () => { editorSession++; };
  dialog.oncancel = event => { if (byId('earn-close').disabled) event.preventDefault(); };
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    submit.disabled = true;
    byId('earn-close').disabled = true;
    dateField.disabled = true;
    const entry = {date:editorDate};
    fields.forEach(key => { entry[key] = form.elements[key].valueAsNumber; form.elements[key].disabled = true; });
    const month = editorDate.slice(0,7);
    try {
      const records = await request(month, entry);
      dialog.close();
      if (calendarMonth() === month) {
        requestNumber++;
        displayed = month;
        days = records;
        state = 'ready';
        paint();
      }
      byId('earn-status').textContent = 'Сохранено за '+editorDate.split('-').reverse().join('.');
    } catch (error) {
      byId('earn-message').textContent = error.message;
    } finally {
      dateField.disabled = false;
      submit.disabled = false;
      byId('earn-close').disabled = false;
      fields.forEach(key => { form.elements[key].disabled = false; });
    }
  };
  document.addEventListener('fox-calendar-rendered', () => load());
  byId('banqRefresh').addEventListener('click', () => load(true));
  if (byId('banqCalendar').childElementCount) load();
})();
