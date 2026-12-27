// Run setup once as the school account. Only doPost is exposed to students.
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('book')) {
    console.log(SpreadsheetApp.openById(props.getProperty('book')).getUrl());
    return;
  }
  const book = SpreadsheetApp.create('Be-deutsch.de · Результаты тестов');
  book.setSpreadsheetTimeZone('Europe/Berlin');
  const summary = book.getSheets()[0].setName('Результаты');
  const detail = book.insertSheet('Ошибки');
  function prepare(sheet, titles, widths, color) {
    sheet.setTabColor(color);
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 38);
    widths.forEach((width,i) => sheet.setColumnWidth(i+1,width));
    sheet.getRange(1,1,1,titles.length).setValues([titles]).setBackground(color)
      .setFontColor('white').setFontWeight('bold').setVerticalAlignment('middle');
    sheet.getRange('A2:A').setNumberFormat('dd.MM.yyyy HH:mm');
    sheet.getRange(1,1,sheet.getMaxRows(),titles.length).createFilter();
  }
  prepare(summary,['Дата (Берлин)','Имя','Email','Уровень','Баллы','Из','Результат','Ошибки, №','Попытка'],
    [170,170,235,105,95,80,120,240,310],'#155799');
  summary.getRange('G2:G').setNumberFormat('0%');
  prepare(detail,['Дата (Берлин)','Имя','Уровень','№','Задание','Ответ ученика','Правильный ответ','Попытка'],
    [170,170,105,65,390,265,265,310],'#007863');
  detail.getRange('E2:G').setWrap(true);
  props.setProperty('book',book.getId());
  console.log(book.getUrl());
}

function evaluateAttempt_(body) {
  const {id, level, name, email, answers} = body;
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id) ||
      typeof level !== 'string' || !Object.prototype.hasOwnProperty.call(BANK,level) ||
      typeof name !== 'string' || !name.trim() || name.length>60 || /[\x00-\x1f]/.test(name) ||
      typeof email !== 'string' || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Array.isArray(answers) || answers.length !== BANK[level].length) throw Error('Invalid attempt');
  const mistakes = [];
  BANK[level].forEach((q,i) => {
    const value = answers[i];
    if (!q.options.includes(value) && !(q.optional && value==='')) throw Error('Invalid answer');
    if (!q.accepted.includes(value)) mistakes.push([i+1,q.prompt,value || 'Пропуск',q.accepted.join(' / ')]);
  });
  return {id,level:level.toUpperCase(),name:name.trim(),email, count:answers.length,mistakes};
}

function store_(book,a) {
  const results = book.getSheetByName('Результаты');
  const details = book.getSheetByName('Ошибки');
  function exists(sheet,col) {
    return sheet.getRange(col+'2:'+col).createTextFinder(a.id).matchEntireCell(true).findNext();
  }
  if (exists(results,'I')) return;
  const now = new Date();
  const person = "'" + a.name;
  // Write the detail block first. A retry can finish an interrupted summary.
  if (a.mistakes.length && !exists(details,'H')) {
    const rows = a.mistakes.map(m => [now,person,a.level,...m,a.id]);
    details.getRange(details.getLastRow()+1,1,rows.length,8).setValues(rows);
    SpreadsheetApp.flush();
  }
  const row = results.getLastRow()+1;
  results.getRange(row,1,1,9).setValues([[now,person,"'"+a.email,a.level,
    a.count-a.mistakes.length,a.count,'=E'+row+'/F'+row,
    "'"+(a.mistakes.map(m=>m[0]).join(', ') || '—'),a.id]]);
  SpreadsheetApp.flush();
}

function doPost(e) {
  const reply = data => ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
  try {
    if (e.contentLength>16000) return reply({ok:false});
    const attempt = evaluateAttempt_(JSON.parse(e.postData.contents));
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('book'));
      store_(book,attempt);
    } finally { lock.releaseLock(); }
    return reply({ok:true,id:attempt.id});
  } catch (_) { return reply({ok:false}); }
}
