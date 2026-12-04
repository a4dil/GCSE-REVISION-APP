// Pure SM-2 scheduler (Anki's classic variant). No DOM, no storage.
export const MIN = 60000, DAY = 86400000;
export const AGAIN = 1, HARD = 2, GOOD = 3, EASY = 4;

export function dayNumber(ts, rollover = 4) {
  const d = new Date(ts - rollover * 3600000);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
export function dayStart(dayNo, rollover = 4) {
  const u = new Date(dayNo * DAY);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), rollover).getTime();
}
const steps = s => { const a = String(s).split(/[\s,]+/).map(Number).filter(n => n > 0); return a.length ? a : [10]; };

export const freshCard = () => ({ state: 'new', due: 0, ivl: 0, ease: 0, step: 0, reps: 0, lapses: 0, suspended: false, buried: 0 });

// Returns the updated card; does not mutate the input.
export function answer(card, rating, now, cfg) {
  const c = { ...card, reps: card.reps + 1 };
  const today = dayNumber(now, cfg.rollover);
  const cap = d => Math.min(cfg.maxIvl, Math.max(1, Math.round(d)));
  if (!c.ease) c.ease = cfg.startEase / 100;
  const inMinutes = m => { c.due = now + m * MIN; };
  const inDays = d => { c.state = 'review'; c.ivl = cap(d); c.step = 0; c.due = dayStart(today + c.ivl, cfg.rollover); };

  if (card.state === 'review') {
    const late = Math.max(0, today - dayNumber(card.due, cfg.rollover));
    const mod = cfg.ivlMod / 100;
    const hard = cap(Math.max(card.ivl + 1, card.ivl * (cfg.hardMult / 100) * mod));
    const good = cap(Math.max(hard + 1, (card.ivl + late / 2) * c.ease * mod));
    const easy = cap(Math.max(good + 1, (card.ivl + late) * c.ease * (cfg.easyBonus / 100) * mod));
    if (rating === AGAIN) {
      c.lapses++; c.ease = Math.max(1.3, c.ease - 0.2); c.ivl = 1; c.state = 'relearning'; c.step = 0;
      inMinutes(steps(cfg.relearnSteps)[0]);
    } else if (rating === HARD) { c.ease = Math.max(1.3, c.ease - 0.15); inDays(hard); }
    else if (rating === GOOD) inDays(good);
    else { c.ease += 0.15; inDays(easy); }
    return c;
  }

  const relearn = card.state === 'relearning';
  const list = steps(relearn ? cfg.relearnSteps : cfg.learnSteps);
  const step = Math.min(card.step, list.length - 1);
  c.state = relearn ? 'relearning' : 'learning';
  if (rating === AGAIN) { c.step = 0; inMinutes(list[0]); }
  else if (rating === HARD) {
    c.step = step;
    inMinutes(step === 0 ? (list.length > 1 ? (list[0] + list[1]) / 2 : Math.min(list[0] * 1.5, list[0] + 1440)) : list[step]);
  } else if (rating === GOOD) {
    if (step + 1 < list.length) { c.step = step + 1; inMinutes(list[step + 1]); }
    else inDays(relearn ? card.ivl : cfg.gradIvl);
  } else inDays(relearn ? card.ivl + 1 : cfg.easyIvl);
  return c;
}

export function intervalLabel(card, rating, now, cfg) {
  const n = answer(card, rating, now, cfg);
  if (n.state === 'review') {
    const d = n.ivl;
    return d < 31 ? `${d}d` : d < 365 ? `${+(d / 30.4).toFixed(1)}mo` : `${+(d / 365).toFixed(1)}y`;
  }
  const m = (n.due - now) / MIN;
  return m <= 1 ? '<1m' : m < 60 ? `${Math.round(m)}m` : m < 1440 ? `${+(m / 60).toFixed(1)}h` : `${Math.round(m / 1440)}d`;
}

export const maturity = c => c.suspended ? 'suspended' : c.state === 'new' ? 'new' : c.state !== 'review' ? 'learning' : c.ivl >= 21 ? 'mature' : 'young';
