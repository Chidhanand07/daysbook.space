import re, json, os, colorsys
R=os.path.dirname(os.path.abspath(__file__)); rd=lambda p:open(os.path.join(R,p)).read()
def sub(t,a,b,n=1):
    assert t.count(a)>=1,('missing',a[:90]); return t.replace(a,b) if n==0 else t.replace(a,b,n)
PAGES=['Main','Gym','Reading','Learning','Goals','Food','Health','Profile']

# ---------- dark values ----------
DARK={'47193f':'#d6a4ce','876a82':'#e6c2df','41193a':'#c791bd','64305f':'#e6c2df','fffaff':'#210f1e','e58a4e':'#f0a067','a8435f':'#e07f93','b3261e':'#ff958b',
 'e8e5eb':'#110c14','f1eff3':'#1a141e','8a5a86':'#9d6c99','b8622f':'#c4703a','c9a3c4':'#735183','94708d':'#a98aa3','fffeff':'#1f1824'}
NAMED={'f8d3b6':'ev','3a1a0a':'evt'}
BLUE={'1f6aa6','2b7fc0','58b4f0','74c2f2','99d6ff','a3dbff','def2ff'}
KEEP={'8d9fb4','b9c7d6','dbe3ec','283132','17161b','ffffff','000000'}
def dark(h):
    if h in DARK: return DARK[h]
    r,g,b=[int(h[i:i+2],16)/255 for i in(0,2,4)]; l=(max(r,g,b)+min(r,g,b))/2
    def ramp(P):
        for (a,x),(c,y) in zip(P,P[1:]):
            if l<=c: return x+(y-x)*max(0,l-a)/(c-a)
        return P[-1][1]
    L=ramp([(0,.96),(.10,.95),(.21,.86),(.33,.72),(.40,.655),(.50,.53),(.58,.44),(.70,.34),(.78,.275),(.92,.175),(.97,.135),(1,.115)])
    return '#'+''.join('%02x'%round(v*255) for v in colorsys.hls_to_rgb(285/360,L,.15))
used={}
def tint(t):
    def h(m):
        c=m.group(1).lower()
        if c in NAMED: return 'var(--%s)'%NAMED[c]
        if c in KEEP: return m.group(0)
        used['x'+c]=('#'+c,dark(c)); return 'var(--x%s)'%c
    t=re.sub(r'#([0-9a-fA-F]{6})(?![0-9a-zA-Z])',h,t)
    def o(m):
        a=m.group(2); used['o'+a.replace('.','').lstrip('0').rjust(1,'0')+'_'+str(len(a))]=('rgba(44,24,48,%s)'%a,'rgba(246,234,250,%s)'%a); return 'var(--o%s_%d)'%(a.replace('.','').lstrip('0').rjust(1,'0'),len(a))
    t=re.sub(r'rgba\((44,24,48),([\d.]+)\)',o,t)
    def s(m): used['s'+m.group(1)[1:]]=('rgba(52,28,60,%s)'%m.group(1),'rgba(0,0,0,.6)'); return 'var(--s%s)'%m.group(1)[1:]
    return re.sub(r'rgba\(52,28,60,(\.\d+)\)',s,t)
def tintpage(t):
    i=t.index('<style>'); k=t.rindex('<script'); head,mid,js=t[:i],t[i:k],t[k:]
    out=[]
    for l in js.split('\n'):
        if l.startswith('const PALETTE'): l="const PALETTE = [['#fffaff', 'var(--p0)'], ['var(--evt)', 'var(--p1)'], ['#fffaff', 'var(--p2)'], ['var(--evt)', 'var(--p3)'], ['var(--pt4)', 'var(--p4)'], ['#fffaff', 'var(--p5)']];"
        elif l.startswith(('const COVERS','const ART')): pass
        else: l=re.sub(r"'(#[0-9a-fA-F]{6})'",lambda m:"'"+tint(m.group(1))+"'",l)
        out.append(l)
    return head+tint(mid)+'\n'.join(out)

