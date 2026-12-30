  // plans: when a ticket will be worked on, separate from its due date
  withPlans(v, today) { return this.withNotes(this.plansFor(v, today)); }
  // notes used to sit on the topic; move them onto a ticket so nothing is lost
  withNotes(v) {
    if (!v.topics.some((t) => (t.notes || '').trim())) return v;
    const HOME = ['Past tense for finished actions', 'Full practice exam']; let tickets = v.tickets;
    const topics = v.topics.map((t) => {
      const text = (t.notes || '').trim(); if (!text) return t;
      const mine = tickets.filter((k) => k.topic === t.id), k = mine.find((x) => HOME.includes(x.title)) || mine.find((x) => x.status === 'doing') || mine.find((x) => x.status === 'todo') || mine[mine.length - 1];
      if (k) { tickets = tickets.map((x) => (x.id === k.id ? { ...x, note: x.note ? x.note + '\n' + text : text } : x)); return { ...t, notes: '' }; }
      const n = (t.seq || 0) + 1; tickets = tickets.concat([{ id: t.id + '-notes', n, topic: t.id, title: 'First notes', note: text, due: '', plan: null, status: 'todo', log: [{ to: 'todo', at: Date.now() }] }]);
      return { ...t, notes: '', seq: n };
    });
    return { ...v, topics, tickets };
  }
  editNote(k) { this.setState({ nk: { id: k.id, text: k.note || '' } }); setTimeout(() => { const el = document.getElementById('knote'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 40); }
  saveNote() { this.setState((s) => { if (!s.nk) return {}; const k = s.tickets.find((x) => x.id === s.nk.id), text = s.nk.text.trim(); return !k || text === (k.note || '') ? { nk: null } : { nk: null, before: this.undoable(s), msg: 'Note saved on ' + this.keyOf(k) + '.', tickets: s.tickets.map((x) => (x.id === k.id ? { ...x, note: text } : x)) }; }); }
  noteVals(k) {
    const nk = this.state.nk, on = !!nk && nk.id === k.id;
    return { still: on ? 'false' : 'true', noteOn: on, noteText: k.note || '', hasNote: !on && !!k.note, noNote: !on && !k.note, noteAria: 'Edit note on ' + k.title, noteAdd: 'Add a note to ' + k.title, editNote: () => this.editNote(k), noteVal: on ? nk.text : '', onNote: (e) => this.setState({ nk: { id: k.id, text: e.target.value } }), noteKey: (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.setState({ nk: null }); } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) this.saveNote(); }, noteSave: () => this.saveNote(), hold: (e) => e.preventDefault() };
  }
  plansFor(v, today) {
    if (v.planSeed) return v;
    const P = { 'Order food without English': ['time', 0, 1080, 45], 'Talk for 20 minutes with the tutor': ['time', 2, 1080, 30], 'Future tense': ['week', 7], 'IAM users, roles and policies': ['time', 0, 1170, 60], 'VPC basics': ['time', 1, 540, 90], 'Billing and pricing models': ['day', 3], 'Full practice exam': ['month', 12], 'C major scale, both hands': ['day', 0], 'First simple song': ['week', 0] };
    return { ...v, planSeed: 1, tickets: v.tickets.map((k) => { const p = P[k.title]; if (!p || k.plan || k.status === 'done') return k; const d = addDays(today, p[1]); return { ...k, plan: this.planFor(p[0], d, p[2], p[3]) }; }) };
  }
  planFor(on, date, at, len) { return { on, date: on === 'week' ? this.monday(date) : on === 'month' ? date.slice(0, 8) + '01' : date, ...(on === 'time' ? { at, len: len || 60 } : {}) }; }
  clock(m) { return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); }
  planEnd(p) { if (p.on === 'week') return addDays(p.date, 6); if (p.on === 'month') { const d = parse(p.date); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); } return p.date; }
  planText(p) { if (!p) return ''; const t = this.state.today, day = p.date === t ? 'today' : p.date === addDays(t, 1) ? 'tomorrow' : WD[wdIdx(p.date)] + ' ' + nice(p.date); return p.on === 'time' ? day + ', ' + this.clock(p.at) : p.on === 'day' ? day : p.on === 'week' ? (p.date === this.monday(t) ? 'this week' : 'week of ' + nice(p.date)) : parse(p.date).toLocaleDateString('en-GB', { month: 'long' }); }
  missed(k) { return !!k.plan && k.status !== 'done' && this.planEnd(k.plan) < this.state.today; }
  // minutes for a height on the page, snapped
  at(r, y, snap) { return Math.max(0, Math.min(1440, Math.round((((y - r.top) / r.height) * 1440) / snap) * snap)); }
  pull(move, up) { const end = (e) => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', end); up(e); }; document.addEventListener('mousemove', move); document.addEventListener('mouseup', end); }
  sweep(e, d) {
    if (e.button || (e.target !== e.currentTarget && e.target.className !== 'nowl')) return; e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect(), y = e.clientY, a = this.at(r, y - (r.height / 1440) * 15, 30); let g = { d, at: Math.min(a, 1410), len: 60 }, far = false;
    this.pull((q) => { if (!far && Math.abs(q.clientY - y) < 6) return; far = true; const b = this.at(r, q.clientY, 15), at = Math.min(a, b), len = Math.max(15, Math.abs(b - a)); if (at !== g.at || len !== g.len || !this.state.gh) { g = { d, at, len }; this.setState({ gh: g }); } }, () => { this.setState({ gh: null }); this.openTicket(null, this.newIn(), '', this.planFor('time', d, g.at, Math.min(g.len, 1440 - g.at))); });
  }
  stretch(e, k) {
    if (e.button) return; e.preventDefault(); e.stopPropagation();
    const r = e.currentTarget.closest('.tcol').getBoundingClientRect(), p = k.plan; let len = p.len;
    this.pull((q) => { const n = Math.max(15, this.at(r, q.clientY, 15) - p.at); if (n !== len) { len = n; this.setState({ rs: { id: k.id, len } }); } }, () => { this.setState({ rs: null }); if (len !== p.len) this.setPlan(k.id, { ...p, len }); });
  }
  hover(e, d) { if (!this._drag) return; e.preventDefault(); const k = this.state.tickets.find((x) => x.id === this._drag), at = Math.min(1425, this.at(e.currentTarget.getBoundingClientRect(), e.clientY - (this._grab || 0), 15)), len = (k && k.plan && k.plan.len) || 60, g = this.state.gh; if (!g || g.d !== d || g.at !== at) this.setState({ gh: { d, at, len }, over: '' }); }
  settle() {
    clearTimeout(this._land); this._land = setTimeout(() => this.land(), 40);
    const s = this.state;
    const m = s.msg + (s.before ? s.before.tickets.length : ''); if (m !== this._note) { this._note = m; clearTimeout(this._hush); if (s.msg) this._hush = setTimeout(() => this.setState({ msg: '', before: null }), 8000); }
  }
  land() {
    const s = this.state, v = (s.planView || 'week') + (s.planView === 'day' ? s.pd : ''), box = document.getElementById('hours');
    if (box && this._seen !== v) { this._seen = v; const now = new Date(), h = box.querySelector('.tcols').getBoundingClientRect().height / (box.getBoundingClientRect().width / box.offsetWidth || 1); box.scrollTop = Math.max(0, (Math.max(7, Math.min(now.getHours() - 2, 15)) / 24) * h); const t = [...box.querySelectorAll('.nowl')].find((x) => x.offsetParent), c = t && t.closest('.tcol'); if (c && box.scrollWidth > box.clientWidth + 4) box.scrollLeft = Math.max(0, c.getBoundingClientRect().left - box.getBoundingClientRect().left - 56); }
    if (!box) this._seen = '';
  }
  hotkey(e) {
    const s = this.state; if (s.tk || s.lOpen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const v = this.planVals(), k = { d: v.pviews[0].pick, w: v.pviews[1].pick, m: v.pviews[2].pick, t: v.pNow, n: v.pAdd, ArrowLeft: v.pPrev, ArrowRight: v.pNext }[e.key]; if (k) { e.preventDefault(); k(); }
  }
  setPlan(id, plan) { this.setState((s) => { const k = s.tickets.find((x) => x.id === id); if (!k) return { over: '' }; return { before: this.undoable(s), over: '', msg: this.keyOf(k) + (plan ? ' planned for ' + this.planText(plan) + '.' : ' is no longer planned.'), tickets: s.tickets.map((x) => (x.id === id ? { ...x, plan: plan || null } : x)) }; }); }
  grab(k) { const d = this.dragVals(k); return { drag: (e) => { const r = e.currentTarget.getBoundingClientRect(); this._grab = k.plan && k.plan.on === 'time' && e.currentTarget.dataset.block ? e.clientY - r.top : 0; d.drag(e); e.stopPropagation(); }, dragEnd: d.dragEnd }; }
  minuteAt(e, from, to, snap, off) { const r = e.currentTarget.getBoundingClientRect(), m = from + ((e.clientY - off - r.top) / r.height) * (to - from); return Math.max(from, Math.min(to - snap, Math.round(m / snap) * snap)); }
  lanes(list) {
    const out = []; let group = [], end = -1;
    const flush = () => { const cols = []; group.forEach((x) => { let c = cols.findIndex((q) => q <= x.p.at); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = x.p.at + Math.max(30, x.p.len); x.c = c; }); group.forEach((x) => out.push({ ...x, n: cols.length })); group = []; };
    list.sort((a, b) => a.p.at - b.p.at || b.p.len - a.p.len).forEach((x) => { if (group.length && x.p.at >= end) { flush(); end = -1; } group.push(x); end = Math.max(end, x.p.at + Math.max(30, x.p.len)); }); flush();
    return out;
  }
  planVals() {
    const s = this.state, v = s.planView || 'week', a = s.pd, mon = this.monday(a), first = a.slice(0, 8) + '01', m = parse(first), shown = (id) => !s.hideT.includes(id), mine = s.tickets.filter((k) => shown(k.topic));
    const go = (by) => () => this.setState({ pd: v === 'day' ? addDays(a, by) : v === 'week' ? addDays(a, by * 7) : iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) });
    const days = v === 'day' ? [a] : Array.from({ length: 7 }, (_, i) => addDays(mon, i)), tp = (k) => s.topics.find((t) => t.id === k.topic), doneOn = (k) => (k.status === 'done' ? iso(new Date(this.lastMove(k, 'done'))) : '');
    const item = (k, kind) => { const t = tp(k), late = this.missed(k), step = k.status === 'todo' ? 'Start' : k.status === 'doing' ? 'Complete' : 'Completed';
      return { ...this.grab(k), key: this.keyOf(k), title: k.title, hue: t ? this.hue(t) : '#554c5b', cls: 'ev ' + (kind === 'due' ? 'due' + (k.due < s.today ? ' late' : '') : k.status + (late ? ' missed' : '')), open: (e) => { e.stopPropagation(); this.openTicket(k); }, aria: 'Open ' + this.keyOf(k) + ', ' + k.title, tag: kind === 'due' ? 'Due' : '', tagShow: kind === 'due' ? 'inline' : 'none', go: (e) => { e.stopPropagation(); if (k.status !== 'done') this.move(k.id, k.status === 'todo' ? 'doing' : 'done'); }, goAria: k.status === 'done' ? this.keyOf(k) + ' is completed' : step + ' ' + this.keyOf(k), goTip: step, goCls: 'evgo ' + k.status, goShow: kind === 'due' ? 'none' : 'grid', tick: k.status === 'todo' ? '' : '✓' }; };
    const loose = (d) => mine.filter((k) => (k.plan && k.plan.on === 'day' && k.plan.date === d) || (!k.plan && doneOn(k) === d)).map((k) => item(k)).concat(mine.filter((k) => k.due === d && k.status !== 'done' && !(k.plan && k.plan.on !== 'week' && k.plan.on !== 'month' && k.plan.date === d)).map((k) => item(k, 'due')));
    const timed = (d) => mine.filter((k) => k.plan && k.plan.on === 'time' && k.plan.date === d).map((k) => ({ k, p: k.plan }));
    const from = 0, to = 1440, span = to - from, now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const drop = (key, plan) => this.overVals(key, (id) => this.setPlan(id, plan)), keep = (id) => { const k = s.tickets.find((x) => x.id === id); return k && k.plan && k.plan.len ? k.plan.len : 60; };
    const cols = days.map((d) => ({ dragOver: (e) => this.hover(e, d), drop: (e) => { const at = this.minuteAt(e, from, to, 15, this._grab || 0); this.dropOn(e, (id) => this.setPlan(id, this.planFor('time', d, at, keep(id)))); this.setState({ gh: null }); }, sweep: (e) => this.sweep(e, d), ghShow: s.gh && s.gh.d === d ? 'block' : 'none', ghTop: s.gh ? (s.gh.at / span) * 100 + '%' : '0', ghH: s.gh ? (Math.min(s.gh.len, 1440 - s.gh.at) / span) * 100 + '%' : '0', ghText: s.gh ? this.clock(s.gh.at) + '–' + this.clock(s.gh.at + s.gh.len) : '', cls: 'tcol' + (d === s.today ? ' now' : '') + '', nowShow: d === s.today && nowM >= from ? 'block' : 'none', nowTop: ((nowM - from) / span) * 100 + '%',
      evs: this.lanes(timed(d).map((x) => (s.rs && s.rs.id === x.k.id ? { ...x, p: { ...x.p, len: s.rs.len } } : x))).map(({ k, p, c, n }) => ({ ...item(k), stretch: (e) => this.stretch(e, k), top: ((p.at - from) / span) * 100 + '%', h: (Math.min(Math.max(p.len, 30), to - p.at) / span) * 100 + '%', left: (c / n) * 100 + '%', w: 100 / n + '%', time: this.clock(p.at) + '–' + this.clock(p.at + p.len), size: p.len < 60 ? 'evin tiny' : p.len < 90 ? 'evin line' : 'evin' })) }));
    const lead = wdIdx(first), len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), end = v === 'day' ? a : v === 'week' ? addDays(mon, 6) : addDays(first, len - 1), start = v === 'day' ? a : v === 'week' ? mon : first;
    const inRange = mine.filter((k) => k.plan && k.plan.date <= end && this.planEnd(k.plan) >= start && (v === 'month' || k.plan.on !== 'month') && (v !== 'day' || k.plan.on !== 'week')), mins = inRange.reduce((q, k) => q + (k.plan.len || 0), 0), dn = inRange.filter((k) => k.status === 'done').length;
    const tray = v === 'day' ? null : { on: v, date: start }, trayList = tray ? mine.filter((k) => k.plan && k.plan.on === v && k.plan.date === start) : [], wait = mine.filter((k) => k.status !== 'done' && (!k.plan || this.missed(k))).sort((x, y) => (this.missed(y) - this.missed(x)) || ((x.due || '9') < (y.due || '9') ? -1 : 1));
    return {
      pviews: [['Day', 'day'], ['Week', 'week'], ['Month', 'month']].map(([name, k]) => ({ name, on: v === k, cls: v === k ? 'chip on' : 'chip', pick: () => this.setState({ planView: k }) })), pPrev: go(-1), pNext: go(1), pNow: () => this.setState({ pd: s.today }), prevAria: 'Previous ' + v, nextAria: 'Next ' + v,
      pTitle: v === 'day' ? (a === s.today ? 'Today, ' : WD[wdIdx(a)] + ' ') + niceY(a) : v === 'week' ? nice(mon) + ' to ' + niceY(addDays(mon, 6)) : m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), pSum: inRange.length ? plural(inRange.length, 'ticket') + ' planned' + (mins ? ', ' + hm(mins) : '') + (dn ? ', ' + dn + ' completed' : '') : 'Nothing planned yet',
      isGrid: v !== 'month', isMonth: v === 'month', gridCls: v === 'day' ? 'tgrid2 one' : 'tgrid2', pAdd: () => this.openTicket(null, this.newIn(), '', this.planFor(v === 'month' ? 'month' : 'day', v === 'day' ? a : s.today >= start && s.today <= end ? s.today : start)),
      hours: Array.from({ length: 24 }, (_, i) => ({ t: i ? this.clock(i * 60) : '' })), gridH: (span / 60) * 52 + 'px', cols,
      heads: days.map((d) => ({ ...drop('d' + d, this.planFor('day', d)), name: WD[wdIdx(d)], n: parse(d).getDate(), cls: 'dhead' + (d === s.today ? ' now' : '') + (s.over === 'd' + d ? ' over' : ''), open: () => this.setState({ pd: d, planView: 'day' }), aria: 'Open ' + niceY(d), load: (() => { const q = timed(d).reduce((x, y) => x + y.p.len, 0); return q ? hm(q) : ''; })(), evs: loose(d), add: () => this.openTicket(null, this.newIn(), '', this.planFor('day', d)), addAria: 'Add a ticket on ' + niceY(d) })),
      hasTray: !!tray, trayName: v === 'week' ? 'Any day this week' : 'Any day this month', trayCls: 'tray' + (s.over === 'tray' ? ' over' : ''), ...(tray ? { trayOver: drop('tray', tray).dragOver, trayDrop: drop('tray', tray).drop } : { trayOver: () => {}, trayDrop: () => {} }), tray: trayList.map((k) => item(k)), trayNone: !trayList.length, trayHint: 'Drop a ticket here if you have not picked a day yet.',
      wds: WD.map((l) => ({ l })), cells: v !== 'month' ? [] : Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, i) => { const d = addDays(first, i - lead), ev = timed(d).sort((x, y) => x.p.at - y.p.at).map(({ k, p }) => ({ ...item(k), time: this.clock(p.at), timeShow: 'inline' })).concat(loose(d).map((x) => ({ ...x, time: x.tag, timeShow: x.tag ? 'inline' : 'none' }))), st = s.studied.reduce((q, x) => q + (x.date === d && shown(x.topic) ? x.min : 0), 0);
        return { ...this.overVals('m' + d, (id) => { const k = s.tickets.find((x) => x.id === id), p = k && k.plan; this.setPlan(id, p && p.on === 'time' ? { ...p, date: d } : this.planFor('day', d)); }), n: parse(d).getDate(), min: st ? hm(st) : '', cls: 'mcell' + (d.slice(0, 7) !== first.slice(0, 7) ? ' out' : '') + (d === s.today ? ' now' : '') + (s.over === 'm' + d ? ' over' : ''), pick: () => this.setState({ pd: d, planView: 'day' }), aria: niceY(d) + ', ' + plural(ev.length, 'ticket') + '. Open day', evs: ev.slice(0, 4), rest: ev.length > 4 ? '+' + (ev.length - 4) + ' more' : '', restShow: ev.length > 4 ? 'block' : 'none' }; }),
      ...this.railVals(mine, shown), railOpen: s.planRail !== false, railCls: 'pwrap' + (s.planRail === false ? ' full' : ''), flipRail: () => this.setState({ planRail: s.planRail === false }), railLabel: s.planRail === false ? 'Show side panel' : 'Hide side panel', isDay: v === 'day', ...this.dayVals(a, mine), waitCls: 'wait' + (s.over === 'wait' ? ' over' : ''), waitOver: this.overVals('wait', () => {}).dragOver, waitDrop: (e) => this.dropOn(e, (id) => { const k = s.tickets.find((x) => x.id === id); if (k && k.plan) this.setPlan(id, null); }), waitN: String(wait.length), waitNone: !wait.length, waitHint: s.tickets.length ? 'Every open ticket has a place on your calendar.' : 'Create a ticket to start planning.',
      wait: wait.map((k) => ({ ...item(k), sub: this.missed(k) ? 'Missed, was ' + this.planText(k.plan) : k.due ? (k.due < s.today ? 'Overdue, ' : 'Due ') + nice(k.due) : k.status === 'doing' ? 'In progress' : 'No due date', subCls: this.missed(k) || (k.due && k.due < s.today) ? 'due late' : 'due', cls: 'wcard ' + k.status, today: (e) => { e.stopPropagation(); this.setPlan(k.id, this.planFor('day', s.today)); } })),
    };
  }
  railVals(mine, shown) {
    const s = this.state, c = s.mm || s.pd.slice(0, 8) + '01', m = parse(c), lead = wdIdx(c), v = s.planView || 'week', mon = this.monday(s.pd), go = (by) => () => this.setState({ mm: iso(new Date(m.getFullYear(), m.getMonth() + by, 1)) }), busy = new Set(mine.flatMap((k) => (k.plan && (k.plan.on === 'time' || k.plan.on === 'day') ? [k.plan.date] : []).concat(k.due && k.status !== 'done' ? [k.due] : [])));
    return { mmTitle: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), mmPrev: go(-1), mmNext: go(1), mmHead: WD.map((l) => ({ l: l[0] })),
      mmDays: Array.from({ length: 42 }, (_, i) => { const d = addDays(c, i - lead), on = v === 'day' ? d === s.pd : v === 'week' ? d >= mon && d <= addDays(mon, 6) : d.slice(0, 7) === s.pd.slice(0, 7); return { n: parse(d).getDate(), cls: 'mmd' + (on ? ' on' : '') + (d === s.today ? ' now' : '') + (d.slice(0, 7) !== c.slice(0, 7) ? ' out' : '') + (busy.has(d) ? ' busy' : ''), aria: niceY(d) + (busy.has(d) ? ', has tickets' : ''), pick: () => this.setState({ pd: d, mm: null }) }; }),
      tlist: s.topics.filter((t) => t.status !== 'done').map((t) => { const on = shown(t.id), n = s.tickets.filter((k) => k.topic === t.id && k.status !== 'done').length; return { title: t.title, on, n: String(n), cls: on ? 'tpick on' : 'tpick', box: on ? this.hue(t) : 'transparent', line: this.hue(t), flip: () => this.setState((q) => ({ hideT: on ? q.hideT.concat([t.id]) : q.hideT.filter((x) => x !== t.id) })) }; }), someHidden: !!s.hideT.length, showAll: () => this.setState({ hideT: [] }) };
  }
  dayVals(a, mine) {
    const s = this.state, list = mine.filter((k) => k.plan && (k.plan.on === 'time' || k.plan.on === 'day') && k.plan.date === a), st = s.studied.filter((x) => x.date === a).reduce((q, x) => q + x.min, 0), end = addDays(a, 7), due = mine.filter((k) => k.due && k.status !== 'done' && k.due <= end).sort((x, y) => (x.due < y.due ? -1 : 1)).slice(0, 6), sum = list.reduce((q, k) => q + (k.plan.len || 0), 0);
    return { dayFacts: [['Planned', sum ? hm(sum) : 'None'], ['Completed', list.filter((k) => k.status === 'done').length + ' of ' + list.length], ['Studied', st ? hm(st) : 'None']].map(([l, v]) => ({ l, v })), dayDue: due.map((k) => ({ title: k.title, sub: (k.due < s.today ? 'Overdue, ' : '') + (k.due === s.today ? 'Today' : nice(k.due)), cls: k.due < s.today ? 'due late' : 'due', hue: this.hue(s.topics.find((t) => t.id === k.topic)), open: () => this.openTicket(k) })), dueNone: !due.length };
  }
  newIn() { const s = this.state, live = s.topics.filter((t) => t.status !== 'done'); const seen = live.filter((t) => !s.hideT.includes(t.id)); return ((seen.find((t) => t.id === s.focus) || seen[0] || live[0] || s.topics[0]) || {}).id; }
  dialogPlan() {
    const f = this.state.tk; if (!f) return { kWhen: [], kLens: [], kTopics: [] };
    const p = f.plan, base = (p && p.date) || this.state.today, put = (plan) => this.setState((q) => ({ tk: { ...q.tk, plan }, cal: null, kErr: '' })), on = p ? p.on : '';
    return { kTopics: this.state.topics.map((t) => ({ id: t.id, title: t.title })), kTopicId: f.topic, onKTopic: (e) => { const topic = e.target.value; this.setState((q) => ({ tk: { ...q.tk, topic } })); }, kNew: !f.id,
      kWhen: [['Not planned', ''], ['At a time', 'time'], ['A day', 'day'], ['A week', 'week'], ['A month', 'month']].map(([name, k]) => ({ name, on: on === k, cls: on === k ? 'chip on' : 'chip', pick: () => put(k ? this.planFor(k, base < this.state.today && !p ? this.state.today : base, (p && p.at) || 1080, p && p.len) : null) })),
      kPlanned: !!p, kTimed: on === 'time', kAt: on === 'time' ? this.clock(p.at) : '', onKAt: (e) => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0 && m >= 0) put({ ...p, at: h * 60 + m }); },
      kLens: on === 'time' ? [...new Set([30, 45, 60, 90, 120, p.len])].sort((x, y) => x - y).map((n) => ({ name: hm(n), on: p.len === n, cls: p.len === n ? 'chip on' : 'chip', pick: () => put({ ...p, len: n }) })) : [], planLabel: on === 'week' ? 'Which week?' : on === 'month' ? 'Which month?' : 'Which day?', planDate: p ? (on === 'week' ? 'Week of ' + niceY(p.date) : on === 'month' ? parse(p.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : p.date === this.state.today ? 'Today' : WD[wdIdx(p.date)] + ' ' + niceY(p.date)) : '',
      planOpen: !!this.state.cal && this.state.calFor === 'plan', dueOpen: !!this.state.cal && this.state.calFor !== 'plan', togglePlan: () => this.setState({ calFor: 'plan', cal: this.state.cal && this.state.calFor === 'plan' ? null : base.slice(0, 8) + '01' }), toggleDue: () => this.setState({ calFor: 'due', cal: this.state.cal && this.state.calFor !== 'plan' ? null : (f.due || this.state.today).slice(0, 8) + '01' }) };
  }
