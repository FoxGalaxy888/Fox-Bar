/* DEMO ONLY: local fixtures and transport substitutes, never included by index.html.
   No Telegram identity is invented; CSP also blocks external connections and forms. */
(() => {
  let currentScenario = 'default';
  let documentStatus = 'READY';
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
  const originalFetch = window.fetch.bind(window);
  receiptCatalog = [{sheet:'Бар',name:'Демонстрационная позиция'}];
  window.fetch = (input, options) => {
    const url = new URL(typeof input === 'string' ? input : input.url, document.baseURI);
    if(url.origin !== new URL(document.baseURI).origin) return Promise.reject(new Error('В демонстрации внешние запросы отключены.'));
    return originalFetch(input, options);
  };
  HTMLFormElement.prototype.submit = function () { /* No production submissions from the demo. */ };
  postReceipt = async params => {documentStatus=params.action==='temporaryDocumentSend'?'SENT':'READY';return {ok:true};};
  jsonp = async (_url, params) => {
    switch(params.action){
      case 'foxCurrentUser':return {ok:true,user:{name:'Менеджер · пример',permissions:currentScenario==='schedule'?['schedules.manage','roles.manage']:[]}};
      case 'foxCalendarBanquets':return {ok:true,mediaSupported:true,items:currentScenario==='empty'?[]:sampleBanquets};
      case 'foxMySchedule':return {ok:true,schedule:{items:[{date,isWorking:true}]}};
      case 'foxScheduleWorkers':return {ok:true,schedule:currentScenario==='empty'?{scheduleFound:true,items:[]}:workers};
      case 'foxEmployees':return {ok:true,roles:['Бармен','Менеджер'],items:[{id:'demo',name:'Александр',role:'Бармен'}]};
      case 'foxScheduleAddBartender':return {ok:true,schedule:workers};
      case 'temporaryDocumentStatus':return {ok:true,status:documentStatus,result:documentResult};
      default:return {ok:true,items:[],catalog:[],status:'SENT'};
    }
  };

  function show(name){
    currentScenario = name;
    closeReport();
    closeRecipe();
    resetReceiptScanner();
    resetCashReport();
    documentStatus = 'READY';
    document.getElementById('preparationsSearch').value = '';
    applyPreparationsSearch();
    document.getElementById('foxScheduleAdmin').hidden = true;
    document.getElementById('foxEmployeeDirectory').hidden = true;
    document.getElementById('foxScheduleOpen').hidden = true;
    foxCurrentUser = null;
    foxScheduleCanManage = false;
    updateAdminVisibility();
    invalidateBanqScheduleCache_();
    banquets = name === 'empty' ? [] : sampleBanquets.map(item => ({...item}));
    selectedBanqDate = date;
    banqMonthDate = new Date(new Date().getFullYear(),new Date().getMonth(),1);
    banqSpoilerOpenState.set(date+'::banquets',true);
    banqSpoilerOpenState.set(date+'::workers',true);
    banqScheduleWorkersByDate.set(date,name==='empty'?{scheduleFound:true,items:[]}:workers);
    const rows = [...document.querySelectorAll('#panel-prep .item')];
    rows.forEach((row,index) => {
      state[row.dataset.id].checked = index < Math.round(rows.length * .65);
      row.classList.toggle('checked',state[row.dataset.id].checked);
    });
    refresh();
    if(name==='default'){setAppSection('hub');return;}
    if(name==='empty'||name==='schedule'){
      setAppSection('banquets');
      if(name==='schedule'){
        // Existing permission checks decide which controls are shown in this fixture.
        initFoxScheduleAdmin_().then(() => document.getElementById('foxScheduleOpen').click());
      }
      return;
    }
    if(name==='cash'||name==='cash-error'){
      setAppSection('cash-report');
      cashReportResult = structuredClone(cashResult);
      if(name==='cash-error') cashReportResult.terminalSlips[1].amount -= 650;
      renderCashReportResult(cashReportResult);
      setCashReportStatus('ok','Распознавание завершено. Проверь значения перед отправкой.',1);
      window.scrollTo(0,0);
      return;
    }
    setAppSection('receipts');
    if(name==='loading'){setReceiptStatus('','Распознаю документ…',.56);return;}
    if(name==='error'){setReceiptStatus('err','Не удалось обработать документ. Попробуй загрузить более чёткое фото.',1);return;}
    receiptResult = structuredClone(documentResult);
    if(name==='check') Object.assign(receiptResult,{scanMode:'check',supplierShort:'',merchant:'Магазин · пример',purchaseChannel:'Покупка в магазине',paymentCard:'Карта 0000',purchaseSummary:'Лаймы · 2 кг',totalAmount:1280});
    renderReceiptRecognition(receiptResult,{skipScroll:true});
    // Match the current temporary scanner: preview fields are read-only; stock/PDF actions stay hidden.
    receiptTemporaryPreviewId = 'local-design-preview';
    document.getElementById('receiptMessage').value = name==='check'?'03.12.2026\nКарта 0000\nПокупка в магазине\nЛаймы · 2 кг\nИтого: 1280 руб\nБар':documentResult.messageText;
    document.getElementById('receiptConfirm').hidden = true;
    document.getElementById('receiptOpenPdf').hidden = true;
    document.getElementById('receiptPdfRecoveryActions').hidden = true;
    ['receiptDateText','receiptArrivalDate','receiptSupplierShort','receiptSupplierFull','receiptRealTypes','receiptDocNumber','receiptPaymentCard','receiptPurchaseChannel','receiptPurchaseSummary','receiptMerchant','receiptTotal','receiptWarehouse','receiptMessage'].forEach(id=>{document.getElementById(id).readOnly=true;document.getElementById(id).disabled=true;});
    document.getElementById('receiptActionHint').textContent='Временный сканер не вносит документ или позиции в таблицы и сток. Проверь подпись и отправь PDF отдельно.';
    setReceiptStatus('ok','Предпросмотр готов. Проверь подпись и подтверди отправку в чат.',1);
    window.scrollTo(0,0);
  }
  window.foxDesignPreview = {show};
})();
