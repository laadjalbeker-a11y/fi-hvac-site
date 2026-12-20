document.querySelectorAll<HTMLElement>('[data-form]').forEach((box) => {
  const txt = JSON.parse(box.dataset.form!), form = box.querySelector('form')!, t0 = Date.now();
  const btn = form.querySelector<HTMLButtonElement>('[type=submit]')!, sum = box.querySelector<HTMLElement>('.sum')!, fail = box.querySelector<HTMLElement>('.fail')!, done = box.querySelector<HTMLElement>('.done')!;
  type Ctl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const ctls = [...form.querySelectorAll<Ctl>('.field :is(input, select, textarea)')];
  form.noValidate = true;

  // Préremplissage : ?modele=MG10/Z-ZM&puissance=120&energie=gaz
  const q = new URLSearchParams(location.search);
  for (const k of ['modele', 'puissance', 'energie']) { const v = q.get(k), c = form.elements.namedItem(k) as Ctl | null; if (v && c) { if (c instanceof HTMLSelectElement && ![...c.options].some((o) => o.value === v)) continue; c.value = v; } }
  const model = form.elements.namedItem('modele') as HTMLSelectElement | null, fuel = form.elements.namedItem('energie') as HTMLSelectElement | null;
  const sync = () => { if (model && fuel && /^M[LG]/.test(model.value)) fuel.value = model.value[1] === 'L' ? 'fioul' : 'gaz'; };
  model?.addEventListener('change', sync); sync();
  if (q.get('puissance') && model && !model.value) model.value = 'inconnu';

  const check = (c: Ctl): string => {
    const v = c.value.trim();
    if (c instanceof HTMLInputElement && c.validity.badInput) return txt.number.replace('{min}', c.min).replace('{max}', c.max);
    if (!v) return c.required ? txt.req : '';
    if (c instanceof HTMLInputElement) {
      if (c.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return txt.email;
      if (c.type === 'tel' && (v.replace(/\D/g, '').length < 8 || /[^\d\s+().-]/.test(v))) return txt.phone;
      if (c.type === 'number' && (Number(v) < Number(c.min) || Number(v) > Number(c.max))) return txt.number.replace('{min}', c.min).replace('{max}', c.max);
    }
    return '';
  };
  const mark = (c: Ctl) => { const m = check(c), e = document.getElementById(`${c.id}-e`)!; e.textContent = m; e.hidden = !m; if (m) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid'); return !m; };
  ctls.forEach((c) => { c.addEventListener('blur', () => { if (c.value) mark(c); }); c.addEventListener('input', () => { if (c.hasAttribute('aria-invalid')) mark(c); }); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (btn.getAttribute('aria-busy') === 'true') return;
    fail.hidden = true;
    const bad = ctls.filter((c) => !mark(c));
    sum.hidden = !bad.length; sum.textContent = bad.length ? txt.sum : '';
    if (bad.length) return bad[0].focus();
    (form.elements.namedItem('duree') as HTMLInputElement).value = String(Date.now() - t0);
    btn.setAttribute('aria-busy', 'true'); btn.textContent = txt.sending;
    let ok = false;
    try {
      const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      ok = r.ok && (await r.json()).ok === true;
    } catch { /* réseau ou réponse illisible : affiché comme un échec */ }
    btn.removeAttribute('aria-busy'); btn.textContent = txt.send;
    if (ok) { form.hidden = true; done.hidden = false; done.focus(); } else { fail.hidden = false; fail.focus(); }
  });
  box.querySelector('[data-again]')!.addEventListener('click', () => { form.reset(); done.hidden = true; form.hidden = false; ctls[0].focus(); });
});
export {};
