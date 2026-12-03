/* DEMO ONLY: local fixtures and transport substitutes, never included by index.html.
   No Telegram identity is invented; CSP also blocks external connections and forms. */
(() => {
  const scenario = document.currentScript.dataset.scenario;
  const jobs = new Map();
  const catalog = [{sheet:'Бар',name:'Демонстрационная позиция'}];
  const date = isoDate(new Date());
  const month = date.slice(0, 7);
  const sampleBanquets = [
    {id:'demo-1',date,time:'18:00',name:'День рождения · 12 гостей',comment:'Основной зал. Подача напитков к приходу гостей.',status:'Актуально',photo:'',media:[]},
    {id:'demo-2',date,time:'20:30',name:'Ужин команды · 8 гостей',comment:'Стол у окна.',status:'Выполнено',photo:'',media:[]},
    {id:'demo-3',date:month+'-15',time:'19:00',name:'Банкет · 16 гостей',comment:'',status:'Отменено',photo:'',media:[]}
  ];
  const workers = {scheduleFound:true,items:[
    {name:'Александр',shiftStart:'12:00',shiftEnd:'00:00',shiftType:'work'},
    {name:'Мария',shiftStart:'16:00',shiftEnd:'00:00',shiftType:'work'}
  ]};
  const documentResult = {
    scanMode:'document',warehouse:'Бар',documentDate:'03.12.2026',receiptDate:'03.12.2026',
    supplierShort:'Поставщик · пример',supplierFull:'Демонстрационный поставщик',
    realDocumentTypes:['Накладная'],documentNumber:'ДЕМО-1042',totalAmount:4320,
    messageText:'03.12.2026\nПоставщик · пример\nНакладная\nБар',items:[]
  };
  const cashResult = {reportDate:'03.12.2026',totalRevenue:128450,bankCards:86400,
    bankCards2:0,cashNonFiscal:27300,cashFiscal:8750,settlementAccount:6000,
    terminalSlips:[{label:'Терминал 1',amount:58400},{label:'Терминал 2',amount:28000}],
    collectionAmount:106050,collectionActual:106050,paymentRows:[]};
  // Only the transport is simulated. The actual controls prepare the requests,
  // poll the job, render the review form and handle the confirmation dialog.
  postReceipt = async ({action, jobId, previewId, department, scanMode}) => {
    switch (action) {
      case 'temporaryDocumentPreview': {
        const isCheck = scanMode === 'check';
        const result = {...documentResult, scanMode, warehouse: department};
        if (isCheck) Object.assign(result, {
          merchant: 'Магазин · пример', purchaseChannel: 'Покупка в магазине',
          paymentCard: 'Карта 0000', purchaseSummary: 'Лаймы · 2 кг', totalAmount: 1280
        });
        result.messageText = [result.documentDate, isCheck ? result.purchaseSummary : result.supplierShort, department].join('\n');
        jobs.set(previewId, {status: 'READY', result});
        break;
      }
      case 'temporaryDocumentSend':
        if (jobs.get(previewId)?.status === 'READY') jobs.set(previewId, {status: 'SENT'});
        break;
      case 'cashReportScanImages':
        jobs.set(jobId, {status: 'DONE', result: cashResult});
        break;
      case 'cashReportSend':
        if (jobs.has(jobId)) jobs.set(jobId, {status: 'CASH_SENT'});
        break;
      default:
        throw new Error('В демонстрации нет ответа на это действие.');
    }
  };

  jsonp = async (_url, {action, jobId, previewId}) => {
    switch (action) {
      case 'foxCurrentUser':
        return {ok:true, user:{permissions:scenario === 'schedule' ? ['schedules.manage','roles.manage'] : []}};
      case 'foxCalendarBanquets':
        return {ok:true, mediaSupported:true, items:scenario === 'empty' ? [] : sampleBanquets};
      case 'foxMySchedule':
        return {ok:true, schedule:{items:[{date,isWorking:true}]}};
      case 'foxScheduleWorkers':
        return {ok:true, schedule:scenario === 'empty' ? {scheduleFound:true,items:[]} : workers};
      case 'foxEmployees':
        return {ok:true, roles:['Бармен','Менеджер'], items:[{id:'demo',name:'Александр',role:'Бармен'}]};
      case 'catalog':
        return {ok:true, items:catalog};
      case 'temporaryDocumentStatus':
      case 'status': {
        const job = jobs.get(previewId || jobId);
        return job ? {ok:true, ...job} : {ok:false, error:'Демонстрационное задание не найдено.'};
      }
      default:
        return {ok:false, error:'Для этого действия нет демонстрационных данных.'};
    }
  };

  const rows = [...document.querySelectorAll('#panel-prep .item')];
  for (const row of rows.slice(0, Math.round(rows.length * .65))) {
    state[row.dataset.id].checked = true;
    row.classList.add('checked');
  }
  refresh();

  // Direct review links start with a sample page. Its contents stay on this device.
  function samplePage(title) {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 240;
    const pen = canvas.getContext('2d');
    pen.fillStyle = 'white';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#192334';
    pen.font = '20px sans-serif';
    pen.fillText(title, 24, 48);
    pen.fillText('Демонстрационный образец', 24, 88);
    const dataUrl = canvas.toDataURL('image/jpeg');
    return {id:'sample', name:title, dataUrl, originalDataUrl:dataUrl, width:canvas.width, height:canvas.height};
  }

  switch (scenario) {
    case 'empty':
    case 'schedule':
      setAppSection('banquets');
      break;
    case 'cash':
    case 'cash-error':
      setAppSection('cash-report');
      if (scenario === 'cash-error') cashResult.terminalSlips[1].amount -= 650;
      cashReportPages = [samplePage('Кассовый отчёт')];
      renderCashReportPages();
      startCashReportRecognition();
      break;
    case 'document':
    case 'check':
    case 'loading':
    case 'error':
      receiptCatalog = catalog;
      setAppSection('receipts');
      document.getElementById('receiptMode').value = scenario === 'check' ? 'check' : 'document';
      document.getElementById('receiptWarehouse').value = 'Бар';
      updateReceiptModeUi(false);
      receiptPages = [samplePage(scenario === 'check' ? 'Чек' : 'Накладная')];
      renderReceiptPages();
      if (scenario === 'loading') setReceiptStatus('', 'Распознаю документ…', .56);
      else if (scenario === 'error') setReceiptStatus('err', 'Не удалось обработать документ.', 1);
      else startTemporaryReceiptRecognition_();
      break;
  }
})();
