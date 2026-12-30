  // one exercise, cardio item or muscle at a time: { kind: 'ex' | 'cardio' | 'muscle', id }
  focusOn(kind, id, turnBody) {
    const f = this.state.bodyFocus, off = !id || (f && f.kind === kind && f.id === id);
    if (off) { this.setState({ bodyFocus: null, bodyAsk: '' }); return; }
    const x = this.focusHits({ kind, id }); this.setState({ bodyFocus: { kind, id }, bodyAsk: x && x.unknown ? x.name : '' });
    if (turnBody && x && x.main.length) { const back = x.main.filter((k) => MUSCLES.find((q) => q[0] === k)[3]).length; this.turn(back * 2 > x.main.length ? 1 : 0); }
  }
  focusHits(f) {
    if (!f) return null;
    const s = this.state, p = this.plan(), list = p && s.sel >= p.start && s.sel <= this.end(p) ? this.dayFor(p, s.sel).exercises : [];
    if (f.kind === 'muscle') { const q = MUSCLES.find((x) => x[0] === f.id); return q ? { name: q[1], main: [q[0]], help: [], by: list.filter((e) => { const h = this.hitsOf(e.name); return h && h.main.concat(h.help).includes(q[0]); }) } : null; }
    if (f.kind === 'cardio') { const c = (s.cardio[s.sel] || []).find((x) => x.id === f.id); return c ? { name: c.type === 'Other' && c.name ? c.name : c.type, main: (CARDIOHITS[c.type] || '').split(' ').filter(Boolean), help: [] } : null; }
    const e = list.find((x) => x.id === f.id), h = e && this.hitsOf(e.name); return e ? { name: e.name, main: h ? h.main : [], help: h ? h.help : [], unknown: !h } : null;
  }
  focusVals(rows) {
    const s = this.state, x = this.focusHits(s.bodyFocus), names = (l) => { const n = l.map((k, i) => { const v = MUSCLES.find((q) => q[0] === k)[1]; return i ? v.toLowerCase() : v; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''; };
    if (!x) return { hasPick: false, pickName: '', pickText: '' };
    if (s.bodyFocus.kind === 'muscle') { const r = rows.find((q) => q.k === s.bodyFocus.id), by = x.by.map((e) => e.name).join(', '); return { hasPick: true, pickName: x.name, pickText: (r ? r.text : s.bodyWeek ? 'Not trained this week' : 'Not in this day’s workout') + (by ? '. Worked by ' + by : '') + '.' }; }
    return { hasPick: true, pickName: x.name, pickText: !x.main.length ? (x.unknown ? 'Choose the muscles it works below.' : 'No muscles set for this activity.') : 'Works ' + names(x.main).toLowerCase() + '.' + (x.help.length ? ' Also uses ' + names(x.help).toLowerCase() + ', shown lighter.' : '') };
  }