# ---------- shared changes ----------
SW='''<button class="lookb" aria-label="{{lookAria}}" title="{{lookAria}}" onClick="{{flipLook}}"><svg class="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/></svg><svg class="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/></svg></button>'''
def shared(t):
    t=re.sub(r'@media \(min-width:\d+px\)\{:root\{--z:[\d.]+\}\} ?','',t)
    t=sub(t,'</style>',rd('parts/look.css')+rd('parts/wide.css')+'</style>')
    t=t.replace('--ring:rgba(71,25,63,.2)','--ring:color-mix(in srgb,var(--x47193f) 22%,transparent)')
    t=t.replace('Learning.dc.html','Planner.dc.html')
    i=t.index('</nav>',t.index('<nav class="glass side"')); t=t[:i].rstrip()+'\n    '+SW+'\n  '+t[i:]
    t=sub(t,"const WU = () =>",rd('parts/look.js')+"const WU = () =>")
    t=sub(t,"watchMe() { if (this._me) return; this._me = (e) => { if (e.key === ME) this.setState({ meTick: Date.now() }); };","setLook(v) { lookNow = { ...lookNow, ...v }; try { localStorage.setItem(ME, JSON.stringify({ ...me(), ...v })); lookNow = {}; } catch (e) {} look(); this.setState({ meTick: Date.now() }); }\n  watchMe() { look(); if (this._me) return; const q = lookSys(); if (q && q.addEventListener) q.addEventListener('change', () => { look(); this.setState({ meTick: Date.now() }); }); this._me = (e) => { if (e.key === ME) { look(); this.setState({ meTick: Date.now() }); } };")
    t=sub(t,"return { wu: WU(),","return { lookAria: isDark() ? 'Switch to light mode' : 'Switch to dark mode', flipLook: () => this.setLook({ theme: isDark() ? 'light' : 'dark' }), wu: WU(),")
    return t
def vars_css():
    f=lambda i:''.join('--%s:%s;'%(k,v[i]) for k,v in sorted(used.items()))
    return '\n/* every colour, light then dark */\n:root{--ev:#f8d3b6;--evt:#3a1a0a;--p0:#47193f;--p1:#f6c7a3;--p2:#7c4a76;--p3:#ee9f6a;--p4:#dccbe0;--p5:#5d3a66;--pt4:#2c1029;%s}\nhtml[data-look="dark"]{color-scheme:dark;--p0:#7a3a6e;%s}\nhtml[data-look="dark"] input,html[data-look="dark"] select{color-scheme:dark}\n'%(f(0),f(1))

