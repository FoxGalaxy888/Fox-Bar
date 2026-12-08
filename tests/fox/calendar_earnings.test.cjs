const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname,'../../apps-script/stock/production/Code.gs'),'utf8');
test('личные записи изолированы по месяцу и сотруднику; исправление сохраняет начисления', () => {
  const rows = [];
  const sheet = {
    appendRow(row) { rows.push(Array.from(row)); },
    getLastRow() { return rows.length; },
    getRange(r,c,n,w) { return {
      getValues: () => rows.slice(r-1,r-1+n).map(row => row.slice(c-1,c-1+w)),
      setValues: ([values]) => rows[r-1].splice(c-1,w,...values)
    }; }
  };
  const ctx = {PropertiesService:{getScriptProperties:()=>({getProperty:()=>'test'})},
    SpreadsheetApp:{openById:()=>({getSheetByName:()=>rows.length?sheet:null,insertSheet:()=>sheet}),flush(){}},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}};
  vm.runInNewContext(source.slice(source.indexOf('function foxCalendarEarnings_(')),ctx);
  const api = ctx.foxCalendarEarnings_;
  const data = {date:'2026-12-08',month:'2026-12',received:'5000',bar:'500',revenue:'50000'};
  api('foxEarningsSave',data,'1');
  rows[1].splice(5,2,800,100);
  api('foxEarningsSave',{...data,received:'4800'},'1');
  assert.equal(rows.length,2);
  assert.deepEqual(rows[1].slice(2),[4800,500,50000,800,100]);
  api('foxEarningsSave',{...data,fines:'35.50'},'1');
  assert.deepEqual(rows[1].slice(5),[800,35.5]);
  api('foxEarningsSave',{...data,date:'2026-12-07',fines:'0'},'1');
  assert.equal(rows.length,3);
  api('foxEarningsSave',{...data,restaurant:'1234.56'},'1');
  assert.deepEqual(rows[1].slice(5),[1234.56,35.5]);
  api('foxEarningsSave',{...data,restaurant:'0',fines:'20'},'1');
  assert.deepEqual(rows[1].slice(5),[0,20]);
  assert.throws(()=>api('foxEarningsSave',{...data,restaurant:'-1'},'1'));
  assert.throws(()=>api('foxEarningsSave',{...data,fines:'-1'},'1'));
  assert.equal(api('foxEarningsMonth',data,'1')[data.date].received,5000);
  assert.equal(Object.keys(api('foxEarningsMonth',data,'2')).length,0);
  assert.equal(Object.keys(api('foxEarningsMonth',{month:'2026-11'},'1')).length,0);
  assert.throws(()=>api('foxEarningsSave',{...data,bar:'6000'},'1'));
  assert.throws(()=>api('foxEarningsSave',{...data,date:'2026-12-32'},'1'));
});
