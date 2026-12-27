(() => {
  const attempt = document.querySelector('#attempt');
  const result = document.querySelector('#result');
  const questions = [...attempt.querySelectorAll('fieldset')];
  const steps = attempt.querySelectorAll('.quiz-track i');
  const previous = document.querySelector('#previous');
  const advance = document.querySelector('#advance');
  const nickname = document.querySelector('#nickname');
  const {level, endpoint} = attempt.closest('.quiz').dataset;
  const email = document.querySelector('#student-email');
  const status = document.querySelector('#delivery');
  const resend = document.querySelector('#resend');
  const retry = document.querySelector('#retry');
  const key = 'be-deutsch.' + level + (endpoint ? '.sheets.v1' : '.v1');
  let id, sent = false, sending = false;
  const validStudent = () => (!nickname || nickname.value.trim().length > 0) &&
    (!email || email.validity.valid);
  const selected = question => question.querySelector(':checked');
  let index = 0;

  const answers = () => questions.map(q => selected(q)?.value ?? null);

  async function deliver() {
    if (!endpoint || sending || index !== questions.length) return;
    if (sent) {
      status.textContent = status.dataset.sent;
      return;
    }
    sending = true;
    retry.disabled = true;
    resend.hidden = true;
    status.textContent = status.dataset.pending;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', signal: controller.signal,
        headers: {'Content-Type': 'text/plain;charset=UTF-8'},
        body: JSON.stringify({id, level, name: nickname.value.trim(), email: email.value.trim(), answers: answers()})
      });
      const receipt = await response.json();
      sent = response.ok && receipt.ok === true && receipt.id === id;
    } catch { sent = false; }
    finally {
      clearTimeout(timeout);
      sending = false;
      retry.disabled = false;
      resend.hidden = sent;
      status.textContent = sent ? status.dataset.sent : status.dataset.failed;
      save();
    }
  }
  if (resend) resend.onclick = deliver;

  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify({
        index, id, sent, email: email?.value, nickname: nickname?.value.trim(), answers: answers()
      }));
    } catch { /* The test can also run without browser storage. */ }
  }

  function restore() {
    try {
      const state = JSON.parse(sessionStorage.getItem(key));
      if (!state || !Array.isArray(state.answers) || !Number.isInteger(state.index)) return;
      if (nickname) nickname.value = state.nickname || '';
      if (email) email.value = state.email || '';
      if (!validStudent()) { index = 0; return; }
      id = state.id;
      sent = state.sent === true;
      questions.forEach((question, i) => {
        for (const radio of question.querySelectorAll('input')) {
          radio.checked = radio.value === state.answers[i];
        }
      });
      const missing = questions.findIndex(q => !selected(q));
      index = Math.max(0, Math.min(state.index, missing < 0 ? questions.length : missing));
    } catch { /* Start a fresh attempt. */ }
  }

  function grade() {
    let points = 0;
    result.querySelectorAll('li').forEach((row, i) => {
      const answer = selected(questions[i]);
      const correct = answer.hasAttribute('data-correct');
      if (correct) points++;
      row.classList.toggle('correct', correct);
      row.classList.toggle('unanswered', !answer.value);
      row.querySelector('span').textContent = answer.value;
    });
    document.querySelector('#student').textContent = nickname ? nickname.value.trim() + ' · ' : '';
    document.querySelector('#points').textContent = points;
  }

  function render(moveFocus = true) {
    const finished = index === questions.length;
    if (nickname) document.querySelector('#identity').hidden = index !== 0;
    attempt.hidden = finished;
    result.hidden = !finished;
    if (finished) {
      grade();
      if (endpoint && id) deliver();
    } else {
      document.querySelector('#current').textContent = index + 1;
      questions.forEach((question, i) => {
        question.hidden = index !== i;
        steps[i].classList.toggle('done', !!selected(question));
        steps[i].classList.toggle('current', i === index);
      });
      previous.disabled = index === 0;
      advance.disabled = !validStudent() || !selected(questions[index]);
      advance.textContent = index === questions.length - 1 ? advance.dataset.finish : advance.dataset.next;
    }
    if (moveFocus) {
      const target = finished ? result.querySelector('h2')
        : index === 0 && nickname ? nickname : attempt.querySelector('.quiz-position');
      target.focus({preventScroll:true});
      const panel = finished ? target : attempt;
      if (target.getBoundingClientRect().top < 0 || panel.getBoundingClientRect().bottom > window.innerHeight) {
        target.scrollIntoView({block:'start'});
      }
    }
  }

  function updateStudent() {
    advance.disabled = !validStudent() || !selected(questions[0]);
    save();
  }
  nickname?.addEventListener('input', updateStudent);
  email?.addEventListener('input', updateStudent);
  attempt.addEventListener('change', () => {
    save();
    render(false);
  });
  previous.onclick = () => { index--; save(); render(); };
  advance.onclick = () => {
    if (advance.disabled) return;
    if (endpoint && index === questions.length - 1) id = crypto.randomUUID();
    index++;
    save();
    render();
  };
  retry.onclick = () => {
    id = undefined;
    sent = false;
    if (email) email.value = '';
    attempt.querySelectorAll('input[type=radio]').forEach(radio => { radio.checked = false; });
    if (nickname) nickname.value = '';
    index = 0;
    save();
    render();
  };
  window.addEventListener('pageshow', () => { restore(); render(false); });
})();