# ---------- learning: board and planner share one class ----------
def learn(t):
    t=sub(t,'</style>',rd('parts/plan.css')+'</style>'); js=t.rindex('<script'); H,J=t[:js],t[js:]
    J=sub(J,"return v && v.topics && v.studied ? this.withTickets(v) : null;","return v && v.topics && v.studied ? this.withPlans(this.withTickets(v), iso(new Date())) : null;")
    J=sub(J,"const today = iso(new Date()), v = this.readLearn() || this.seedLearn(today);","const today = iso(new Date()), v = this.readLearn() || this.withPlans(this.seedLearn(today), today);")
    J=sub(J,"...this.seedLearn(s.today), timer","...this.withPlans(this.seedLearn(s.today), s.today), timer")
    J=sub(J,"freshUi(today) { return {","freshUi(today) { return { nk: null, pd: today, hideT: [], gh: null, rs: null, mm: null, calFor: 'due',")
    J=sub(J,"studied: s.studied, timer: s.timer }); }","studied: s.studied, timer: s.timer, planView: s.planView, planRail: s.planRail, planSeed: s.planSeed }); }")
    # tickets carry their plan
    J=sub(J,"openTicket(k, topic, due) {","openTicket(k, topic, due, plan) { if (!k && !topic) { this.openTopicFirst(); return; }")
    J=sub(J,"note: k.note, due: k.due }","note: k.note, due: k.due, plan: k.plan || null }")
    J=sub(J,"due: due || '', status: 'todo' }","due: due || '', status: 'todo', plan: plan || null }")
    J=sub(J,"note: f.note.trim(), due: f.due }","note: f.note.trim(), due: f.due, plan: f.plan || null }")
    J=sub(J,"due: p.due || '', status: to,","due: p.due || '', plan: p.plan || null, status: to,")
    # one date popup serves the due date and the plan
    J=sub(J,"val = tk ? tk.due : s.lf.date,","isP = !!tk && s.calFor === 'plan' && !!tk.plan, val = tk ? (isP ? tk.plan.date : tk.due) : s.lf.date,")
    J=sub(J,"dateText: !val ? 'No due date' : val === s.today ? 'Today' : niceY(val), dateAria: (tk ? 'Due date, ' : 'Date, ') + (val ? niceY(val) : 'none'),","dateText: tk ? (tk.due ? (tk.due === s.today ? 'Today' : niceY(tk.due)) : 'No due date') : val === s.today ? 'Today' : niceY(val), dateAria: tk ? 'Due date, ' + (tk.due ? niceY(tk.due) : 'none') : 'Date, ' + niceY(val),")
    J=sub(J,"calNote: tk ? 'When should it be done?'","calNote: isP ? 'When will you work on it?' : tk ? 'When should it be done?'")
    J=sub(J,"const pick = (d) => { if (tk) this.setState","const pick = (d) => { if (isP) this.setState((q) => ({ tk: { ...q.tk, plan: this.planFor(q.tk.plan.on, d, q.tk.plan.at, q.tk.plan.len) }, cal: null })); else if (tk) this.setState")
    # board cards show the plan
    J=sub(J,"dueCls: late ? 'due late' : 'due',","...this.noteVals(k), planned: k.plan && k.status !== 'done' ? (this.missed(k) ? 'Missed, was ' : 'Planned ') + this.planText(k.plan) : '', planShow: k.plan && k.status !== 'done' ? 'block' : 'none', dueCls: late ? 'due late' : 'due',")
    # old month view goes; the planner replaces it
    a=J.index('  monthVals(sel) {'); b=J.index('  ticketVals() {'); J=J[:a]+rd('parts/plan.js')+"  openTopicFirst() { this.setState({ tk: null }); location.href = 'BOARDPAGE'; }\n"+J[b:]
    J=sub(J,"...this.monthVals(sel), ...this.ticketVals(),","...this.ticketVals(), ...this.dialogPlan(), ...PLANVALS, msgInline: s.msg ? 'inline' : 'none',")
    a=J.index("      views: [['Board'"); b=J.index("newTicket: () => this.openTicket(null, t.id)",a); J=J[:a]+'      '+J[b:]
    # dialog
    CALB=H[H.index('<div class="dfield"',H.index('aria-label="{{kHead}}"')):]; CALB=CALB[:CALB.index('</div><sc-if value="{{hasDue}}"')+6]
    due=CALB.replace('{{calOpen}}','{{dueOpen}}').replace('{{toggleCal}}','{{toggleDue}}')
    pln=CALB.replace('{{calOpen}}','{{planOpen}}').replace('{{toggleCal}}','{{togglePlan}}').replace('Due date</span>','{{planLabel}}</span>').replace('{{dateAria}}','Choose the date').replace('{{dateText}}','{{planDate}}')
    H=sub(H,CALB,due)
    PL='''<div class="kplan"><span class="lab">Plan it for</span><div class="ksteps"><sc-for list="{{kWhen}}" as="m" hint-placeholder-count="5"><button class="{{m.cls}}" aria-pressed="{{m.on}}" onClick="{{m.pick}}">{{m.name}}</button></sc-for></div><sc-if value="{{kPlanned}}" hint-placeholder-val="{{false}}"><div class="kprow">'''+pln+'''<sc-if value="{{kTimed}}" hint-placeholder-val="{{false}}"><label><span class="lab">Start</span><input class="in" type="time" step="900" value="{{kAt}}" onChange="{{onKAt}}"></label></sc-if></div></sc-if><sc-if value="{{kTimed}}" hint-placeholder-val="{{false}}"><div class="ksteps lens"><sc-for list="{{kLens}}" as="m" hint-placeholder-count="5"><button class="{{m.cls}}" aria-pressed="{{m.on}}" onClick="{{m.pick}}">{{m.name}}</button></sc-for></div></sc-if></div>
      '''
    j=H.index('{{onKNote}}"></textarea></label>')+len('{{onKNote}}"></textarea></label>'); H=H[:j]+'\n      '+PL.strip()+H[j:]
    H=sub(H,'<label><span class="lab">Title</span><input id="ktitle"','<sc-if value="{{kNew}}" hint-placeholder-val="{{false}}"><label><span class="lab">Topic</span><select class="in" value="{{kTopicId}}" onChange="{{onKTopic}}"><sc-for list="{{kTopics}}" as="o" hint-placeholder-count="3"><option value="{{o.id}}">{{o.title}}</option></sc-for></select></label></sc-if>\n      <label><span class="lab">Title</span><input id="ktitle"')
    H=sub(H,'<div class="kwhen" style="display:{{k.whenShow}}">','<div class="kwhen" style="display:{{k.planShow}}"><div>{{k.planned}}</div></div>\n          <div class="kwhen" style="display:{{k.whenShow}}">')
    # notes live on each ticket
    H=sub(H,'<span class="lab">Details</span><textarea class="in" placeholder="What to cover, or how you will know you have learned it"','<span class="lab">Notes</span><textarea class="in" placeholder="What to cover, what to remember, how you will know you have learned it"')
    H=sub(H,'draggable="true" onDragStart="{{k.drag}}" onDragEnd="{{k.dragEnd}}">\n          <button class="kopen"','draggable="{{k.still}}" onDragStart="{{k.drag}}" onDragEnd="{{k.dragEnd}}">\n          <button class="kopen"')
    H=sub(H,'          <div class="kact"><sc-if value="{{k.todo}}"','''          <sc-if value="{{k.hasNote}}" hint-placeholder-val="{{false}}"><button class="knote" aria-label="{{k.noteAria}}" title="Edit note" onClick="{{k.editNote}}">{{k.noteText}}</button></sc-if>
          <sc-if value="{{k.noteOn}}" hint-placeholder-val="{{false}}"><div class="knedit"><textarea id="knote" class="in" aria-label="Note" placeholder="Anything worth keeping" value="{{k.noteVal}}" onChange="{{k.onNote}}" onKeyDown="{{k.noteKey}}" onBlur="{{k.noteSave}}"></textarea><button class="chip on" onMouseDown="{{k.hold}}" onClick="{{k.noteSave}}">Save note</button></div></sc-if>
          <sc-if value="{{k.noNote}}" hint-placeholder-val="{{true}}"><button class="link knadd" aria-label="{{k.noteAdd}}" onClick="{{k.editNote}}">+ Add note</button></sc-if>
          <div class="kact"><sc-if value="{{k.todo}}"''')
    H=sub(H,'<h2 class="h2">Notes and links</h2>','<h2 class="h2">Links</h2>')
    a=H.index('        <div class="panel nbox nnote">'); e=H.index('        <div class="panel nbox nlinks">'); H=H[:a]+H[e:]
    H=sub(H,'<div class="panel nbox nlinks"><h3>Links</h3>','<div class="nlinks">'); H=sub(H,'<div class="ncols">','<div>')
    a=H.index('<sc-if value="{{tNew}}" hint-placeholder-val="{{true}}"><label class="tfull"><span class="lab">First notes'); e=H.index('</sc-if>',a)+8; H=H[:a]+H[e:]
    H=sub(H,'break it into tickets on the board. It','break it into tickets on the board. Each ticket keeps its own notes. It')
    return H,J
