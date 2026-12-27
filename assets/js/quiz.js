(() => {
  const attempt = document.querySelector('#attempt');
  const result = document.querySelector('#result');
  const questions = [...attempt.querySelectorAll('fieldset')];
  const steps = attempt.querySelectorAll('.quiz-track i');
  const previous = document.querySelector('#previous');
  const advance = document.querySelector('#advance');
  const nickname = document.querySelector('#nickname');
  const key = 'be-deutsch.' + attempt.closest('.quiz').dataset.level + '.v1';
  const hasName = () => !nickname || nickname.value.trim().length > 0;
  const selected = question => question.querySelector(':checked');
  let index = 0;

  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify({
        index, nickname: nickname?.value.trim(), answers: questions.map(q => selected(q)?.value ?? null)
      }));
    } catch { /* The test can also run without browser storage. */ }
  }

  function restore() {
    try {
      const state = JSON.parse(sessionStorage.getItem(key));
      if (!state || !Array.isArray(state.answers) || !Number.isInteger(state.index)) return;
      if (nickname) nickname.value = state.nickname || '';
      if (!hasName()) { index = 0; return; }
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
    } else {
      document.querySelector('#current').textContent = index + 1;
      questions.forEach((question, i) => {
        question.hidden = index !== i;
        steps[i].classList.toggle('done', !!selected(question));
        steps[i].classList.toggle('current', i === index);
      });
      previous.disabled = index === 0;
      advance.disabled = !hasName() || !selected(questions[index]);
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

  nickname?.addEventListener('input', () => {
    advance.disabled = !hasName() || !selected(questions[0]);
    save();
  });
  attempt.addEventListener('change', () => {
    save();
    render(false);
  });
  previous.onclick = () => { index--; save(); render(); };
  advance.onclick = () => {
    if (advance.disabled) return;
    index++;
    save();
    render();
  };
  document.querySelector('#retry').onclick = () => {
    attempt.querySelectorAll('input[type=radio]').forEach(radio => { radio.checked = false; });
    if (nickname) nickname.value = '';
    index = 0;
    save();
    render();
  };
  window.addEventListener('pageshow', () => { restore(); render(false); });
})();
