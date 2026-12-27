// Run with node _sheets/test.js. No network or Google credentials required.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const code = require('node:child_process').execFileSync('ruby',[__dirname+'/build.rb'],{encoding:'utf8'});
const mock = () => ({
  rows: [],
  getLastRow() { return this.rows.length+1; },
  getRange(range) {
    const rows = this.rows;
    return {
      createTextFinder(id) { return { matchEntireCell: () => ({findNext: () => rows.some(r => r.at(-1) === id)}) }; },
      setValues(values) { rows.push(...values); }
    };
  }
});
const summary = mock(), errors = mock();
const book = {getSheetByName: name => name === 'Результаты' ? summary : errors};
const {BANK,doPost} = vm.runInNewContext(code+'\n;({BANK,doPost})',{
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>1})},
  SpreadsheetApp:{openById:()=>book,flush:()=>{}},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})}
});
const post = data => doPost({postData:{contents:JSON.stringify(data)}});
for (const [level,questions] of Object.entries(BANK)) {
  const data = {id:require('node:crypto').randomUUID(),level,name:'=1+1',email:'demo@example.org',
    answers:questions.map(q=>q.accepted[0]),points:999};
  assert.equal(post({...data,answers:[]}).ok,false);
  assert.equal(post({...data,email:'bad'}).ok,false);
  data.answers[0]=questions[0].options.find(a=>!questions[0].accepted.includes(a));
  for (let i=0;i<2;i++) assert.equal(post(data).id,data.id);
  const row=summary.rows.at(-1);
  assert.equal(row[1],"'=1+1");
  assert.equal(row[4],questions.length-1);
  assert.equal(errors.rows.at(-1)[5],data.answers[0]);
  assert.equal(errors.rows.at(-1)[7],data.id);
  data.id=require('node:crypto').randomUUID();
  data.answers[0]=questions[0].accepted[0];
  assert.equal(post(data).ok,true);
  assert.equal(summary.rows.at(-1)[4],questions.length);
}
assert.equal(summary.rows.length,10);
assert.equal(errors.rows.length,5);
console.log('Five levels, 10 attempts, 5 errors, retries deduplicated');