def board(H,J):
    H=sub(H,'<h1 class="h1">Learning</h1>','<h1 class="h1">Learning</h1>\n      <nav class="lswitch" aria-label="Learning views"><a class="chip" href="Planner.dc.html">Calendar</a><span class="chip on" aria-current="page" style="display:inline-flex; align-items:center">Board</span></nav>')
    a=H.index('<div class="seg" role="group" aria-label="View">'); b=H.index('<div role="status" class="kmsg"'); H=H[:a]+H[b:]
    a=H.index('      <sc-if value="{{isCal}}"'); b=H.index('    </section></sc-if>',a); H=H[:a]+H[b:]
    H=sub(H,'<sc-if value="{{isBoard}}" hint-placeholder-val="{{true}}"><div class="board">','<div class="board">'); H=sub(H,'      </div></sc-for></div></sc-if>\n','      </div></sc-for></div>\n')
    return H+J.replace('...PLANVALS, ','').replace('BOARDPAGE','Learning.dc.html')
def planner(H,J):
    a=H.index('    <header',H.index('<div class="main">')); d=H.index('  <sc-if value="{{kOpen}}"')
    H=H[:a]+rd('parts/planner.html').replace('@@BOARD@@','Learning.dc.html')+H[d:]
    H=sub(H,'<div class="main">','<div class="main wide">')
    J=J.replace("  componentDidUpdate() { const v = this.stored(","  componentDidUpdate() { this.settle(); const v = this.stored("); assert J.count('this.settle(); const v')==1; J=sub(J,"window.addEventListener('storage', this._sync); document","this._keys = (e) => this.hotkey(e); document.addEventListener('keydown', this._keys); setTimeout(() => this.settle(), 60); window.addEventListener('storage', this._sync); document")
    H=H.replace('<title>Daybook — Learning</title>','<title>Daybook — Learning calendar</title>')
    return H+J.replace('...PLANVALS, ','...this.planVals(), ').replace('BOARDPAGE','Learning.dc.html')

