// Shared UI helpers.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const ALLOWED = new Set('a b i u s em strong br div p span ul ol li img sub sup table thead tbody tr td th hr code pre blockquote h1 h2 h3 h4 ruby rt font mark small big'.split(' '));
const DROP = new Set('script style iframe object embed template svg math form input button textarea select link meta base audio video noscript'.split(' '));

// Imported decks are untrusted: rebuild HTML from an allow-list.
export function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const walk = node => {
    for (const el of [...node.children]) {
      const tag = el.localName;
      if (DROP.has(tag)) { el.remove(); continue; }
      walk(el);
      if (!ALLOWED.has(tag)) { el.replaceWith(...el.childNodes); continue; }
      for (const a of [...el.attributes]) {
        const n = a.name;
        const ok = ['alt', 'colspan', 'rowspan', 'class', 'data-media'].includes(n) || (tag === 'img' && n === 'src' && /^data:image\//i.test(a.value));
        if (tag === 'img' && n === 'src' && !ok && !/^[a-z]+:|^\/\//i.test(a.value)) el.setAttribute('data-media', safeDecode(a.value));
        if (!ok) el.removeAttribute(n);
      }
      if (el.getAttribute('class')) el.setAttribute('class', el.getAttribute('class').split(/\s+/).filter(c => c === 'cloze').join(' '));
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
const safeDecode = s => { try { return decodeURIComponent(s); } catch { return s; } };

// Plain text gets line breaks; [img:id] tokens become stored images.
export function renderField(text) {
  let h = String(text ?? '').replace(/\[sound:[^\]]*\]/g, '');
  if (!/<(div|p|br|ul|ol|table)\b/i.test(h)) h = h.replace(/\n/g, '<br>');
  h = h.replace(/\[img:([^\]]+)\]/g, (_, id) => `<img data-media="${esc(id)}">`);
  return sanitize(h);
}
export const plain = html => {
  const d = new DOMParser().parseFromString(String(html ?? '').replace(/<(br|\/div|\/p|\/li)[^>]*>/gi, ' $&'), 'text/html');
  return (d.body.textContent || '').replace(/\s+/g, ' ').trim();
};

export function toast(msg, ms = 2800) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => (t.hidden = true), ms);
}

export function sheet(title, bodyHTML, { onMount, cls = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="icon" data-close aria-label="Close">✕</button></header><div class="sheet-body">${bodyHTML}</div></div>`;
  const close = () => wrap.remove();
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(wrap);
  onMount?.(wrap, close);
  return { el: wrap, close };
}

// fields: [{name,label,value,type,options,placeholder,hint}] -> resolves to values or null
export function formSheet(title, fields, submit = 'Save') {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); } };
    const html = fields.map(f => {
      const v = esc(f.value ?? '');
      let input;
      if (f.type === 'textarea') input = `<textarea name="${f.name}" rows="${f.rows || 4}" placeholder="${esc(f.placeholder || '')}">${v}</textarea>`;
      else if (f.type === 'select') input = `<select name="${f.name}">${f.options.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(f.value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      else input = `<input name="${f.name}" type="${f.type || 'text'}" value="${v}" placeholder="${esc(f.placeholder || '')}">`;
      return `<label>${esc(f.label)}${input}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</label>`;
    }).join('');
    const s = sheet(title, `<form>${html}<button class="btn primary wide">${esc(submit)}</button></form>`, {
      onMount(w, close) {
        w.querySelector('form').addEventListener('submit', e => { e.preventDefault(); finish(Object.fromEntries(new FormData(e.target))); close(); });
      }
    });
    new MutationObserver((_, o) => { if (!s.el.isConnected) { o.disconnect(); finish(null); } }).observe(document.body, { childList: true });
  });
}

export function confirmSheet(title, text, yes = 'Delete') {
  return new Promise(resolve => {
    let answer = false;
    const s = sheet(title, `<p>${esc(text)}</p><div class="row"><button class="btn" data-close>Cancel</button><button class="btn danger" data-yes>${esc(yes)}</button></div>`, {
      onMount(w, close) { w.querySelector('[data-yes]').onclick = () => { answer = true; close(); }; }
    });
    new MutationObserver((_, o) => { if (!s.el.isConnected) { o.disconnect(); resolve(answer); } }).observe(document.body, { childList: true });
  });
}

export const bar = (pct, label = '') => `<div class="bar" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></div>`;
export const fmtDur = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`; };
