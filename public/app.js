const form = document.querySelector('#trip-form');
const submit = form.querySelector('button[type="submit"]');
const copy = document.querySelector('#copy');
const status = document.querySelector('#status');
const error = document.querySelector('#error');
const empty = document.querySelector('#empty');
const planContent = document.querySelector('#plan-content');
const itinerary = document.querySelector('#itinerary');
const planTitle = document.querySelector('#plan-title');
let copyText = '';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showMessage(node, text = '') {
  node.hidden = !text;
  node.textContent = text;
}

function renderPlan(plan, search) {
  const intro = [
    element('h3', plan.title),
    element('p', plan.summary),
    element('p', '予算の目安　' + plan.budgetNote, 'budget'),
  ];
  const lines = [plan.title, plan.summary, '予算の目安　' + plan.budgetNote];
  const days = plan.days.map((day, index) => {
    const section = element('section', '', 'day');
    const heading = element('h4');
    const dayNumber = (index + 1) + '日目';
    heading.append(element('span', dayNumber, 'day-count'), day.title);
    const stops = element('ol', '', 'stops');
    lines.push('', dayNumber + '　' + day.title);
    for (const stop of day.stops) {
      const item = element('li', '', 'stop');
      const details = element('div');
      details.append(element('strong', stop.place), element('div', stop.detail, 'stop-detail'));
      item.append(element('span', stop.time, 'stop-time'), details);
      stops.append(item);
      lines.push(stop.time + '　' + stop.place + ' — ' + stop.detail);
    }
    section.append(heading, stops);
    return section;
  });
  const tips = element('section', '', 'tips');
  const tipsList = element('ul');
  for (const tip of plan.tips) tipsList.append(element('li', tip));
  tips.append(element('h4', '出発前に確認すること'), tipsList);
  lines.push('', '出発前に確認すること', ...plan.tips.map((tip) => '・' + tip));
  const content = [...intro, ...days, tips];
  if (search?.status === 'used') {
    const references = element('section', '', 'sources');
    const heading = 'Web検索で参照したページ';
    const list = element('ul');
    lines.push('', heading);
    for (const source of search.sources) {
      const link = element('a', source.title);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const item = element('li');
      item.append(link);
      list.append(item);
      lines.push('・' + source.title + ' ' + source.url);
    }
    references.append(element('h4', heading), list);
    content.push(references);
  } else {
    const searchMessages = {
      empty: '参考になる検索結果が見つからなかったため、Sarashinaの情報で旅程を作成しました。',
      unavailable: 'Web検索に接続できなかったため、Sarashinaの情報で旅程を作成しました。',
    };
    const notice = searchMessages[search?.status];
    if (notice) content.push(element('p', notice, 'search-note'));
  }
  itinerary.replaceChildren(...content);
  copyText = lines.join('\n');
  empty.hidden = true;
  itinerary.hidden = false;
  copy.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const fields = new FormData(form);
  const destination = fields.get('destination').trim();
  if (!destination) {
    const destinationInput = form.elements.destination;
    destinationInput.setCustomValidity('行き先を入力してください。');
    destinationInput.reportValidity();
    return;
  }

  const payload = {
    destination,
    origin: fields.get('origin').trim(),
    days: Number(fields.get('days')),
    travelers: Number(fields.get('travelers')),
    budget: fields.get('budget') ? Number(fields.get('budget')) : null,
    interests: fields.getAll('interests'),
    notes: fields.get('notes').trim(),
  };

  submit.disabled = true;
  planContent.setAttribute('aria-busy', 'true');
  showMessage(error);
  showMessage(status, '旅程を作成しています。');
  planTitle.focus();
  try {
    const response = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      showMessage(error, data.error || '旅程を生成できませんでした。');
      showMessage(status);
      return;
    }
    renderPlan(data.itinerary, data.search);
    showMessage(status, '旅程ができました。');
  } catch {
    showMessage(status);
    showMessage(error, '接続に失敗しました。もう一度お試しください。');
  } finally {
    planContent.setAttribute('aria-busy', 'false');
    submit.disabled = false;
  }
});

form.elements.destination.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyText);
    showMessage(status, '旅程をコピーしました。');
  } catch {
    showMessage(status, 'コピーできませんでした。旅程のテキストを選択してコピーしてください。');
  }
});