out={}
for p in PAGES:
    t=shared(rd('base/%s.dc.html'%p))
    if p=='Learning':
        H,J=learn(t); out['Learning']=board(H,J); out['Planner']=planner(H,J)
    else: out[p]=t
P=out['Profile']
P=sub(P,": 'Aubergine means",": lookWords()[0] + ' means")
P=sub(P,'goal, apricot means',"goal, ' + lookWords()[1] + ' means")
CARD='''<section class="glass card lookcard">
      <div class="head"><h2 class="h2">Appearance</h2><div class="seg end" role="group" aria-label="Light or dark"><sc-for list="{{looks}}" as="l" hint-placeholder-count="3"><button class="{{l.cls}}" aria-pressed="{{l.on}}" onClick="{{l.pick}}">{{l.name}}</button></sc-for></div></div>
      <div class="themes"><sc-for list="{{themes}}" as="t" hint-placeholder-count="12"><button class="{{t.cls}}" aria-pressed="{{t.on}}" onClick="{{t.pick}}"><div class="tpic" style="background:{{t.page}}"><u style="background:{{t.card}}"><i style="background:{{t.acc}}; width:85%"></i><i style="background:{{t.mid}}; width:55%"></i></u><s style="background:{{t.acc}}"></s><s style="background:{{t.acc2}}"></s></div><span>{{t.name}}</span></button></sc-for></div>
    </section>

    '''
