/* Smart Money Baskets. Adds state.money; income and expenses stay in state.transactions. */
(function () {
  var TYPES = {
    Household: ['Groceries','Vegetables','Electricity','Water','Gas','Internet','Rent','Maintenance','Other household'],
    Personal: ['Shopping','Clothing','Entertainment','Food','Personal care','Travel','Other personal'],
    Events: ['Decorations','Food','Shopping','Gifts','Travel','Other'],
    Investments: ['Silver','Mutual funds','Stocks','Fixed deposit','Recurring deposit','Other'],
    Savings: ['Emergency','Future','Short-term','Long-term','Other'],
    Custom: ['Other']
  };
  var today = function () { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()); };
  var id = function () { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var P = function (n) { return Math.round((+n || 0) * 100); };
  var money = function (p) { return (p < 0 ? '−₹' : '₹') + (Math.abs(p) / 100).toLocaleString('en-IN'); };
  function data(s) {
    if (s.money) return s.money;
    var names = { Household:'🏠', Personal:'👤', Events:'🎉', Investments:'📈', Savings:'🛟' };
    return { start: today(), moves: [], gold: [], goldRate: 0, templates: [],
      baskets: Object.keys(names).map(function (n) { return { id: 'b-' + n, name: n, type: n, icon: names[n], color: '#b8912f', budget: 0 }; }) };
  }
  /* All sums in paise. Moves never count as income or expense. '' = unallocated. */
  function totals(s) {
    var m = data(s), bal = { '': 0 }, spent = {};
    m.baskets.forEach(function (b) { bal[b.id] = 0; spent[b.id] = 0; });
    var key = function (k) { return bal[k] === undefined ? '' : k; };
    m.moves.forEach(function (v) { if (v.from !== '@open') bal[key(v.from)] -= P(v.amount); bal[key(v.to)] += P(v.amount); });
    (s.transactions || []).forEach(function (t) {
      var k = key(t.basketId || '');
      if (t.type === 'expense' && (k || t.date >= m.start)) { bal[k] -= P(t.amount); if (k) spent[k] += P(t.amount); }
      if (t.type === 'income' && t.date >= m.start) bal[''] += P(t.amount);
    });
    (m.holdings || []).forEach(function (h) { if (h.basketId) bal[key(h.basketId)] -= P(h.invested); });
    m.gold.forEach(function (g) { if (g.basketId) bal[key(g.basketId)] -= P(g.total); });
    return { bal: bal, spent: spent };
  }
  window.__baskets = { totals: totals, data: data };
  if (typeof document === 'undefined') return;

  var root, dlg, view = '', drawn, query = '', onTab = false;
  var S = function () { return window.__dev3cur; };
  function el(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k.slice(0, 2) === 'on') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }
    [].slice.call(arguments, 2).flat().forEach(function (c) { if (c != null) e.append(c); });
    return e;
  }
  var btn = function (label, fn, cls) { return el('button', { type: 'button', class: cls || '', onclick: fn }, label); };
  function save(fn) {
    window.__dev3set(function (s) {
      var n = Object.assign({}, s, { money: JSON.parse(JSON.stringify(data(s))), updatedAt: new Date().toISOString() });
      fn(n, n.money); return n;
    });
    setTimeout(draw, 50);
  }
  /* fields: [key, label, type or options, value] */
  function ask(title, fields, done) {
    var inputs = {}, err = el('p', { class: 'mb-warn', role: 'alert' }), busy = false;
    var rows = fields.map(function (f) {
      var i = Array.isArray(f[2]) ? el('select', {}, f[2].map(function (o) { o = [].concat(o); return el('option', { value: o[0] }, o[1] === undefined ? o[0] : o[1]); }))
        : el('input', f[2] === 'number' ? { type: 'number', step: '0.001', min: '0', inputmode: 'decimal' } : { type: f[2] || 'text' });
      if (f[3] !== undefined) i.value = f[3];
      inputs[f[0]] = i; return el('label', {}, f[1], i);
    });
    var form = el('form', {}, el('h3', {}, title), rows, err, el('div', { class: 'mb-row' }, btn('Cancel', function () { dlg.close(); }), el('button', { class: 'mb-main' }, 'Save')));
    form.onsubmit = function (e) {
      e.preventDefault(); if (busy) return;
      var v = {}; for (var k in inputs) v[k] = inputs[k].value;
      var problem = done(v);
      if (problem) err.textContent = problem; else { busy = true; dlg.close(); }
    };
    dlg.replaceChildren(form); dlg.showModal();
  }
  var open = function () { return data(S()).baskets.filter(function (b) { return !b.closed; }); };
  var choices = function () { return [['', 'Unallocated']].concat(open().map(function (b) { return [b.id, b.name]; })); };
  var accounts = function () { return [['', 'No account']].concat((S().accounts || []).map(function (a) { return [a.id, a.name]; })); };
  function adjust(s, t, sign) {
    s.accounts = (s.accounts || []).map(function (a) { return a.id === t.accountId ? Object.assign({}, a, { balance: (P(a.balance) + sign * (t.type === 'income' ? 1 : -1) * P(t.amount)) / 100 }) : a; });
  }
  function entry(type, basket, old) {
    var o = old || { date: today(), category: type === 'income' ? 'Salary' : '', basketId: basket && basket.id };
    var f = [['amount', 'Amount ₹', 'number', o.amount], ['category', 'Category', type === 'income' ? ['Salary', 'Other income'] : TYPES[basket ? basket.type : 'Custom'], o.category], ['date', 'Date', 'date', o.date], ['note', 'Note', 'text', o.note]];
    if (!old) f.push(['accountId', 'Account', accounts()]);
    ask((old ? 'Edit ' : 'Add ') + type, f, function (v) {
      var amount = P(v.amount) / 100;
      if (amount <= 0 || !v.date) return 'Enter an amount above zero and a date.';
      var twin = !old && (S().transactions || []).some(function (t) { return t.type === type && t.amount === amount && t.date === v.date && t.note === v.note && t.category === v.category && (t.basketId || '') === ((basket && basket.id) || ''); });
      if (twin && !confirm('An identical entry already exists. Add it again?')) return 'Not added.';
      save(function (s) {
        var t = Object.assign({ id: id(), type: type, tags: [], basketId: basket ? basket.id : '' }, old, v, { amount: amount });
        if (old) adjust(s, old, -1);
        adjust(s, t, 1);
        s.transactions = old ? s.transactions.map(function (x) { return x.id === old.id ? t : x; }) : [t].concat(s.transactions || []);
      });
    });
  }
  function transfer(from) {
    ask('Move money', [['from', 'From', choices(), from || ''], ['to', 'To', choices()], ['amount', 'Amount ₹', 'number']], function (v) {
      var p = P(v.amount);
      if (v.from === v.to) return 'Choose two different places.';
      if (p <= 0 || p > totals(S()).bal[v.from]) return 'Enter an amount up to ' + money(totals(S()).bal[v.from]) + '.';
      save(function (s, m) { m.moves.unshift({ id: id(), from: v.from, to: v.to, amount: p / 100, date: today() }); });
    });
  }
  function split(template, rid) {
    var free = totals(S()).bal[''], list = open();
    var f = [['mode', 'Split by', [['fixed', 'Rupees'], ['percent', 'Percent of unallocated']], template ? template.mode : 'fixed']]
      .concat(list.map(function (b) { return [b.id, b.name, 'number', template ? template.parts[b.id] : '']; }), [['tpl', 'Save as template (name, optional)']]);
    ask('Distribute ' + money(free), f, function (v) {
      var out = list.map(function (b) { var n = +v[b.id] || 0; return { to: b.id, p: v.mode === 'percent' ? Math.floor(free * n / 100) : P(n) }; }).filter(function (x) { return x.p > 0; });
      var sum = out.reduce(function (a, x) { return a + x.p; }, 0);
      if (!sum || sum > free) return 'Total is ' + money(sum) + '. It must be above zero and at most ' + money(free) + '.';
      save(function (s, m) {
        out.forEach(function (x) { m.moves.unshift({ id: id(), from: '', to: x.to, amount: x.p / 100, date: today() }); });
        if (rid) moveOn(s, m, rid);
        if (v.tpl) { var parts = {}; list.forEach(function (b) { parts[b.id] = v[b.id]; }); m.templates.push({ name: v.tpl, mode: v.mode, parts: parts }); }
      });
    });
  }
  function basketForm(b) {
    b = b || { type: 'Events', icon: '🎯', color: '#b8912f' };
    ask(b.id ? 'Edit basket' : 'New basket', [['name', 'Name', 'text', b.name], ['type', 'Kind', Object.keys(TYPES), b.type], ['icon', 'Icon', 'text', b.icon], ['color', 'Colour', 'color', b.color], ['budget', 'Budget ₹', 'number', b.budget], ['target', 'Savings goal ₹', 'number', b.target], ['desc', 'Description', 'text', b.desc]], function (v) {
      if (!v.name.trim()) return 'Give the basket a name.';
      save(function (s, m) { var n = Object.assign({}, b, v, { id: b.id || id(), budget: +v.budget || 0 }); var i = m.baskets.findIndex(function (x) { return x.id === n.id; }); if (i < 0) m.baskets.push(n); else m.baskets[i] = n; });
    });
  }
  function gold() {
    ask('Gold purchase', [['date', 'Purchase date', 'date', today()], ['grams', 'Grams', 'number'], ['rate', 'Price per gram ₹', 'number'], ['making', 'Making charges ₹', 'number', 0], ['gst', 'GST ₹', 'number', 0], ['basketId', 'Paid from', [['', 'Already owned / outside baskets']].concat(choices().slice(1))]], function (v) {
      var total = Math.round(+v.grams * P(v.rate)) + P(v.making) + P(v.gst);
      if (!(+v.grams > 0 && +v.rate > 0)) return 'Enter grams and price per gram.';
      if (v.basketId && total > totals(S()).bal[v.basketId]) return 'That basket does not have ' + money(total) + '.';
      save(function (s, m) { m.gold.unshift(Object.assign({ id: id(), total: total / 100 }, v)); });
    });
  }
  function csv() {
    var s = S(), m = data(s), name = function (k) { var b = m.baskets.find(function (x) { return x.id === k; }); return b ? b.name : k === '@open' ? 'Opening money' : 'Unallocated'; };
    var rows = [['Date', 'Type', 'Category', 'Basket', 'Amount', 'Note']]
      .concat((s.transactions || []).map(function (t) { return [t.date, t.type, t.category, name(t.basketId), t.amount, t.note]; }),
        m.moves.map(function (v) { return [v.date, 'move', '', name(v.from) + ' > ' + name(v.to), v.amount, '']; }),
        (m.holdings || []).map(function (h) { return [h.date, 'investment', h.kind, name(h.basketId), h.invested, h.name]; }),
        m.gold.map(function (g) { return [g.date, 'gold', g.grams + ' g', name(g.basketId), g.total, '']; }));
    var text = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); if (/^[=+@-]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    file('3dev-money.csv', 'text/csv', '\ufeff' + text);
  }
  function file(name, type, text) {
    var blob = new Blob([text], { type: type });
    if (window.D3Native && D3Native.saveFile) { var r = new FileReader(); r.onload = function () { D3Native.saveFile(name, r.result.split(',')[1]); }; r.readAsDataURL(blob); }
    else el('a', { href: URL.createObjectURL(blob), download: name }).click();
  }
  function pdf(title, lines) {
    var pages = [], objs = ['<</Type/Catalog/Pages 2 0 R>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Courier>>'];
    for (var i = 0; i < lines.length || !i; i += 55) pages.push(lines.slice(i, i + 55));
    var kids = pages.map(function (p) {
      var text = [title, ''].concat(p).map(function (l) { return '(' + String(l).replace(/₹/g, 'Rs ').replace(/−/g, '-').replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&') + ") '"; }).join('\n');
      var body = 'BT /F 10 Tf 13 TL 40 800 Td\n' + text + '\nET', n = objs.length + 1;
      objs.push('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F 3 0 R>>>>/Contents ' + (n + 1) + ' 0 R>>', '<</Length ' + body.length + '>>stream\n' + body + '\nendstream');
      return n + ' 0 R';
    });
    objs[1] = '<</Type/Pages/Kids[' + kids.join(' ') + ']/Count ' + kids.length + '>>';
    var out = '%PDF-1.4\n', at = objs.map(function (o, i) { var x = out.length; out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return x; }), xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + at.map(function (x) { return String(x).padStart(10, '0') + ' 00000 n \n'; }).join('') + 'trailer<</Size ' + (objs.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    return out;
  }
  function report(s, len) {
    var per = {};
    (s.transactions || []).forEach(function (t) {
      if (t.type === 'transfer') return;
      var k = t.date.slice(0, len), r = per[k] = per[k] || { income: 0, expense: 0, cat: {} };
      r[t.type] += P(t.amount);
      if (t.type === 'expense') { var b = data(s).baskets.find(function (x) { return x.id === t.basketId; }), c = (b ? b.name : 'Unallocated') + ' / ' + t.category; r.cat[c] = (r.cat[c] || 0) + P(t.amount); }
    });
    return Object.keys(per).sort().reverse().reduce(function (out, k) {
      var r = per[k];
      return out.concat(k + ': income ' + money(r.income) + ', spent ' + money(r.expense) + ', saved ' + money(r.income - r.expense), Object.keys(r.cat).map(function (c) { return '   ' + c + ' ' + money(r.cat[c]); }));
    }, []);
  }
  function advance(d, freq) {
    var p = d.split('-').map(Number), anchor = p[2];
    if (freq.w) return new Date(Date.UTC(p[0], p[1] - 1, anchor + 7)).toISOString().slice(0, 10);
    var y = p[0] + (freq.y ? 1 : 0), mo = p[1] - 1 + (freq.y ? 0 : 1), last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, mo, Math.min(freq.day, last))).toISOString().slice(0, 10);
  }
  function remind(s, r, gone) {
    s.reminders = (s.reminders || []).filter(function (x) { return x.id !== 'mr-' + r.id; });
    if (!gone) s.reminders.push({ id: 'mr-' + r.id, title: r.name + ' is due', date: r.next, time: '09:00', repeat: 'none', done: false });
  }
  function schedule() {
    ask('New recurring item', [['name', 'Name (salary, rent…)', 'text'], ['kind', 'Type', [['expense', 'Bill or expense'], ['income', 'Income'], ['split', 'Basket allocation (uses a template)']]], ['amount', 'Amount ₹ (not for allocation)', 'number'], ['basketId', 'Basket (expenses)', choices()], ['template', 'Template (allocation)', [''].concat(data(S()).templates.map(function (t) { return t.name; }))], ['freq', 'Repeats', ['Monthly', 'Weekly', 'Yearly']], ['next', 'Next due date', 'date', today()]], function (v) {
      if (!v.name.trim() || !v.next) return 'Enter a name and date.';
      if (v.kind === 'split' ? !v.template : !(P(v.amount) > 0)) return v.kind === 'split' ? 'Save an allocation template first (use Distribute).' : 'Enter an amount.';
      save(function (s, m) { var r = Object.assign({ id: id(), day: +v.next.slice(8) }, v); (m.recurring = m.recurring || []).push(r); remind(s, r); });
    });
  }
  function moveOn(s, m, rid) {
    var r = m.recurring.find(function (x) { return x.id === rid; });
    r.next = advance(r.next, { w: r.freq === 'Weekly', y: r.freq === 'Yearly', day: r.day }); remind(s, r);
  }
  function record(r) {
    if (r.kind === 'split') { var t = data(S()).templates.find(function (x) { return x.name === r.template; }); if (t) split(t, r.id); return; }
    if (!confirm('Record ' + r.name + ', ₹' + r.amount + ', dated ' + r.next + '?')) return;
    save(function (s, m) {
      var t = { id: id(), type: r.kind, amount: +r.amount, date: r.next, note: r.name, category: r.kind === 'income' ? 'Salary' : 'Bills', basketId: r.kind === 'income' ? '' : r.basketId, tags: [] };
      s.transactions = [t].concat(s.transactions || []); moveOn(s, m, r.id);
    });
  }
  function holding(h) {
    var o = h || { date: today() };
    var f = [['name', 'Name', 'text', o.name], ['kind', 'Kind', TYPES.Investments, o.kind], ['invested', 'Amount invested ₹', 'number', o.invested], ['current', 'Current value ₹', 'number', o.current], ['date', 'Date', 'date', o.date]];
    if (!h) f.push(['basketId', 'Paid from', [['', 'Already owned / outside baskets']].concat(choices().slice(1))]);
    ask(h ? 'Update investment' : 'Add investment', f, function (v) {
      var p = P(v.invested);
      if (!v.name.trim() || !(p > 0)) return 'Enter a name and amount.';
      if (!h && v.basketId && p > totals(S()).bal[v.basketId]) return 'That basket does not have ' + money(p) + '.';
      save(function (s, m) { var n = Object.assign({ id: id() }, h, v); m.holdings = (m.holdings || []).filter(function (x) { return x.id !== n.id; }).concat(n); });
    });
  }
  function extras(s, m) {
    var due = today();
    return [el('h3', {}, 'Recurring and reminders'), el('div', { class: 'mb-row' }, btn('Add recurring item', schedule)),
      el('ul', {}, (m.recurring || []).map(function (r) {
        return el('li', {}, el('span', {}, r.name + ', ' + r.freq.toLowerCase() + ', next ' + r.next), r.next <= due ? el('b', { class: 'mb-warn' }, 'Due') : null, btn('Record', function () { record(r); }),
          btn('Skip', function () { if (confirm('Skip ' + r.next + '?')) save(function (s, m) { moveOn(s, m, r.id); }); }),
          btn('Delete', function () { if (confirm('Delete this schedule?')) save(function (s, m) { m.recurring = m.recurring.filter(function (x) { return x.id !== r.id; }); remind(s, r, true); }); }));
      })),
      el('h3', {}, 'Other investments'), el('div', { class: 'mb-row' }, btn('Add investment', function () { holding(); })),
      el('ul', {}, (m.holdings || []).map(function (h) {
        return el('li', {}, el('span', {}, h.name + ' (' + h.kind + '), invested ' + money(P(h.invested))), el('b', {}, h.current ? 'Gain ' + money(P(h.current) - P(h.invested)) : 'No value yet'), btn('Update', function () { holding(h); }),
          btn('Delete', function () { if (confirm('Delete this investment?')) save(function (s, m) { m.holdings = m.holdings.filter(function (x) { return x.id !== h.id; }); }); }));
      })),
      el('h3', {}, 'Reports'), el('div', { class: 'mb-row' }, btn('Monthly PDF', function () { file('3dev-monthly.pdf', 'application/pdf', pdf('3 DEV monthly report', report(s, 7))); }), btn('Yearly PDF', function () { file('3dev-yearly.pdf', 'application/pdf', pdf('3 DEV yearly report', report(s, 4))); }), btn('Export CSV', csv)),
      el('ul', {}, report(s, 4).concat(report(s, 7).filter(function (l) { return l[0] !== ' '; }).slice(0, 12)).map(function (l) { return el('li', {}, l); }))];
  }
  function history(list) {
    return list.filter(function (t) { return [t.date, t.category, t.note, t.amount, t.type].join(' ').toLowerCase().includes(query.toLowerCase()); })
      .sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 100).map(function (t) {
        var b = data(S()).baskets.find(function (x) { return x.id === t.basketId; });
        return el('li', {}, el('span', {}, t.date + '  ' + t.category + (t.note ? ', ' + t.note : '')), el('b', {}, (t.type === 'income' ? '+' : '−') + money(P(t.amount))),
          t.type === 'transfer' ? null : btn('Edit', function () { entry(t.type, b, t); }),
          btn('Delete', function () { if (confirm('Delete this ' + t.type + ' of ' + money(P(t.amount)) + '?')) save(function (s) { adjust(s, t, -1); s.transactions = s.transactions.filter(function (x) { return x.id !== t.id; }); }); }));
      });
  }
  var stat = function (label, value) { return el('div', { class: 'mb-stat' }, el('span', {}, label), el('b', {}, value)); };
  function chart(tx) {
    var months = {}; tx.forEach(function (t) { if (t.type === 'expense') { var k = t.date.slice(0, 7); months[k] = (months[k] || 0) + P(t.amount); } });
    var keys = Object.keys(months).sort().slice(-6), max = Math.max.apply(null, keys.map(function (k) { return months[k]; }).concat(1));
    var inc = {}; tx.forEach(function (t) { if (t.type === 'income') { var k = t.date.slice(0, 7); inc[k] = (inc[k] || 0) + P(t.amount); } });
    keys = Object.keys(Object.assign({}, inc, months)).sort().slice(-6); max = Math.max.apply(null, keys.map(function (k) { return Math.max(months[k] || 0, inc[k] || 0); }).concat(1));
    var bar = function (k, v, cls, label) { return el('div', { class: 'mb-bar ' + cls }, el('span', {}, k), el('i', { style: 'width:' + v / max * 50 + '%' }), label + ' ' + money(v)); };
    return keys.map(function (k) { return [inc[k] ? bar(k, inc[k], 'in', 'in') : null, bar(k, months[k] || 0, '', 'spent')]; }).flat().filter(Boolean);
  }
  function draw() {
    if (!root || root.hidden || !S()) return;
    drawn = S();
    var s = S(), m = data(s), t = totals(s), tx = s.transactions || [], month = today().slice(0, 7);
    var b = m.baskets.find(function (x) { return x.id === view; });
    var sum = function (type, mo) { return tx.reduce(function (a, x) { return a + (x.type === type && x.date.slice(0, 7) === mo ? P(x.amount) : 0); }, 0); };
    var prev = new Date(month + '-15'); prev.setMonth(prev.getMonth() - 1); prev = prev.toISOString().slice(0, 7);
    var body;
    if (b) {
      var mine = tx.filter(function (x) { return x.basketId === b.id; });
      var inflow = m.moves.reduce(function (a, v) { return a + (v.to === b.id ? P(v.amount) : 0) - (v.from === b.id ? P(v.amount) : 0); }, 0);
      var limit = P(b.budget) || inflow, used = limit ? Math.round(t.spent[b.id] / limit * 100) : 0;
      body = [btn('Back', function () { view = ''; draw(); }), el('h2', {}, b.icon + ' ' + b.name + (b.closed ? ' (closed)' : '')), b.desc ? el('p', {}, b.desc) : null,
        el('div', { class: 'mb-grid' }, stat('Allocated', money(inflow)), stat('Spent', money(t.spent[b.id])), stat('Remaining', money(t.bal[b.id])), stat(b.budget ? 'Budget used' : 'Used', used + '%')),
        el('progress', { max: 100, value: used }),
        +b.target ? el('p', {}, 'Goal: ' + money(t.bal[b.id]) + ' of ' + money(P(b.target))) : null, +b.target ? el('progress', { max: P(b.target), value: Math.max(0, t.bal[b.id]) }) : null,
        el('div', { class: 'mb-row' }, b.closed ? null : btn('Add expense', function () { entry('expense', b); }, 'mb-main'), b.closed ? null : btn('Move money', function () { transfer(b.id); }), btn('Edit basket', function () { basketForm(b); }),
          btn(b.closed ? 'Reopen' : 'Close basket', function () { if (!b.closed && t.bal[b.id]) return alert('Move the remaining ' + money(t.bal[b.id]) + ' out before closing.'); save(function (s, m) { m.baskets.find(function (x) { return x.id === b.id; }).closed = !b.closed; }); })),
        chart(mine), el('ul', {}, history(mine))];
    } else {
      var inc = sum('income', month), exp = sum('expense', month), before = sum('expense', prev);
      var cats = {}; tx.forEach(function (x) { if (x.type === 'expense' && x.date.slice(0, 7) === month) cats[x.category] = (cats[x.category] || 0) + P(x.amount); });
      var top = Object.keys(cats).sort(function (a, c) { return cats[c] - cats[a]; })[0];
      var grams = m.gold.reduce(function (a, g) { return a + +g.grams; }, 0), cost = m.gold.reduce(function (a, g) { return a + P(g.total); }, 0), value = Math.round(grams * P(m.goldRate));
      var notes = [];
      (m.recurring || []).forEach(function (x) { if (x.next <= today()) notes.push(x.name + ' is due (' + x.next + ').'); });
      if (t.bal[''] > 0) notes.push('You have ' + money(t.bal['']) + ' unallocated.');
      if (t.bal[''] < 0) notes.push('Unallocated is below zero. Move money back from a basket.');
      if (before) notes.push('Spending is ' + Math.abs(Math.round((exp - before) / before * 100)) + '% ' + (exp > before ? 'higher' : 'lower') + ' than last month.');
      m.baskets.forEach(function (x) { if (x.budget && !x.closed) { var u = t.spent[x.id] / P(x.budget); if (u >= 0.7) notes.push(x.name + ': ' + Math.round(u * 100) + '% of budget spent.'); } });
      var ofType = function (k) { return m.baskets.reduce(function (a, x) { return a + (x.type === k ? t.bal[x.id] : 0); }, 0); };
      var search = el('input', { type: 'search', placeholder: 'Search history', 'aria-label': 'Search history', value: query });
      var list = el('ul', {}, history(tx));
      search.oninput = function () { query = search.value; list.replaceChildren.apply(list, history(tx)); };
      body = [
        el('section', { class: 'mb-hero' }, window.D3Toon ? window.D3Toon.bust('smart') : null, el('span', {}, 'Unallocated money'), el('strong', {}, money(t.bal[''])),
          el('div', { class: 'mb-row' }, btn('Add income', function () { entry('income'); }, 'mb-main'), btn('Distribute', function () { split(); }), btn('Move', function () { transfer(''); }),
            btn('Add opening money', function () { ask('Money you already had', [['amount', 'Amount ₹', 'number']], function (v) { if (!(P(v.amount) > 0)) return 'Enter an amount.'; save(function (s, m) { m.moves.unshift({ id: id(), from: '@open', to: '', amount: P(v.amount) / 100, date: today() }); }); }); })),
          m.templates.map(function (p) { return btn('Use ' + p.name, function () { split(p); }); })),
        notes.map(function (n) { return el('p', { class: 'mb-warn' }, n); }),
        el('div', { class: 'mb-grid' }, m.baskets.map(function (x) {
          return el('button', { type: 'button', class: 'mb-card', style: 'border-top-color:' + x.color, onclick: function () { view = x.id; query = ''; draw(); } }, el('span', {}, x.icon + ' ' + x.name + (x.closed ? ' (closed)' : '')), el('b', {}, money(t.bal[x.id])));
        }), btn('New basket', function () { basketForm(); }, 'mb-card')),
        el('h3', {}, 'This month'),
        el('div', { class: 'mb-grid' }, stat('Income', money(inc)), stat('Expenses', money(exp)), stat('Income minus expenses', money(inc - exp)), stat('Top category', top || 'None yet'), stat('In savings baskets', money(ofType('Savings'))), stat('Waiting to invest', money(ofType('Investments')))),
        chart(tx),
        el('h3', {}, 'Gold'),
        el('div', { class: 'mb-grid' }, stat('Holding', +grams.toFixed(3) + ' g'), stat('Invested', money(cost)), stat('Current value', m.goldRate ? money(value) : 'Set rate'), stat('Profit or loss', m.goldRate ? money(value - cost) : '–')),
        el('div', { class: 'mb-row' }, btn('Add purchase', gold), btn('Update gold rate', function () { ask('Current gold value', [['rate', '₹ per gram', 'number', m.goldRate]], function (v) { save(function (s, m) { m.goldRate = +v.rate || 0; }); }); })),
        el('ul', {}, m.gold.map(function (g) { return el('li', {}, el('span', {}, g.date + '  ' + g.grams + ' g at ₹' + g.rate + '/g'), el('b', {}, money(P(g.total))), btn('Delete', function () { if (confirm('Delete this gold purchase?')) save(function (s, m) { m.gold = m.gold.filter(function (x) { return x.id !== g.id; }); }); })); })),
        extras(s, m),
        el('h3', {}, 'Transfers'),
        el('ul', {}, m.moves.slice(0, 50).map(function (v) {
          var n = function (k) { var x = m.baskets.find(function (y) { return y.id === k; }); return x ? x.name : k === '@open' ? 'Opening money' : 'Unallocated'; };
          return el('li', {}, el('span', {}, v.date + '  ' + n(v.from) + ' to ' + n(v.to)), el('b', {}, money(P(v.amount))), btn('Undo', function () { if (confirm('Undo this transfer?')) save(function (s, m) { m.moves = m.moves.filter(function (x) { return x.id !== v.id; }); }); }));
        })),
        el('h3', {}, 'History'), search, list];
    }
    root.querySelector('.mb-body').replaceChildren.apply(root.querySelector('.mb-body'), body.flat().filter(Boolean));
  }
  var fab, entry;
  function openMoney() { root.hidden = false; view = ''; draw(); window.scrollTo(0, 0); }
  function mountFinanceEntry() {
    if (!onTab || !document.body) {
      if (entry) entry.hidden = true;
      return false;
    }
    var main = document.querySelector('main');
    if (!main) return false;
    if (!entry) {
      entry = el('section', { class: 'mb-entry', 'aria-label': 'Money Baskets' },
        el('div', { class: 'mb-entry-copy' },
          el('span', { class: 'mb-entry-kicker' }, 'YOUR MONEY, ORGANISED'),
          el('strong', {}, 'Money Baskets'),
          el('p', {}, 'Allocate income, track spending and keep savings goals in view.')
        ),
        btn('Open baskets  →', openMoney, 'mb-entry-open')
      );
    }
    if (!entry.isConnected || entry.parentNode !== main) main.insertBefore(entry, main.firstChild);
    entry.hidden = false;
    return true;
  }
  var prevNav = window.__d3nav;
  window.__d3nav = function (t, set) {
    if (prevNav) prevNav(t, set);
    onTab = t === 'finance';
    if (onTab) setTimeout(mountFinanceEntry, 0);
    else if (entry) entry.hidden = true;
  };
  setInterval(function () {
    if (!document.body) return;
    if (!root) {
      fab = btn('Money baskets', openMoney, 'mb-fab');
      root = el('div', { class: 'mb' }, el('header', {}, el('h2', {}, 'Money baskets'), btn('Close', function () { root.hidden = true; })), el('div', { class: 'mb-body' }));
      root.hidden = true; dlg = el('dialog', { class: 'mb-dlg' }); document.body.append(fab, root, dlg);
    }
    var ok = window.__dev3locked === false && S();
    var mounted = ok && mountFinanceEntry();
    fab.hidden = !(ok && onTab && !mounted);
    if (!ok) { root.hidden = true; if (dlg.open) dlg.close(); if (entry) entry.hidden = true; }
    else if (drawn !== S() && !dlg.open) draw();
  }, 500);
})();
