import { wiper } from './wipe';
document.querySelectorAll<HTMLElement>('[data-swap]').forEach((box) => {
  const rows = [...box.querySelectorAll<HTMLElement>('.side li')], shots = [...box.querySelectorAll<HTMLElement>('.shot')];
  if (!matchMedia('(min-width: 900px)').matches) return rows[0].classList.remove('on');
  const go = wiper(shots);
  let cur = 0;
  const pick = (i: number) => { if (i === cur) return; const down = i > cur; cur = i; rows.forEach((r, j) => r.classList.toggle('on', j === i)); go(i, document.documentElement.dir === 'rtl' ? 100 : 0, down ? 75 : 25); };
  rows.forEach((r, i) => { r.addEventListener('pointerenter', () => pick(i)); r.addEventListener('focusin', () => pick(i)); });
});