i=P.index('<h2 class="h2">Settings</h2>'); i=P.rindex('<div class="pair">',0,i); P=P[:i]+CARD+P[i:]
P=sub(P,"isKg: WU() === 'kg',","looks: [['Light', 'light'], ['Dark', 'dark'], ['Match device', 'auto']].map(([name, k]) => ({ name, on: lookPick() === k, cls: cls(lookPick() === k), pick: () => this.setLook({ theme: k }) })), themes: THEMES.map((t) => { const d = isDark() ? 1 : 0, on = themeNow() === t, tone = (k) => shade(NEUTRALS.find((q) => q[0] === k)[1][d], t); return { name: t.name, on, cls: on ? 'theme on' : 'theme', page: tone('e8e5eb'), card: tone('fefdff'), acc: t.c[d][0], acc2: t.c[d][1], mid: t.c[d][2], pick: () => this.setLook({ palette: t.id }) }; }), isKg: WU() === 'kg',")
P=sub(P,'</style>',rd('parts/stats.css')+'</style>')
i=P.index('<h2 class="h2">Activity</h2>'); i=P.rindex('<section',0,i); P=P[:i]+rd('parts/stats.html')+P[i:]
P=sub(P,"  pageVals() {",rd('parts/stats.js')+"  pageVals() {")
P=sub(P,"      initials: words.length","      ...this.statVals(gym),\n      initials: words.length")
out['Profile']=P
G=out['Gym']
G=sub(G,"const DIM = [0.27, 0.25, 0.29], GOLD = [0.075, 0.008, 0.06], GREEN = [0.72, 0.19, 0.045];","const BODYCOL = { light: [[0.27, 0.25, 0.29], [0.075, 0.008, 0.06], [0.72, 0.19, 0.045]], dark: [[0.075, 0.066, 0.085], [0.74, 0.27, 0.62], [0.8, 0.25, 0.06]] };\nconst FLATCOL = { light: [[200, 71, 229], [194, 25, 138], [205, 63, 78]], dark: [[88, 222, 240], [78, 160, 160], [94, 212, 103]] };\nconst bodyCol = () => { const t = themeNow(), d = isDark() ? 'dark' : 'light'; return t === THEMES[0] ? BODYCOL[d] : [BODYCOL[d][0], linear(t.c[d === 'dark' ? 1 : 0][0]), linear(t.c[d === 'dark' ? 1 : 0][1])]; };\nconst flatCol = () => { const d = isDark() ? 'dark' : 'light', c = themeNow().c[d === 'dark' ? 1 : 0].map(hexIn); return themeNow() === THEMES[0] ? FLATCOL[d] : [0, 1, 2].map((i) => [FLATCOL[d][i][0], c[0][i], c[1][i]]); };\nlet [DIM, GOLD, GREEN] = BODYCOL.light;")
G=sub(G,"[[200, 71, 229], [194, 25, 138], [205, 63, 78]].map(([a, g, e])","flatCol().map(([a, g, e])")
G=sub(G,"g = new THREE.BufferGeometry(), n = reg.length;","g = new THREE.BufferGeometry(), n = reg.length; [DIM, GOLD, GREEN] = bodyCol();")
G=sub(G,"b.light = (lev) =>","b.paint = () => { [DIM, GOLD, GREEN] = bodyCol(); GAP = GOLD.map((v, j) => v - DIM[j]); GAPE = GREEN.map((v, j) => v - DIM[j]); if (!t0) { from = cur.slice(); t0 = performance.now(); } b.wake(); };\n      b.light = (lev) =>")
G=sub(G,"const key = JSON.stringify(this._lev);","const tone = lookKey; if (this._b && this._b.tone !== tone) { this._b.tone = tone; this._b.paint(); }\n    const key = JSON.stringify(this._lev);")
G=sub(G,"'Aubergine is trained, stronger with more sets. Apricot is still planned.' : 'Aubergine is done, apricot is still planned.'","lookWords()[0] + ' is trained, stronger with more sets. ' + capital(lookWords()[1]) + ' is still planned.' : lookWords()[0] + ' is done, ' + lookWords()[1] + ' is still planned.'")
G=sub(G,'</style>',rd('parts/focus.css')+'</style>')
G=sub(G,"  bodyVals() {",rd('parts/focus.js')+"  bodyVals() {")
G=sub(G,"bodyPick: 0,","bodyFocus: null,")
G=sub(G,"this.setState({ bodyPick: votes[0] || 0 });","const m = MUSCLES.find((q) => q[2] === votes[0]); this.focusOn('muscle', m ? m[0] : '');")
G=sub(G,"    this._lev = lev; this._side","    const fx = this.focusHits(s.bodyFocus); if (fx) MUSCLES.forEach(([k, , id]) => { lev[id] = fx.main.includes(k) ? 1 : fx.help.includes(k) ? 0.4 : 0; });\n    rows.forEach((r) => { r.on = !!fx && fx.main.concat(fx.help).includes(r.k); r.cls = r.on ? 'mrow on' : 'mrow'; r.pick = () => this.focusOn('muscle', r.k, true); });\n    this._lev = lev; this._side")
a=G.index("hasPick: !!s.bodyPick,"); b=G.index("bodyNote: (s.bodyWeek",a); G=G[:a]+"...this.focusVals(rows), clearPick: () => this.focusOn('', ''), "+G[b:]
G=sub(G,"bodyNote: (s.bodyWeek","bodyNote: fx ? '' : (s.bodyWeek"); G=sub(G,"' Drag to turn, tap a muscle for its name.' : '')","' Drag to turn.' : '') + ' Click an exercise or a muscle to see it alone.'")
G=sub(G,"pick: () => this.setState({ bodyWeek: w })","pick: () => this.setState({ bodyWeek: w, bodyFocus: null })")
G=sub(G,"flat: MUSCLES.map(([k, , id]) => ({ d:","flat: MUSCLES.map(([k, name, id]) => ({ k, name, pick: (e) => { e.stopPropagation(); this.focusOn('muscle', k); }, d:")
G=sub(G,'<svg class="flat" viewBox="0 0 460 460" role="img" aria-label="{{bodyAria}}">','<svg class="flat" viewBox="0 0 460 460" role="img" aria-label="{{bodyAria}}" onClick="{{clearPick}}">')
G=sub(G,'<path d="{{f.d}}" fill="{{f.fill}}"/>','<path data-m="{{f.k}}" d="{{f.d}}" fill="{{f.fill}}" onClick="{{f.pick}}"><title>{{f.name}}</title></path>')
G=sub(G,'<span>{{pickText}}</span></sc-if>','<span>{{pickText}}</span><button class="link" onClick="{{clearPick}}">Show all</button></sc-if>')
G=sub(G,'<button class="mrow" onClick="{{m.pick}}">','<button class="{{m.cls}}" aria-pressed="{{m.on}}" onClick="{{m.pick}}">')
G=sub(G,'onClick="{{r.open}}" aria-expanded="{{r.isOpen}}"><b>','onClick="{{r.show}}" aria-pressed="{{r.lit}}" title="Show the muscles it works"><b>')
G=sub(G,'<button class="{{c.nameCls}}" onClick="{{c.edit}}">','<button class="{{c.nameCls}}" onClick="{{c.show}}" aria-pressed="{{c.lit}}" title="Show the muscles it works">')
LIT="lit: this.isLit('%s', %s), show: () => this.focusOn('%s', %s.id, true), "
G=sub(G,"nameCls: done ? 'exname done' : 'exname',",LIT%('ex','e','ex','e')+"nameCls: (done ? 'exname done' : 'exname') + (this.isLit('ex', e) ? ' lit' : ''),")
G=sub(G,"nameCls: c.done ? 'exname done' : 'exname',",LIT%('cardio','c','cardio','c')+"nameCls: (c.done ? 'exname done' : 'exname') + (this.isLit('cardio', c) ? ' lit' : ''),")
G=sub(G,"  focusVals(rows) {","  isLit(kind, x) { const f = this.state.bodyFocus; if (!f) return false; if (f.kind === kind) return f.id === x.id; if (f.kind !== 'muscle') return false; const h = kind === 'ex' ? this.hitsOf(x.name) : { main: (CARDIOHITS[x.type] || '').split(' '), help: [] }; return !!h && h.main.concat(h.help).includes(f.id); }\n  focusVals(rows) {")
G=sub(G,"const view = this.state.sel + this.state.bodyWeek;","const view = this.state.sel + this.state.bodyWeek; if (this._seenDay && this._seenDay !== this.state.sel && this.state.bodyFocus) { this._seenDay = this.state.sel; this.setState({ bodyFocus: null, bodyAsk: '' }); return; } this._seenDay = this.state.sel;")
out['Gym']=G
HGT=json.loads(rd('heights.json'))
tinted={p:tintpage(t) for p,t in out.items()}; css=vars_css()
ACC={'47193f','876a82','41193a','64305f','fffaff','e58a4e','a8435f','8a5a86','b8622f','c9a3c4','94708d','b3261e'}|BLUE
NEUT=' '.join('%s:%s'%(k[1:],v[1][1:]) for k,v in sorted(used.items()) if k[0]=='x' and k[1:] not in ACC)
tinted={p:t.replace('@@NEUTRALS@@',NEUT) for p,t in tinted.items()}
canvas=json.loads(rd('base/canvas.json')); B=canvas['boards']
for i,p in enumerate(['Main','Gym','Reading','Goals']): B[p+'.dc.html']['h']=HGT[p]
row2=max(HGT[p] for p in('Main','Gym','Reading','Goals'))+120
B['Planner.dc.html']={'x':0,'y':0,'w':1280,'h':0,'expand':'fill','is_interactive':True,'title':'Learning calendar'}; B['Learning.dc.html']['title']='Learning board'
for i,p in enumerate(['Food','Health','Profile','Planner','Learning']): B[p+'.dc.html'].update(x=1360*i,y=row2,h=HGT[p])
canvas['order']=[x+'.dc.html' for x in('Main','Gym','Reading','Planner','Learning','Goals','Food','Health','Profile')]
for p,t in tinted.items():
    assert t.count('<div class="main')==1; t=t.replace('<div class="main','<div class="pg-%s main'%p)
    t=t.replace('<style>','<style>'+css,1); t=re.sub(r'"height":\d+','"height":%d'%HGT[p],t,1)
    for d in('project','preview'): open(os.path.join(R,d,p+'.dc.html'),'w').write(t)
open(os.path.join(R,'project/canvas.json'),'w').write(json.dumps(canvas,indent=1,ensure_ascii=False))
print(len(used),'colours',{p:len(t) for p,t in tinted.items()})
