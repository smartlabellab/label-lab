/* ═══════════════════════════════════════════════════════════════
   라벨 랩 LABEL LAB — 앱 로직 (바닐라 JS, 의존성 0)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.LABEL_LAB_DATA;
  if (!D) {
    document.body.innerHTML = '<p style="padding:24px;font-family:sans-serif">데이터를 불러오지 못했어요. assets/js/data.js 를 확인해 주세요.</p>';
    return;
  }

  var ING = D.ingredients;
  var ING_BY_ID = {};
  ING.forEach(function (i) { ING_BY_ID[i.id] = i; });
  var NUT = D.nutrients;
  var NUT_BY_ID = {};
  NUT.forEach(function (n) { NUT_BY_ID[n.id] = n; });
  var RULES = D.rules;
  var RULE_BY_ID = {};
  RULES.forEach(function (r) { RULE_BY_ID[r.id] = r; });
  var CYP = D.cyp;
  var CYP_BY_ID = {};
  CYP.forEach(function (c) { CYP_BY_ID[c.id] = c; });
  var MAJOR_LABEL = {}, MAJOR_SHORT = {}, MAJOR_BY_ID = {}, SUB_LABEL = {};
  (D.majorCategories || []).forEach(function (c) {
    MAJOR_LABEL[c.id] = c.label; MAJOR_SHORT[c.id] = c.short; MAJOR_BY_ID[c.id] = c;
    (c.subs || []).forEach(function (s) { SUB_LABEL[s.id] = s.label; });
  });
  var TYPE_LABEL = D.typeLabels;
  var PRODUCTS = D.products || [];
  var PRODUCT_BY_ID = {};
  PRODUCTS.forEach(function (p) { PRODUCT_BY_ID[p.id] = p; });
  var FACTCHECKS = D.factChecks || [];
  var FC_BY_ID = {};
  FACTCHECKS.forEach(function (f) { FC_BY_ID[f.id] = f; });
  var EVIDENCE = D.evidenceLevels || {};
  // v1.3
  var FORMULATIONS = D.formulations || [];
  var FORM_CATS = D.formulationCategories || [];
  var DEBATES = D.debates || [];
  var DEBATE_BY_ID = {};
  DEBATES.forEach(function (d) { DEBATE_BY_ID[d.id] = d; });
  var DEBATE_LEVELS = D.debateLevels || {};
  var DEBATE_FIELDS = D.debateFields || {};
  var DEBATE_STEPS = D.debateSteps || [];
  var JOURNAL = D.journal_articles || [];

  var SEV = {
    critical: { emoji: '🔴', label: '병용 금기 · 심각', order: 0 },
    spacing: { emoji: '🟠', label: '시간 간격 필수', order: 1 },
    consult: { emoji: '🟡', label: '의사·약사 상담', order: 2 },
    synergy: { emoji: '🟢', label: '좋은 시너지', order: 3 }
  };

  var SLOTS = [
    { id: 'empty_morning', minutes: 390, time: '06:30', icon: '🌅', title: '기상 직후 공복', sub: '맹물 한 컵 · 식전 30~60분' },
    { id: 'breakfast_fat', minutes: 480, time: '08:00', icon: '🍳', title: '아침 식후 (지방 식사)', sub: '지용성 영양소는 지방과 함께' },
    { id: 'morning_skin', minutes: 500, time: '08:20', icon: '☀️', title: '낮 스킨케어', sub: '자외선 차단제로 마무리' },
    { id: 'lunch', minutes: 750, time: '12:30', icon: '🕛', title: '점심 식후', sub: '미네랄 간격 배치' },
    { id: 'afternoon', minutes: 930, time: '15:30', icon: '🍵', title: '오후 (간격 확보)', sub: '점심 미네랄과 2시간 이상' },
    { id: 'dinner', minutes: 1140, time: '19:00', icon: '🍽️', title: '저녁 식후', sub: '칼슘 · 저녁 약 배치' },
    { id: 'bedtime', minutes: 1320, time: '22:00', icon: '🛏️', title: '취침 전 복용', sub: '물 또는 우유와 함께' },
    { id: 'night_skin', minutes: 1350, time: '22:30', icon: '🌙', title: '밤 스킨케어', sub: '레티노이드 ↔ 각질제거 요일 분리' }
  ];
  var SLOT_BY_ID = {};
  var SLOT_INDEX = {};
  SLOTS.forEach(function (s, i) { SLOT_BY_ID[s.id] = s; SLOT_INDEX[s.id] = i; });

  var STORE_KEY = 'label-lab-state-v1';
  var DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
  var SEARCH_QUICK_SCHED = ['alendronate', 'vit_d3', 'iron', 'calcium', 'retinol', 'glycolic_acid', 'atorvastatin', 'sunscreen', 'levothyroxine', 'doxycycline'];
  var SEARCH_QUICK_WISH = ['vit_a_supp', 'isotretinoin', 'vit_d3', 'omega3', 'niacinamide', 'retinol'];

  var state = {
    tab: 'schedule',
    routine: [],
    wishlist: [],
    ref: 'kr',
    sex: 'f',
    includeWishlist: true,
    wishlistSim: true,
    nutFilter: 'all',
    encQuery: '',
    encCat: 'all',
    encSub: null,
    encTag: null,
    fcFilter: 'all',
    fcQuery: '',
    productQuery: '',
    parsed: null,
    cyp: 'CYP3A4',
    // v1.3
    formQuery: '',
    formCat: 'all',
    debateQuery: '',
    debateField: 'all',
    debateLevel: 'all',
    debateOpen: {},
    journalTag: 'all'
  };

  // ───────────────────────── 유틸 ─────────────────────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid() { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) {
    var r = Math.round(v * 10) / 10;
    if (Math.abs(r - Math.round(r)) < 1e-9) return Math.round(r).toLocaleString('ko-KR');
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
  }
  function pctText(p) {
    if (p > 0 && p < 1) return '<1%';
    if (p >= 1000) return Math.round(p).toLocaleString('ko-KR') + '%';
    return Math.round(p) + '%';
  }
  function amountText(v, n) {
    if (n.iuFactor) return num(v) + ' ' + n.unit + ' (' + num(v * n.iuFactor) + ' IU)';
    return num(v) + ' ' + n.unit;
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }
  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        routine: state.routine, wishlist: state.wishlist, ref: state.ref, sex: state.sex,
        includeWishlist: state.includeWishlist, wishlistSim: state.wishlistSim
      }));
    } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  function cleanEntry(e) {
    if (!e) return null;
    if (e.custom) {
      if (typeof e.name !== 'string') return null;
      return { uid: e.uid || uid(), custom: true, name: e.name, slot: SLOT_BY_ID[e.slot] ? e.slot : 'breakfast_fat' };
    }
    if (!ING_BY_ID[e.id]) return null;
    var out = { uid: e.uid || uid(), id: e.id };
    if (e.value != null && e.value !== '') out.value = e.value;
    if (e.valueLabel) out.valueLabel = String(e.valueLabel).slice(0, 40);
    if (e.productId && PRODUCT_BY_ID[e.productId]) out.productId = e.productId;
    if (e.productName) out.productName = String(e.productName).slice(0, 80);
    if (e.source) out.source = String(e.source).slice(0, 20);
    return out;
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (Array.isArray(s.routine)) state.routine = s.routine.map(cleanEntry).filter(Boolean);
      if (Array.isArray(s.wishlist)) state.wishlist = s.wishlist.map(cleanEntry).filter(function (e) { return e && !e.custom; });
      if (s.ref === 'kr' || s.ref === 'us') state.ref = s.ref;
      if (s.sex === 'f' || s.sex === 'm') state.sex = s.sex;
      if (typeof s.includeWishlist === 'boolean') state.includeWishlist = s.includeWishlist;
      if (typeof s.wishlistSim === 'boolean') state.wishlistSim = s.wishlistSim;
    } catch (e) { /* 손상된 저장값 무시 */ }
  }

  // ───────────────────────── 검색 ─────────────────────────
  function searchIngredients(q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    var tokens = s.split(/\s+/).filter(Boolean);
    return ING.map(function (i) {
      var names = [i.name, i.nameEn].concat(i.aliases || []).map(function (x) { return String(x).toLowerCase(); });
      var score = 0;
      if (names.indexOf(s) >= 0) score = 100;
      else if (names.some(function (n) { return n.indexOf(s) === 0; })) score = 80;
      else if (names.some(function (n) { return n.indexOf(s) >= 0; })) score = 60;
      else {
        var hay = names.join(' ') + ' ' + i.categories.map(function (c) { return MAJOR_LABEL[c] || ''; }).join(' ') + ' ' + (i.subCategories || []).map(function (s) { return SUB_LABEL[s] || ''; }).join(' ') + ' ' + TYPE_LABEL[i.type] + ' ' + i.summary.toLowerCase();
        if (tokens.every(function (t) { return hay.indexOf(t) >= 0; })) score = 25;
      }
      return { i: i, score: score };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.i.name.localeCompare(b.i.name, 'ko'); })
      .slice(0, 8).map(function (x) { return x.i; });
  }

  function suggestHtml(list, addedSet, query, allowCustom) {
    var html = list.map(function (i) {
      var added = addedSet.has(i.id);
      return '<button type="button" class="suggest-item' + (added ? ' added' : '') + '" role="option" data-add-id="' + esc(i.id) + '">' +
        '<span class="r-dot ' + esc(i.type) + '"></span>' +
        '<span class="s-text"><span class="s-name">' + esc(i.name) + '</span>' +
        '<span class="s-en">' + esc(i.nameEn) + ' · ' + esc(TYPE_LABEL[i.type]) + (i.tags.length ? ' · ' + esc(i.tags.slice(0, 2).join(' / ')) : '') + '</span></span>' +
        '<span class="s-add">' + (added ? '담김' : '+ 추가') + '</span></button>';
    }).join('');
    if (allowCustom && query && query.trim().length >= 2) {
      html += '<button type="button" class="suggest-item" role="option" data-add-custom="' + esc(query.trim()) + '">' +
        '<span class="s-text"><span class="s-name">➕ “' + esc(query.trim()) + '” 직접 추가</span>' +
        '<span class="s-en">목록에 없는 제품·성분은 직접 이름을 붙여 담을 수 있어요</span></span></button>';
    }
    return html;
  }

  // ───────────────────────── 추가/삭제 ─────────────────────────
  function addRoutine(id, value, silent) {
    var ing = ING_BY_ID[id];
    if (!ing) return;
    if (state.routine.some(function (e) { return e.id === id; })) {
      if (!silent) toast('이미 내 루틴에 담겨 있어요');
      return;
    }
    var entry = { uid: uid(), id: id };
    if (ing.nutrients && ing.nutrients.length) entry.value = value != null ? value : ing.nutrients[0].default;
    state.routine.push(entry);
    persist(); renderAll();
    if (!silent) toast('‘' + ing.name + '’을(를) 내 루틴에 담았어요');
  }
  function addCustomRoutine(name, slotId) {
    state.routine.push({ uid: uid(), custom: true, name: name, slot: slotId && SLOT_BY_ID[slotId] ? slotId : 'breakfast_fat' });
    persist(); renderAll();
    toast('‘' + name + '’을(를) 직접 추가했어요. 시간대를 바꿀 수 있어요');
  }
  function addWish(id, value, silent) {
    var ing = ING_BY_ID[id];
    if (!ing) return;
    if (state.wishlist.some(function (e) { return e.id === id; })) {
      if (!silent) toast('이미 위시리스트에 있어요');
      return;
    }
    var entry = { uid: uid(), id: id };
    if (ing.nutrients && ing.nutrients.length) entry.value = value != null ? value : (ing.nutrients[0].options.length > 1 ? ing.nutrients[0].options[Math.min(1, ing.nutrients[0].options.length - 1)].value : ing.nutrients[0].default);
    state.wishlist.push(entry);
    persist(); renderAll();
    if (!silent) toast('‘' + ing.name + '’을(를) 위시리스트에 담았어요');
  }
  function removeRoutine(uidv) {
    state.routine = state.routine.filter(function (e) { return e.uid !== uidv; });
    persist(); renderAll();
  }
  function removeWish(uidv) {
    state.wishlist = state.wishlist.filter(function (e) { return e.uid !== uidv; });
    persist(); renderAll();
  }

  function doseLabel(entry) {
    if (entry.custom || !ING_BY_ID[entry.id]) return null;
    var ing = ING_BY_ID[entry.id];
    if (!ing.nutrients || !ing.nutrients.length) return entry.valueLabel || null;
    var spec = ing.nutrients[0];
    var v = entry.value != null ? Number(entry.value) : spec.default;
    for (var i = 0; i < spec.options.length; i++) if (Number(spec.options[i].value) === v) return spec.options[i].label;
    var nut = NUT_BY_ID[spec.nutrient];
    return nut ? amountText(v, nut) : (v + '');
  }
  function doseSelectHtml(entry, extraCls) {
    var ing = ING_BY_ID[entry.id];
    if (!ing || !ing.nutrients || !ing.nutrients.length) return '';
    var spec = ing.nutrients[0];
    var v = entry.value != null ? Number(entry.value) : spec.default;
    var matched = spec.options.some(function (o) { return Number(o.value) === v; });
    var customOpt = '';
    if (!matched) {
      var nut = NUT_BY_ID[spec.nutrient];
      var lab = nut ? amountText(v, nut) : (v + '');
      customOpt = '<option value="' + v + '" selected>' + esc(lab) + '</option>';
    }
    return '<select class="r-dose ' + (extraCls || '') + '" data-dose-uid="' + esc(entry.uid) + '" aria-label="' + esc(ing.name) + ' 함량 선택">' +
      customOpt + spec.options.map(function (o) {
        return '<option value="' + o.value + '"' + (Number(o.value) === v ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      }).join('') + '</select>';
  }

  // ───────────────────────── 스케줄러 엔진 ─────────────────────────
  function scheduleEntryInfo(e) {
    if (e.custom) {
      return {
        uid: e.uid, custom: true, name: e.name, type: 'food', slot: SLOT_BY_ID[e.slot] ? e.slot : 'breakfast_fat',
        pinned: false, tips: ['직접 추가한 항목이에요. 왼쪽 목록에서 시간대를 바꿀 수 있어요.'],
        tags: ['직접 추가'], moves: [], form: 'oral', dose: null
      };
    }
    var ing = ING_BY_ID[e.id];
    if (!ing) return null;
    var sc = ing.schedule || {};
    var defSlot = sc.defaultSlot;
    if (!SLOT_BY_ID[defSlot]) {
      defSlot = ing.type === 'cosmetic' ? 'morning_skin' : (ing.type === 'food' ? 'breakfast_fat' : 'breakfast_fat');
    }
    return {
      uid: e.uid, id: ing.id, ing: ing, name: ing.name, type: ing.type, slot: defSlot,
      pinned: !!sc.pinned, tips: sc.tip ? [sc.tip] : [], tags: ing.tags || [], moves: [],
      form: sc.form || 'oral', dose: doseLabel(e)
    };
  }

  function slotLabel(id) {
    var s = SLOT_BY_ID[id];
    return s ? s.title : id;
  }

  function buildSchedule(entries) {
    var items = entries.map(scheduleEntryInfo).filter(Boolean);
    function byIng(id) { return items.filter(function (it) { return it.id === id; }); }
    function slotMinutes(id) { return SLOT_BY_ID[id] ? SLOT_BY_ID[id].minutes : 480; }

    // 동적 배치 1: 철분 + 비타민 C(경구) → 비타민 C를 철분과 같은 시간(점심)으로
    if (byIng('iron').length && byIng('vit_c_supp').length) {
      byIng('vit_c_supp').forEach(function (it) {
        if (it.slot !== 'lunch') {
          it.moves.push('철분과 같은 시간(점심)으로 자동 배치 → 철분 흡수↑');
          it.slot = 'lunch';
        }
        it.tips.unshift('철분제와 함께 복용 → 비타민 C가 철분 흡수를 도와줘요.');
      });
    }

    // 동적 배치 2: 시간 간격 규칙 충돌 자동 해소
    var spacing = RULES.filter(function (r) { return r.severity === 'spacing' && r.gapMinutes; });
    var candidates = ['lunch', 'afternoon', 'dinner', 'bedtime', 'breakfast_fat', 'morning_skin', 'empty_morning', 'night_skin'];
    var unresolved = [];

    function worstConflict(it, targetSlot) {
      var worst = null;
      for (var k = 0; k < spacing.length; k++) {
        var r = spacing[k], otherId = null;
        if (r.a === it.id) otherId = r.b; else if (r.b === it.id) otherId = r.a; else continue;
        for (var j = 0; j < items.length; j++) {
          var o = items[j];
          if (o.uid === it.uid || o.id !== otherId) continue;
          var d = Math.abs(slotMinutes(targetSlot) - slotMinutes(o.slot));
          if (d < r.gapMinutes) worst = { rule: r, other: o, diff: d };
        }
      }
      return worst;
    }

    for (var pass = 0; pass < 5; pass++) {
      var movedAny = false;
      for (var ri = 0; ri < spacing.length; ri++) {
        var r = spacing[ri];
        var as = byIng(r.a), bs = byIng(r.b);
        if (!as.length || !bs.length) continue;
        for (var ai = 0; ai < as.length; ai++) {
          for (var bi = 0; bi < bs.length; bi++) {
            var a = as[ai], b = bs[bi];
            if (a.uid === b.uid) continue;
            var dist = Math.abs(slotMinutes(a.slot) - slotMinutes(b.slot));
            if (dist >= r.gapMinutes) continue;
            var mover = null, stayer = null;
            if (a.pinned && b.pinned) { unresolved.push({ rule: r, a: a, b: b }); continue; }
            if (a.pinned) { mover = b; stayer = a; }
            else if (b.pinned) { mover = a; stayer = b; }
            else if (slotMinutes(a.slot) > slotMinutes(b.slot)) { mover = a; stayer = b; }
            else { mover = b; stayer = a; }

            var placed = null;
            for (var ci = 0; ci < candidates.length; ci++) {
              var cand = candidates[ci];
              if (cand === mover.slot) continue;
              if (Math.abs(slotMinutes(cand) - slotMinutes(stayer.slot)) < r.gapMinutes) continue;
              if (worstConflict(mover, cand)) continue;
              placed = cand; break;
            }
            if (placed) {
              var gapLabel = r.gapMinutes >= 120 ? Math.round(r.gapMinutes / 60) + '시간' : r.gapMinutes + '분';
              mover.moves.push(stayer.name + '과(와) ' + gapLabel + ' 간격을 위해 ' + slotLabel(mover.slot) + ' → ' + slotLabel(placed) + '로 자동 이동');
              mover.slot = placed;
              movedAny = true;
            } else if (!unresolved.some(function (u) { return u.rule.id === r.id && ((u.a === a && u.b === b) || (u.a === b && u.b === a)); })) {
              unresolved.push({ rule: r, a: a, b: b });
            }
          }
        }
      }
      if (!movedAny) break;
    }

    // 동적 배치 3: 밤 스킨케어 레티노이드 ↔ 각질제거제 요일 분리
    var nightCrit = RULES.filter(function (r) {
      if (r.severity !== 'critical') return false;
      var a = items.some(function (it) { return it.id === r.a && it.slot === 'night_skin'; });
      var b = items.some(function (it) { return it.id === r.b && it.slot === 'night_skin'; });
      return a && b;
    });
    var retItems = [], exfItems = [];
    nightCrit.forEach(function (r) {
      [r.a, r.b].forEach(function (id) {
        var it = items.filter(function (x) { return x.id === id && x.slot === 'night_skin'; })[0];
        if (!it || !it.ing) return;
        var isRet = (it.ing.legacyCategories || []).indexOf('retinoid') >= 0;
        var isExf = (it.ing.legacyCategories || []).indexOf('exfoliant') >= 0;
        if (isRet && retItems.indexOf(it) < 0) retItems.push(it);
        if (isExf && exfItems.indexOf(it) < 0) exfItems.push(it);
      });
    });
    var alternation = null;
    if (retItems.length && exfItems.length) {
      alternation = {
        retinoidDays: [1, 3, 5],   // 월·수·금
        exfoliantDays: [2, 4, 6],  // 화·목·토
        restDays: [0],             // 일
        retinoidNames: retItems.map(function (x) { return x.name; }),
        exfoliantNames: exfItems.map(function (x) { return x.name; })
      };
      retItems.forEach(function (it) { it.days = '월·수·금'; it.dayClass = 'ret'; });
      exfItems.forEach(function (it) { it.days = '화·목·토'; it.dayClass = 'aha'; });
    }

    var slotsOut = SLOTS.map(function (s) {
      return { id: s.id, minutes: s.minutes, time: s.time, icon: s.icon, title: s.title, sub: s.sub,
        items: items.filter(function (it) { return it.slot === s.id; }) };
    });
    return { slots: slotsOut, items: items, alternation: alternation, unresolved: unresolved };
  }

  // ───────────────────────── 상호작용 계산 ─────────────────────────
  function activeList(includeWish) {
    var list = [], seen = {};
    state.routine.forEach(function (e) {
      if (e.custom) return;
      var ing = ING_BY_ID[e.id]; if (!ing || seen[e.id]) return;
      seen[e.id] = true;
      list.push({ uid: e.uid, id: e.id, value: e.value, ing: ing, source: 'routine' });
    });
    if (includeWish) {
      state.wishlist.forEach(function (e) {
        var ing = ING_BY_ID[e.id]; if (!ing || seen[e.id]) return;
        seen[e.id] = true;
        list.push({ uid: e.uid, id: e.id, value: e.value, ing: ing, source: 'wishlist' });
      });
    }
    return list;
  }

  function computeInteractions(list) {
    var map = {};
    list.forEach(function (e) { if (!map[e.id]) map[e.id] = e; });
    var hits = [];
    RULES.forEach(function (r) {
      var A = map[r.a], B = map[r.b];
      if (!A || !B || r.a === r.b) return;
      hits.push({ rule: r, A: A, B: B, fromWishlist: A.source === 'wishlist' || B.source === 'wishlist' });
    });
    hits.sort(function (x, y) { return SEV[x.rule.severity].order - SEV[y.rule.severity].order || x.rule.id.localeCompare(y.rule.id); });
    return hits;
  }

  // ───────────────────────── 렌더: 스케줄 ─────────────────────────
  function renderQuick() {
    $('#sched-quick').innerHTML = SEARCH_QUICK_SCHED.map(function (id) {
      var i = ING_BY_ID[id]; if (!i) return '';
      var added = state.routine.some(function (e) { return e.id === id; });
      return '<button type="button" class="quick-chip" data-quick-routine="' + esc(id) + '">' + (added ? '✓ ' : '+ ') + esc(i.name.split(' (')[0]) + '</button>';
    }).join('');
    $('#wish-quick').innerHTML = SEARCH_QUICK_WISH.map(function (id) {
      var i = ING_BY_ID[id]; if (!i) return '';
      var added = state.wishlist.some(function (e) { return e.id === id; });
      return '<button type="button" class="quick-chip" data-quick-wish="' + esc(id) + '">' + (added ? '✓ ' : '+ ') + esc(i.name.split(' (')[0]) + '</button>';
    }).join('');
  }

  function renderRoutineList() {
    $('#routine-count').textContent = state.routine.length;
    var box = $('#routine-list');
    if (!state.routine.length) {
      box.innerHTML = '<div class="routine-empty">아직 담은 항목이 없어요.<br>위에서 검색하거나 <b>✨ 예시 루틴 불러오기</b>를 눌러 보세요.</div>';
      return;
    }
    box.innerHTML = state.routine.map(function (e) {
      if (e.custom) {
        return '<div class="r-item">' +
          '<span class="r-dot food"></span>' +
          '<div class="r-main"><div class="r-name">' + esc(e.name) + '</div><div class="r-meta">직접 추가한 항목</div></div>' +
          '<select class="r-dose" data-custom-slot-uid="' + esc(e.uid) + '" aria-label="' + esc(e.name) + ' 시간대 선택">' +
          SLOTS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === (e.slot || 'breakfast_fat') ? ' selected' : '') + '>' + s.icon + ' ' + esc(s.title) + '</option>'; }).join('') +
          '</select>' +
          '<button type="button" class="r-remove" data-remove-routine="' + esc(e.uid) + '" aria-label="' + esc(e.name) + ' 삭제">✕</button>' +
          '</div>';
      }
      var ing = ING_BY_ID[e.id]; if (!ing) return '';
      var doseSel = doseSelectHtml(e);
      var subLab = SUB_LABEL[(ing.subCategories || [])[0]] || MAJOR_SHORT[ing.mainCategory] || '';
      var meta = TYPE_LABEL[ing.type] + (subLab ? ' · ' + subLab : '') + (e.productName ? ' · ' + e.productName + ' 프리셋' : '') + (!doseSel && e.valueLabel ? ' · ' + e.valueLabel : '');
      var slotTag = ing.schedule && SLOT_BY_ID[ing.schedule.defaultSlot] ? (SLOT_BY_ID[ing.schedule.defaultSlot].icon + ' ' + SLOT_BY_ID[ing.schedule.defaultSlot].title) : '';
      return '<div class="r-item">' +
        '<span class="r-dot ' + esc(ing.type) + '"></span>' +
        '<div class="r-main"><div class="r-name">' + esc(ing.name) + '</div><div class="r-meta">' + esc(meta) + (doseSel ? '' : (slotTag ? ' · ' + esc(slotTag) : '')) + '</div></div>' +
        doseSel +
        '<button type="button" class="r-remove" data-remove-routine="' + esc(e.uid) + '" aria-label="' + esc(ing.name) + ' 삭제">✕</button>' +
        '</div>';
    }).join('');
  }

  function relTagsFor(itemId, hits) {
    var out = [];
    hits.forEach(function (h) {
      var r = h.rule;
      if (r.a !== itemId && r.b !== itemId) return;
      var other = r.a === itemId ? h.B.ing : h.A.ing;
      var cls = r.severity === 'critical' ? 'crit' : r.severity === 'spacing' ? 'warn' : r.severity === 'consult' ? 'caution' : 'good';
      var word = r.severity === 'critical' ? '동시 사용 금지' : r.severity === 'spacing' ? '간격 필요' : r.severity === 'consult' ? '상담 필요' : '시너지';
      out.push('<span class="t-tag ' + cls + '">' + SEV[r.severity].emoji + ' ' + esc(other.name.split(' (')[0]) + ' · ' + word + '</span>');
    });
    return out;
  }

  function tagClass(t) {
    if (t === '임신 금기') return 'crit';
    if (t === '처방 필요' || t === '광민감' || t === '밤 전용' || t === '임신 주의') return 'warn';
    if (t === '낮 사용 가능') return 'good';
    return '';
  }

  function timelineItemHtml(it, hits) {
    var rel = relTagsFor(it.id, hits);
    var hasCrit = hits.some(function (h) { return h.rule.severity === 'critical' && (h.rule.a === it.id || h.rule.b === it.id); });
    var tags = [];
    if (it.dose) tags.push('<span class="t-tag">' + esc(it.dose) + '</span>');
    if (it.days) tags.push('<span class="t-tag day">' + esc(it.days) + ' 사용</span>');
    (it.tags || []).slice(0, 3).forEach(function (t) { tags.push('<span class="t-tag ' + tagClass(t) + '">' + esc(t) + '</span>'); });
    var tips = it.tips.map(function (t) { return '<p class="t-tip">' + esc(t) + '</p>'; }).join('');
    var moves = it.moves.map(function (m) { return '<div class="t-move">↪ ' + esc(m) + '</div>'; }).join('');
    return '<div class="t-item type-' + esc(it.type) + (hasCrit ? ' has-crit' : '') + '">' +
      '<div class="t-head"><span class="t-name">' + esc(it.name) + '</span></div>' +
      tips +
      '<div class="t-tags">' + tags.join('') + '</div>' +
      (rel.length ? '<div class="t-tags">' + rel.join('') + '</div>' : '') +
      moves +
      '</div>';
  }

  function altCardHtml(alt) {
    var cells = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var kind = alt.retinoidDays.indexOf(d) >= 0 ? 'ret' : alt.exfoliantDays.indexOf(d) >= 0 ? 'aha' : 'rest';
      var label = kind === 'ret' ? '레티노이드' : kind === 'aha' ? '각질제거' : '휴식';
      return '<div class="alt-day ' + kind + '"><b>' + DAY_NAMES[d] + '</b>' + label + '</div>';
    }).join('');
    return '<div class="alt-card">' +
      '<div class="alt-title">🌙 레티노이드 ↔ 각질제거제 요일 분리</div>' +
      '<p class="alt-sub">' + esc(alt.retinoidNames.join(', ')) + ' 과(와) ' + esc(alt.exfoliantNames.join(', ')) + ' 을(를) 같은 날 겹쳐 바르면 자극·장벽 손상 위험이 커요. 아래 요일대로 번갈아 사용하세요.</p>' +
      '<div class="alt-days">' + cells + '</div>' +
      '</div>';
  }

  function renderTimeline() {
    var sched = buildSchedule(state.routine);
    var hits = computeInteractions(activeList(false));
    var box = $('#timeline');
    var sub = $('#timeline-sub');
    var badges = $('#timeline-badges');

    if (!state.routine.length) {
      sub.textContent = '루틴을 담으면 시간대별로 자동 배치됩니다.';
      badges.innerHTML = '';
      box.innerHTML = '<div class="empty-state">✨ <b>예시 루틴 불러오기</b>를 누르면 비스포스포네이트·비타민 D·철분·칼슘·자몽·레티놀·AHA가 어떻게 배치되는지 바로 볼 수 있어요.</div>';
      return;
    }

    var crit = hits.filter(function (h) { return h.rule.severity === 'critical'; }).length;
    var spac = hits.filter(function (h) { return h.rule.severity === 'spacing'; }).length;
    var cons = hits.filter(function (h) { return h.rule.severity === 'consult'; }).length;
    var syn = hits.filter(function (h) { return h.rule.severity === 'synergy'; }).length;
    sub.textContent = '담은 항목 ' + sched.items.length + '개 · 8개 시간대 자동 배치' + (sched.items.some(function (i) { return i.moves.length; }) ? ' · 일부 항목은 간격을 위해 자동 이동됐어요' : '');
    badges.innerHTML =
      (crit ? '<span class="mini-badge crit">🔴 금기·심각 ' + crit + '</span>' : '') +
      (spac ? '<span class="mini-badge warn">🟠 간격 필요 ' + spac + '</span>' : '') +
      (cons ? '<span class="mini-badge warn">🟡 상담 ' + cons + '</span>' : '') +
      (syn ? '<span class="mini-badge ok">🟢 시너지 ' + syn + '</span>' : '');

    var html = sched.slots.map(function (s) {
      var inner = '';
      if (s.id === 'night_skin' && sched.alternation) inner += altCardHtml(sched.alternation);
      if (s.items.length) {
        inner += s.items.map(function (it) { return timelineItemHtml(it, hits); }).join('');
      } else {
        inner += '<div class="slot-empty-text">이 시간대에 배치된 항목이 없어요</div>';
      }
      if (s.id === 'night_skin' && s.items.length) {
        var nightNote = [];
        s.items.forEach(function (it) { if (it.ing && it.ing.schedule && (it.ing.schedule.extraSlots || []).indexOf('night_skin') >= 0) nightNote.push(it.name); });
      }
      return '<div class="slot' + (s.items.length ? '' : ' empty') + '">' +
        '<div class="slot-rail"><div class="slot-icon" aria-hidden="true">' + s.icon + '</div><div class="slot-line"></div></div>' +
        '<div class="slot-body">' +
        '<div class="slot-head"><span class="slot-time">' + s.time + '</span><span class="slot-title">' + esc(s.title) + '</span><span class="slot-sub">' + esc(s.sub) + '</span></div>' +
        (s.items.length ? '<div class="slot-items">' + inner + '</div>' : inner) +
        '</div></div>';
    }).join('');
    box.innerHTML = html;
  }

  // ───────────────────────── 렌더: 상호작용 · CYP ─────────────────────────
  function interactionCardHtml(h) {
    var r = h.rule;
    var src = (r.sources || []).map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>';
    }).join('');
    return '<article class="inter-card ' + r.severity + '" data-rule="' + esc(r.id) + '">' +
      '<div class="inter-top">' +
      '<span class="sev-badge ' + r.severity + '">' + SEV[r.severity].emoji + ' ' + SEV[r.severity].label + '</span>' +
      '<span class="inter-title">' + esc(r.title) + '</span>' +
      (h.fromWishlist ? '<span class="pair-chip wish">위시리스트 포함</span>' : '') +
      (r.gapMinutes ? '<span class="pair-chip">' + (r.gapMinutes >= 120 ? Math.round(r.gapMinutes / 60) + '시간 이상 간격' : r.gapMinutes + '분 이상 간격') + '</span>' : '') +
      '</div>' +
      '<p class="inter-mech">' + esc(r.mechanism) + '</p>' +
      '<div class="inter-advice"><b>→ 이렇게 하세요</b> ' + esc(r.advice) + '</div>' +
      (src ? '<div class="inter-src">' + src + '</div>' : '') +
      '</article>';
  }

  function renderInteractions() {
    var list = activeList(state.includeWishlist);
    var hits = computeInteractions(list);
    var counts = { critical: 0, spacing: 0, consult: 0, synergy: 0 };
    hits.forEach(function (h) { counts[h.rule.severity]++; });

    var stats = ['critical', 'spacing', 'consult', 'synergy'].map(function (k) {
      return '<div class="stat ' + k + '"><div class="stat-num">' + counts[k] + '</div><div class="stat-label">' + SEV[k].emoji + ' ' + SEV[k].label + '</div></div>';
    }).join('');
    $('#inter-stats').innerHTML = stats;

    var wishCount = state.wishlist.length;
    $('#inter-sub').textContent = state.routine.length
      ? ('내 루틴 ' + state.routine.length + '개' + (state.includeWishlist && wishCount ? ' + 위시리스트 ' + wishCount + '개' : '') + '에서 감지된 조합 ' + hits.length + '건')
      : '루틴이 비어 있어요. 내 스케줄 탭에서 항목을 담아 주세요.';

    var box = $('#interaction-list');
    if (!state.routine.length && !(state.includeWishlist && wishCount)) {
      box.innerHTML = '<div class="empty-state">아직 검사할 항목이 없어요.<br><button type="button" class="btn primary" data-goto-tab="schedule">🗓️ 내 스케줄에서 담기</button> <button type="button" class="btn ghost" data-goto-example="1">✨ 예시 루틴 불러오기</button></div>';
    } else if (!hits.length) {
      box.innerHTML = '<div class="empty-state">현재 담긴 항목에서는 감지된 상호작용이 없어요. 👍<br><span style="font-size:11.5px">제품·용량·복용 시간이 바뀌면 달라질 수 있으니 의사·약사와 확인하세요.</span></div>';
    } else {
      box.innerHTML = hits.map(interactionCardHtml).join('');
    }

    var dot = $('#tab-dot-interactions');
    if (counts.critical > 0) { dot.hidden = false; dot.textContent = counts.critical; } else { dot.hidden = true; }
  }

  function renderCYP() {
    var tabs = $('#cyp-tabs');
    tabs.innerHTML = CYP.map(function (c) {
      var n = c.inhibitors.length + c.inducers.length + c.substrates.length;
      return '<button type="button" class="pill-tab' + (c.id === state.cyp ? ' active' : '') + '" role="tab" aria-selected="' + (c.id === state.cyp) + '" data-cyp="' + esc(c.id) + '">' + esc(c.name) + '<span class="n">' + n + '</span></button>';
    }).join('');

    // 내 루틴 CYP 경고
    var list = activeList(state.includeWishlist);
    var present = {};
    list.forEach(function (e) { present[e.id] = e.source; });
    var hitsHtml = [];
    CYP.forEach(function (c) {
      var inh = c.inhibitors.filter(function (x) { return x.ingredientId && present[x.ingredientId]; });
      var ind = c.inducers.filter(function (x) { return x.ingredientId && present[x.ingredientId]; });
      var sub = c.substrates.filter(function (x) { return x.ingredientId && present[x.ingredientId]; });
      inh.forEach(function (x) {
        sub.forEach(function (s) {
          if (x.ingredientId === s.ingredientId) return;
          hitsHtml.push('<div class="cyp-hit"><b>' + esc(c.name) + ' 억제 주의</b> · ' + esc(x.name) + ' → ' + esc(s.name) +
            ' <br><span style="font-size:11.8px">억제제가 ' + esc(c.name) + '을(를) 막아 기질(' + esc(s.name) + ')의 혈중농도가 올라가 부작용 위험이 커질 수 있어요.</span></div>');
        });
      });
      ind.forEach(function (x) {
        sub.forEach(function (s) {
          if (x.ingredientId === s.ingredientId) return;
          hitsHtml.push('<div class="cyp-hit ind"><b>' + esc(c.name) + ' 유도 주의</b> · ' + esc(x.name) + ' → ' + esc(s.name) +
            ' <br><span style="font-size:11.8px">유도제가 ' + esc(c.name) + '을(를) 늘려 기질(' + esc(s.name) + ')의 혈중농도·약효가 떨어질 수 있어요.</span></div>');
        });
      });
    });
    var personal = $('#cyp-personal');
    if (hitsHtml.length) {
      personal.innerHTML = hitsHtml.join('');
    } else if (state.routine.length) {
      personal.innerHTML = '<div class="cyp-hit ok">내 루틴' + (state.includeWishlist && state.wishlist.length ? ' + 위시리스트' : '') + '에서 감지된 CYP·P-gp 억제/유도 조합이 없어요.</div>';
    } else {
      personal.innerHTML = '';
    }

    var c = CYP_BY_ID[state.cyp] || CYP[0];
    function colHtml(cls, title, arr, icon) {
      var items = arr.map(function (e) {
        var id = e.ingredientId;
        var link = id && ING_BY_ID[id];
        var inR = id && present[id] === 'routine';
        var inW = id && present[id] === 'wishlist';
        var cls2 = 'cyp-item' + (link ? ' linkable' : '') + (inR || inW ? ' in-routine' : '');
        var flags = (inR ? '<span class="ci-flag">내 루틴</span>' : '') + (inW ? '<span class="ci-flag">위시</span>' : '');
        var tag = link ? 'button' : 'div';
        return '<' + tag + ' type="button" class="' + cls2 + '"' + (link ? ' data-open-ing="' + esc(id) + '" aria-label="' + esc(e.name) + ' 상세 보기"' : '') + '>' +
          '<div class="ci-name">' + esc(e.name) + flags + '</div>' +
          (e.note ? '<div class="ci-note">' + esc(e.note) + '</div>' : '') +
          '</' + tag + '>';
      }).join('');
      return '<div class="cyp-col ' + cls + '"><h4>' + icon + ' ' + title + ' <span style="font-weight:600;color:var(--muted);font-size:11px">(' + arr.length + ')</span></h4><ul>' + items + '</ul></div>';
    }

    $('#cyp-panel').innerHTML =
      '<div class="cyp-share"><b>' + esc(c.name) + '</b> — ' + esc(c.share) + '</div>' +
      '<div class="cyp-flow">' +
      '<div class="cyp-effect up"><b>억제되면 (Inhibition)</b>' + esc(c.inhibitEffect) + '</div>' +
      '<div class="cyp-effect down"><b>유도되면 (Induction)</b>' + esc(c.induceEffect) + '</div>' +
      '</div>' +
      '<div class="cyp-cols">' +
      colHtml('inhibitors', '억제제 Inhibitor', c.inhibitors, '🚫') +
      colHtml('inducers', '유도제 Inducer', c.inducers, '⏫') +
      colHtml('substrates', '주요 기질 Substrate', c.substrates, '🎯') +
      '</div>';
  }

  // ───────────────────────── 렌더: 영양소 ─────────────────────────
  var STATUS_LABEL = { under: '부족', ok: '적정 충족', sufficient: '충분', over: '⚠️ 상한섭취량 초과!', none: '부족 · 미기록', guide: '📏 가이드 전용' };

  function computeNutrients(entries) {
    var totals = {};
    NUT.forEach(function (n) { totals[n.id] = 0; });
    entries.forEach(function (e) {
      if (!e.ing || !e.ing.nutrients) return;
      e.ing.nutrients.forEach(function (spec) {
        var v = (e.value != null && e.value !== '') ? Number(e.value) : Number(spec.default);
        if (isNaN(v)) v = Number(spec.default);
        if (totals[spec.nutrient] !== undefined) totals[spec.nutrient] += v;
      });
    });
    return totals;
  }

  // v1.4: 기준(KR/US)에 따라 UL 전환 + 성별 UL(콜린 등) 지원
  function ulFor(n) {
    if (state.ref === 'us' && n.ulUs != null) return n.ulUs;
    if (n.ulSex) return n.ulSex[state.sex];
    return n.ul;
  }

  function statusFor(n, amount) {
    var ul = ulFor(n);
    if (n.guideOnly) return { pct: null, status: 'guide', target: null, ul: ul };
    var target = n[state.ref][state.sex];
    var pct = target > 0 ? (amount / target) * 100 : 0;
    if (amount <= 0) return { pct: 0, status: 'none', target: target, ul: ul };
    if (pct < 70) return { pct: pct, status: 'under', target: target, ul: ul };
    if (ul && amount > ul) return { pct: pct, status: 'over', target: target, ul: ul };
    if (pct <= 100) return { pct: pct, status: 'ok', target: target, ul: ul };
    return { pct: pct, status: 'sufficient', target: target, ul: ul };
  }

  function ulBadgeHtml(n, ul) {
    if (ul == null) return '<span class="ul-badge none">UL 미설정</span>';
    if (n.ulIsReference) return '<span class="ul-badge ref">참고 경고선 ' + amountText(ul, n) + '</span>';
    return '<span class="ul-badge set">🛑 UL ' + amountText(ul, n) + '</span>';
  }

  function nutGuideDetailsHtml(n) {
    return '<details class="nut-guide" data-nut-guide="' + esc(n.id) + '">' +
      '<summary>📏 부족·과다·형태별 가이드</summary>' +
      '<div class="ng-list">' +
      '<div class="ng-row def"><b>부족 시</b><span>' + esc(n.deficiencyShort) + '</span></div>' +
      '<div class="ng-row exc"><b>초과 시</b><span>' + esc(n.excessShort) + '</span></div>' +
      '<div class="ng-row frm"><b>형태별</b><span>' + esc(n.formSummary) + '</span></div>' +
      '</div>' +
      '<button type="button" class="btn tiny ghost ng-more" data-open-nut="' + esc(n.id) + '">📏 전체 가이드 보기 →</button>' +
      '</details>';
  }

  function nutCardHtml(n, amount) {
    var st = statusFor(n, amount);
    var ul = st.ul, target = st.target;
    var ulBadge = ulBadgeHtml(n, ul);
    if (n.guideOnly) {
      var gAmt = (n.kr && n.kr.f > 0)
        ? ('KR ' + n.rda_ai.kr + ' · US ' + n.rda_ai.us)
        : n.rda_ai.kr;
      return '<div class="nut-card guide" data-nut="' + esc(n.id) + '">' +
        '<div class="nut-top"><span class="nut-name">' + esc(n.name) + '</span><span class="nut-pct guide">가이드</span></div>' +
        '<div class="nut-amt">' + esc(gAmt) + '</div>' +
        '<div class="nut-status-row"><span class="status-chip guide">📏 가이드 전용</span>' + ulBadge + '<span class="nut-extra">' + esc(n.guideNote || '') + '</span></div>' +
        nutGuideDetailsHtml(n) +
        '</div>';
    }
    var scaleMax = ul ? ul : Math.max(target * 2, amount * 1.05);
    var fillPct = Math.max(0, Math.min(100, (amount / scaleMax) * 100));
    var tickPct = Math.max(0, Math.min(100, (target / scaleMax) * 100));
    var ulPct = ul && amount > 0 ? Math.round((amount / ul) * 100) : null;
    var ulWord = (ul && n.ulIsReference) ? '참고선' : 'UL';
    var extra = '';
    if (ul) extra = ulWord + '의 ' + (ulPct != null ? ulPct + '%' : '0%');
    else extra = 'UL 미설정';

    var html = '<div class="nut-card ' + st.status + '" data-nut="' + esc(n.id) + '">' +
      '<div class="nut-top"><span class="nut-name">' + esc(n.name) + '</span><span class="nut-pct">' + pctText(st.pct) + '</span></div>' +
      '<div class="nut-amt">' + amountText(amount, n) + ' / 권장 ' + amountText(target, n) + (ul ? ' · ' + ulWord + ' ' + amountText(ul, n) : '') + '</div>' +
      '<div class="bar-wrap" role="img" aria-label="' + esc(n.name) + ' 권장량 대비 ' + Math.round(st.pct) + '%">' +
      '<div class="bar-fill" style="width:' + fillPct.toFixed(2) + '%"></div>' +
      '<div class="bar-tick" style="left:' + tickPct.toFixed(2) + '%" title="권장량 100%"></div>' +
      (ul ? '<div class="bar-ul" title="상한섭취량(UL)"></div>' : '') +
      '</div>' +
      '<div class="nut-status-row"><span class="status-chip ' + st.status + '">' + STATUS_LABEL[st.status] + '</span><span class="nut-extra">' + (st.status === 'over' ? '목표 대비 ' + pctText(st.pct) + ' · ' + extra : extra) + '</span>' + ulBadge + '</div>';

    if (n.cardWarning) {
      html += '<div class="nut-warn">⚠️ ' + esc(n.cardWarning) + '</div>';
    }
    if (st.status === 'over') {
      html += '<div class="nut-note" style="color:var(--crit)">⚠️ ' + (n.ulIsReference ? '참고 경고선' : '상한섭취량(UL)') + '을 ' + num(amount - ul) + ' ' + esc(n.unit) + ' 초과했어요. ' + esc(n.note) + '</div>';
    } else if (st.status === 'under' || st.status === 'none') {
      html += '<div class="nut-note">' + esc(n.note) + '</div>';
      html += '<div class="nut-suggest"><span class="lbl">보충 후보</span>';
      (n.foods || []).slice(0, 4).forEach(function (f) { html += '<span class="food-chip">' + esc(f) + '</span>'; });
      (n.supplementIds || []).forEach(function (sid) {
        var si = ING_BY_ID[sid]; if (!si) return;
        html += '<button type="button" class="supp-link" data-open-ing="' + esc(sid) + '">💊 ' + esc(si.name.split(' (')[0]) + '</button>';
      });
      html += '</div>';
    }
    html += nutGuideDetailsHtml(n);
    html += '</div>';
    return html;
  }

  function renderNutrition() {
    $$('#ref-toggle button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-ref') === state.ref); });
    $$('#sex-toggle button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-sex') === state.sex); });
    $$('#nut-filters button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-filter') === state.nutFilter); });

    var list = activeList(false);
    var totals = computeNutrients(list);
    var rows = NUT.map(function (n, idx) {
      var amount = totals[n.id] || 0;
      var st = statusFor(n, amount);
      return { n: n, amount: amount, st: st, idx: idx };
    });
    var taken = rows.filter(function (r) { return r.amount > 0; });
    var met = rows.filter(function (r) { return r.st.status === 'ok' || r.st.status === 'sufficient'; });
    var lacking = rows.filter(function (r) { return r.st.status === 'under' || r.st.status === 'none'; });
    var over = rows.filter(function (r) { return r.st.status === 'over'; });
    var calcCount = rows.filter(function (r) { return r.st.status !== 'guide'; }).length;
    var guideCount = rows.filter(function (r) { return r.st.status === 'guide'; }).length;

    $('#nut-stats').innerHTML =
      '<div class="stat tone-teal"><div class="stat-num">' + taken.length + '<span style="font-size:13px;font-weight:700;color:var(--muted)"> / ' + calcCount + '</span></div><div class="stat-label">📦 섭취 중인 영양소' + (guideCount ? ' <small>(가이드 ' + guideCount + '종 별도)</small>' : '') + '</div></div>' +
      '<div class="stat ok" style="--x:1"><div class="stat-num" style="color:var(--good)">' + met.length + '</div><div class="stat-label">✅ 충족 (권장량 70% 이상)</div></div>' +
      '<div class="stat"><div class="stat-num" style="color:var(--info)">' + lacking.length + '</div><div class="stat-label">📉 부족 · 미기록 (&lt;70%)</div></div>' +
      '<div class="stat critical"><div class="stat-num">' + over.length + '</div><div class="stat-label">⚠️ 상한섭취량(UL) 초과</div></div>';

    $('#nut-basis').textContent = '기준: ' + (state.ref === 'kr' ? '보건복지부 「2025 한국인 영양소 섭취기준」' : 'NIH ODS Fact Sheets') + ' · 성인 19~49세 ' + (state.sex === 'f' ? '여성' : '남성') + ' 일반 기준 · 막대 눈금은 권장량 100%, 오른쪽 끝선은 UL · 카드마다 📏 부족·과다·형태별 가이드 포함';

    // 약물·영양소 간섭
    var interf = D.nutrientInterferences.filter(function (ni) {
      return state.routine.some(function (e) { return e.id === ni.ingredientId; });
    });
    $('#nut-interference').innerHTML = interf.map(function (ni) {
      var ing = ING_BY_ID[ni.ingredientId];
      return '<div class="interf-card ' + (ni.severity === 'critical' ? 'critical' : '') + '"><span>⚠️</span><div><b>' + esc(ing ? ing.name : ni.ingredientId) + '</b> · ' + esc(ni.text) + '</div></div>';
    }).join('');

    // 필터 적용 & 정렬
    var sorted = rows.slice().sort(function (a, b) {
      var pri = { over: 0, under: 1, none: 2, ok: 3, sufficient: 4, guide: 5 };
      return pri[a.st.status] - pri[b.st.status] || a.idx - b.idx;
    });
    var show = sorted.filter(function (r) {
      if (state.nutFilter === 'under') return r.st.status === 'under' || r.st.status === 'none';
      if (state.nutFilter === 'over') return r.st.status === 'over';
      if (state.nutFilter === 'taken') return r.amount > 0;
      return true;
    });
    var bars = $('#nutrient-bars');
    if (!state.routine.length) {
      bars.innerHTML = '<div class="empty-state" style="grid-column:1/-1">아직 루틴이 비어 있어요. <b>내 스케줄</b> 탭에서 영양제를 담으면(또는 ✨ 예시 루틴) 영양소 %가 자동 계산돼요.</div>';
    } else if (!show.length) {
      bars.innerHTML = '<div class="empty-state" style="grid-column:1/-1">이 조건에 해당하는 영양소가 없어요.</div>';
    } else {
      bars.innerHTML = show.map(function (r) { return nutCardHtml(r.n, r.amount); }).join('');
    }
  }

  // ───────────────────────── 렌더: 위시리스트 & 시뮬레이션 ─────────────────────────
  function renderWishlist() {
    $('#wishlist-sim').checked = !!state.wishlistSim;
    var box = $('#wishlist-list');
    if (!state.wishlist.length) {
      box.innerHTML = '<div class="routine-empty">위시리스트가 비어 있어요. 사기 전에 궁금한 제품을 검색해 담아 보세요.</div>';
    } else {
      box.innerHTML = state.wishlist.map(function (e) {
        var ing = ING_BY_ID[e.id]; if (!ing) return '';
        var inRoutine = state.routine.some(function (r) { return r.id === e.id; });
        var doseSel = doseSelectHtml(e, 'wish-dose');
        return '<div class="wish-item' + (state.wishlistSim && !inRoutine ? ' virtual' : '') + '">' +
          '<span class="r-dot ' + esc(ing.type) + '"></span>' +
          '<div class="r-main"><div class="r-name">' + esc(ing.name) + '</div><div class="r-meta">' + esc(TYPE_LABEL[ing.type] + ' · ' + (SUB_LABEL[(ing.subCategories || [])[0]] || MAJOR_SHORT[ing.mainCategory] || '') + (e.productName ? ' · ' + e.productName + ' 프리셋' : '') + (!doseSel && e.valueLabel ? ' · ' + e.valueLabel : '')) + '</div></div>' +
          (state.wishlistSim && !inRoutine ? '<span class="wish-state">가상 추가 중</span>' : (inRoutine ? '<span class="wish-state" style="background:var(--sage-soft);color:var(--teal)">이미 루틴에 있음</span>' : '')) +
          doseSel +
          '<button type="button" class="r-remove" data-remove-wish="' + esc(e.uid) + '" aria-label="' + esc(ing.name) + ' 위시리스트에서 삭제">✕</button>' +
          '</div>';
      }).join('');
    }
    renderSimulation();
  }

  function renderSimulation() {
    var box = $('#sim-result');
    if (!state.wishlistSim) { box.innerHTML = ''; return; }
    if (!state.wishlist.length) { box.innerHTML = ''; return; }

    var baseList = activeList(false);
    var wishEntries = state.wishlist.filter(function (w) { return !state.routine.some(function (r) { return r.id === w.id; }); })
      .map(function (w) { return { uid: w.uid, id: w.id, value: w.value, ing: ING_BY_ID[w.id], source: 'wishlist' }; });
    if (!wishEntries.length) {
      box.innerHTML = '<div class="sim-box"><h4>🔮 가상 추가 시뮬레이션</h4><div class="sim-alert good">위시리스트의 모든 항목이 이미 루틴에 담겨 있어요.</div></div>';
      return;
    }
    var comboList = baseList.concat(wishEntries);
    var baseNut = computeNutrients(baseList), comboNut = computeNutrients(comboList);
    var baseHits = computeInteractions(baseList), comboHits = computeInteractions(comboList);
    var baseIds = {};
    baseHits.forEach(function (h) { baseIds[h.rule.id] = true; });
    var newHits = comboHits.filter(function (h) { return !baseIds[h.rule.id]; });

    // 영양소 변화
    var changes = [];
    NUT.forEach(function (n) {
      var b = baseNut[n.id] || 0, cVal = comboNut[n.id] || 0;
      if (Math.abs(cVal - b) < 1e-9) return;
      var sb = statusFor(n, b), sc = statusFor(n, cVal);
      changes.push({ n: n, before: b, after: cVal, sb: sb, sc: sc, newlyOver: sc.status === 'over' && sb.status !== 'over' });
    });
    changes.sort(function (a, b) { return (b.newlyOver ? 1 : 0) - (a.newlyOver ? 1 : 0) || (b.after - b.before) - (a.after - a.before); });

    var nutRows = changes.map(function (ch) {
      var n = ch.n;
      var overCls = ch.sc.status === 'over' ? ' over' : '';
      var deltaNote = ch.sc.status === 'over'
        ? (ch.newlyOver ? '⚠️ UL 초과 새로 발생! (UL ' + num(ch.sc.ul) + ' ' + esc(n.unit) + ')' : '⚠️ UL 초과 유지')
        : (ch.sc.status === 'sufficient' || ch.sc.status === 'ok' ? '권장 충족' : ch.sc.status === 'under' ? '아직 부족' : '');
      return '<div class="sim-row' + overCls + '" data-sim-nut="' + esc(n.id) + '">' +
        '<span><b>' + esc(n.name) + '</b> ' + amountText(ch.before, n) + ' → ' + amountText(ch.after, n) + '</span>' +
        '<span class="sim-delta ' + (ch.sc.status === 'over' ? 'up' : 'ok') + '">' + pctText(ch.sb.pct) + ' → ' + pctText(ch.sc.pct) + ' <small style="font-weight:600;color:var(--muted)">' + deltaNote + '</small></span>' +
        '</div>';
    }).join('');

    var overChanges = changes.filter(function (c) { return c.newlyOver; });
    var alerts = overChanges.map(function (c) {
      return '<div class="sim-alert">⚠️ <b>' + esc(c.n.name) + '</b>: 가상 추가 시 ' + amountText(c.after, c.n) + '로 상한섭취량(UL ' + amountText(c.sc.ul, c.n) + ')을 초과해요!</div>';
    }).join('');

    var hitHtml = newHits.map(function (h) {
      var r = h.rule;
      return '<div class="sim-alert ' + (r.severity === 'critical' ? '' : r.severity === 'spacing' || r.severity === 'consult' ? 'warn' : 'good') + '" data-sim-rule="' + esc(r.id) + '">' +
        SEV[r.severity].emoji + ' <b>' + esc(r.title) + '</b> — ' + esc(r.advice) + '</div>';
    }).join('');

    var addedNames = wishEntries.map(function (w) { return w.ing.name + (w.value != null && w.ing.nutrients ? ' ' + (doseLabel(w) || '') : ''); }).join(', ');

    box.innerHTML = '<div class="sim-box" id="sim-box">' +
      '<h4>🔮 가상 추가 시뮬레이션 <span style="font-weight:600;font-size:11.5px;color:var(--muted)">위시리스트 ' + wishEntries.length + '개를 현재 루틴에 넣어본 결과</span></h4>' +
      '<p style="font-size:12.3px;color:var(--ink-2);margin-bottom:8px">추가한 항목: ' + esc(addedNames) + '</p>' +
      '<div class="sim-rows">' +
      (changes.length ? nutRows : '<div class="sim-row"><span>영양소 함량에 변화가 없어요 (화장품·비타민 제외 성분).</span></div>') +
      '</div>' +
      alerts +
      '<h4 style="margin-top:12px">🧬 새로 생기는 상호작용 ' + newHits.length + '건</h4>' +
      '<div class="sim-inter-list">' + (newHits.length ? hitHtml : '<div class="sim-alert good">새로 생기는 상호작용은 없어요.</div>') + '</div>' +
      '</div>';
  }

  // ───────────────────────── v1.2: 제품 프리셋 · 라벨 파서 ─────────────────────────
  function fmtAmount(v) {
    if (v == null) return '';
    var r = Math.round(Number(v) * 100) / 100;
    if (Math.abs(r - Math.round(r)) < 1e-9) return Math.round(r).toLocaleString('ko-KR');
    return r.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
  }

  function filteredProducts() {
    var q = state.productQuery.trim().toLowerCase();
    if (!q) return PRODUCTS;
    var tokens = q.split(/\s+/).filter(Boolean);
    return PRODUCTS.filter(function (p) {
      var compNames = (p.components || []).map(function (c) {
        var ing = ING_BY_ID[c.ingredientId];
        return (c.label || '') + ' ' + (ing ? ing.name + ' ' + ing.nameEn : '');
      }).join(' ');
      var hay = [p.brand, p.brandEn, p.name, p.nameEn, p.category, p.serving, (p.tags || []).join(' '), p.summary, compNames].join(' ').toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }

  function compLine(c) {
    var ing = ING_BY_ID[c.ingredientId];
    return (c.label || (ing ? ing.name : c.ingredientId)) + ' ' + fmtAmount(c.amount) + ' ' + c.unit;
  }

  function productCardHtml(p) {
    var total = p.components.length + (p.extras ? p.extras.length : 0);
    var preview = p.components.slice(0, 4).map(function (c) { return (c.label || '').split(' (')[0]; }).join(' · ');
    var allComp = p.components.map(function (c) {
      var ing = ING_BY_ID[c.ingredientId];
      var mini = ing && ing.factCheck && EVIDENCE[ing.factCheck.level] ? ' <span class="prod-fc-mini">' + esc(EVIDENCE[ing.factCheck.level].label) + '</span>' : '';
      return '<li>' + esc(compLine(c)) + mini + '</li>';
    }).join('');
    var extras = (p.extras || []).map(function (x) {
      return '<li>' + esc(x.label) + (x.amount != null ? ' ' + fmtAmount(x.amount) + ' ' + esc(x.unit) : ' <small>' + esc(x.unit || '') + '</small>') + '</li>';
    }).join('');
    return '<div class="product-item" data-product-item="' + esc(p.id) + '">' +
      '<div class="prod-head"><span class="prod-brand">' + esc(p.brand) + '</span><span class="prod-cat">' + esc(p.category) + '</span><span class="prod-region">' + esc(p.region) + '</span></div>' +
      '<div class="prod-name">' + esc(p.name) + ' <small>' + esc(p.nameEn) + '</small></div>' +
      '<div class="prod-serving">' + esc(p.serving) + ' · ' + esc(p.form) + ' · 총 ' + total + '종</div>' +
      '<div class="prod-summary">' + esc(p.summary) + '</div>' +
      '<div class="prod-comp">주요 성분: ' + esc(preview) + (p.components.length > 4 ? ' 외 ' + (p.components.length - 4) + '종' : '') + '</div>' +
      '<div class="prod-actions">' +
        '<button type="button" class="btn tiny primary" data-product-routine="' + esc(p.id) + '">＋ 내 루틴에 한 번에 추가</button>' +
        '<button type="button" class="btn tiny ghost" data-product-wish="' + esc(p.id) + '">☆ 위시리스트로 시뮬레이션</button>' +
      '</div>' +
      '<details class="prod-detail"><summary>전체 성분표 · 출처 보기</summary>' +
        '<ul class="prod-ul">' + allComp + extras + '</ul>' +
        (p.notes ? '<p class="prod-note">' + esc(p.notes) + '</p>' : '') +
        '<p class="prod-src"><a href="' + esc(p.source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.source.label) + ' ↗</a></p>' +
      '</details>' +
      '</div>';
  }

  function renderProducts() {
    var pill = $('#product-count-pill');
    if (pill) pill.textContent = '프리셋 ' + PRODUCTS.length + '종 · 공식 라벨 확인';
    var quick = $('#product-quick');
    if (quick) {
      quick.innerHTML = PRODUCTS.filter(function (p) { return p.popular; }).map(function (p) {
        var base = p.name.split(' (')[0];
        var shortNm = base.indexOf(p.brand) === 0 ? base : (p.brand + ' ' + base);
        return '<button type="button" class="quick-chip" data-product-quick="' + esc(p.id) + '">' + esc(shortNm) + '</button>';
      }).join('');
    }
    var list = filteredProducts();
    var box = $('#product-list');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="routine-empty">검색 결과가 없어요. 성분표 텍스트는 아래 <b>라벨 텍스트 자동 파서</b>에 붙여넣어 보세요.</div>';
      box.scrollTop = 0;
      return;
    }
    box.innerHTML = list.map(productCardHtml).join('');
    box.scrollTop = 0;
  }

  function productToItems(product) {
    return (product.components || []).map(function (c) {
      var ing = ING_BY_ID[c.ingredientId];
      if (!ing) return null;
      var item = { ingredientId: ing.id, amount: c.amount, unit: c.unit, label: c.label || ing.name };
      if (ing.nutrients && ing.nutrients.length) item.value = c.amount;
      else item.valueLabel = fmtAmount(c.amount) + ' ' + c.unit;
      return item;
    }).filter(Boolean);
  }

  function buildEntryFromItem(item, opts) {
    var ing = ING_BY_ID[item.ingredientId];
    if (!ing) return null;
    var entry = { uid: uid(), id: ing.id };
    if (ing.nutrients && ing.nutrients.length) entry.value = Number(item.value != null ? item.value : item.amount);
    else {
      entry.value = item.amount;
      entry.valueLabel = item.valueLabel || (fmtAmount(item.amount) + ' ' + (item.unit || ''));
    }
    if (opts && opts.productId) { entry.productId = opts.productId; entry.productName = opts.productName; }
    if (opts && opts.source) entry.source = opts.source;
    return entry;
  }

  function applyBatch(items, target, opts) {
    opts = opts || {};
    var list = target === 'routine' ? state.routine : state.wishlist;
    var beforeEntries = activeList(target === 'routine' ? false : true);
    var beforeTotals = computeNutrients(beforeEntries);
    var beforeHitIds = {};
    computeInteractions(beforeEntries).forEach(function (h) { beforeHitIds[h.rule.id] = true; });

    var duplicates = [], added = [];
    items.forEach(function (item) {
      var ing = ING_BY_ID[item.ingredientId];
      if (!ing) return;
      var existing = list.filter(function (e) { return e.id === ing.id; })[0];
      if (existing) {
        duplicates.push({ ing: ing, existing: existing, incoming: item });
        return;
      }
      var entry = buildEntryFromItem(item, opts);
      if (entry) { list.push(entry); added.push(ing); }
    });
    persist();

    // 현재 상태 + 새 항목(중복 포함) 합산 시나리오로 UL 초과·상호작용을 미리 계산
    var allIncoming = items.map(function (item) {
      var ing = ING_BY_ID[item.ingredientId];
      if (!ing) return null;
      return { uid: 'tmp_' + ing.id, id: ing.id, ing: ing, value: item.value != null ? item.value : item.amount, source: 'wishlist' };
    }).filter(Boolean);
    var proEntries = beforeEntries.concat(allIncoming);
    var proTotals = computeNutrients(proEntries);
    var over = [];
    NUT.forEach(function (n) {
      var amt = proTotals[n.id] || 0;
      var ul = ulFor(n);
      if (ul && amt > ul) {
        var wasOver = (beforeTotals[n.id] || 0) > ul;
        over.push({ nutrient: n, amount: amt, newly: !wasOver, pct: Math.round((amt / ul) * 100), ul: ul });
      }
    });
    var proHits = computeInteractions(proEntries);
    var newHits = proHits.filter(function (h) { return !beforeHitIds[h.rule.id]; });
    var result = {
      target: target, sourceName: opts.sourceName || '', product: opts.productId ? PRODUCT_BY_ID[opts.productId] : null,
      itemsCount: items.length, addedCount: added.length, duplicates: duplicates, over: over, newHits: newHits
    };
    renderAll();
    renderProductResult(result);
    var msg = '‘' + (opts.sourceName || '항목') + '’ ' + (target === 'routine' ? '루틴에 ' : '위시리스트에 ') + added.length + '개 성분 추가';
    if (duplicates.length) msg += ' · 중복 ' + duplicates.length + '종';
    if (over.length) msg += ' · ⚠️ UL 초과 ' + over.length + '종';
    toast(msg);
  }

  function renderProductResult(r) {
    var box = $('#product-result');
    if (!box) return;
    if (!r) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    var targetLabel = r.target === 'routine' ? '내 루틴' : '위시리스트(가상 추가 시뮬레이션)';
    var name = r.sourceName || '제품';
    var html = '<div class="pr-card" data-pr-target="' + esc(r.target) + '">' +
      '<div class="pr-head"><div><b>✅ ' + esc(name) + '</b> → ' + targetLabel + ' · 신규 ' + r.addedCount + '종' + (r.duplicates.length ? ' / 중복 ' + r.duplicates.length + '종' : '') + '</div>' +
      '<button type="button" class="r-remove" data-product-result-close="1" aria-label="결과 닫기">✕</button></div>';

    if (r.duplicates.length) {
      html += '<div class="pr-warn dup"><b>🔁 중복 성분 ' + r.duplicates.length + '종</b> — ' +
        r.duplicates.slice(0, 6).map(function (d) { return esc(d.ing.name.split(' (')[0]) + '(' + esc(fmtAmount(d.incoming.amount)) + ' ' + esc(d.incoming.unit) + ')'; }).join(', ') +
        (r.duplicates.length > 6 ? ' 외 ' + (r.duplicates.length - 6) + '종' : '') +
        '<small>이미 ' + (r.target === 'routine' ? '루틴에' : '루틴/위시리스트에') + ' 있어 기존 항목은 유지했어요. 둘 다 먹으면 아래 합산으로 계산했습니다.</small></div>';
    }
    if (r.over.length) {
      html += '<div class="pr-warn over"><b>⚠️ 상한섭취량(UL) 초과 ' + r.over.length + '종</b> — ' +
        r.over.map(function (o) {
          var oUl = o.ul != null ? o.ul : o.nutrient.ul;
          return esc(o.nutrient.name) + ' ' + fmtAmount(o.amount) + ' ' + esc(o.nutrient.unit) + ' (' + (o.nutrient.ulIsReference ? '참고 ' : 'UL ') + fmtAmount(oUl) + esc(o.nutrient.unit) + '의 ' + o.pct + '%' + (o.newly ? ', 신규 초과' : ', 이미 초과') + ')';
        }).join(' · ') + '</div>';
    } else if (r.addedCount > 0 || r.itemsCount > 0) {
      html += '<div class="pr-ok">✅ 현재 루틴과 합쳐도 상한섭취량(UL)을 초과하는 영양소가 없어요.</div>';
    }
    if (r.newHits.length) {
      var order = { critical: 0, spacing: 1, consult: 2, synergy: 3 };
      var sorted = r.newHits.slice().sort(function (a, b) { return order[a.rule.severity] - order[b.rule.severity]; });
      html += '<div class="pr-warn hits"><b>🧬 새로 생기는 상호작용·주의 ' + sorted.length + '건</b>' +
        sorted.slice(0, 4).map(function (h) { return '<span class="pr-hit">' + SEV[h.rule.severity].emoji + ' ' + esc(h.rule.title) + '</span>'; }).join('') +
        (sorted.length > 4 ? ' <small>외 ' + (sorted.length - 4) + '건</small>' : '') + '</div>';
    }
    html += '<div class="pr-actions">' +
      (r.target === 'wishlist' ? '<span class="pr-hint">영양소 % 탭의 <b>가상 추가 시뮬레이션</b>에서 증감을 확인하세요.</span>' : '') +
      '<button type="button" class="btn tiny ghost" data-goto-tab="nutrition">📊 영양소 % 탭 보기</button>' +
      '<button type="button" class="btn tiny ghost" data-goto-tab="interactions">🧬 상호작용 탭 보기</button>' +
      '</div></div>';
    box.innerHTML = html;
  }

  // ── 라벨 텍스트 자동 파서 (브라우저 정규식 · 제미나이 0회) ──
  var EXTRA_ALIASES = {
    vit_a_supp: ['비타민A', 'vitamin a', '레티닐아세테이트', '레티닐 아세테이트', '베타카로틴'],
    vit_c_supp: ['비타민C', 'vitamin c', '아스코빅애씨드', 'ascorbic acid', '아스코르브산', 'L-아스코르브산'],
    vit_d3: ['비타민D', '비타민D3', 'vitamin d', 'vitamin d3', 'cholecalciferol', '콜레칼시페롤', '비타민 D3'],
    vit_e: ['비타민E', 'vitamin e', '토코페롤', 'tocopherol', 'd-알파토코페롤', '토코페릴호박산'],
    vit_k: ['비타민K', 'vitamin k', '필로퀴논', '메나퀴논', 'phylloquinone', 'menaquinone'],
    vit_b1: ['비타민B1', 'vitamin b1', '티아민', 'thiamin', 'thiamine', '벤포티아민', 'benfotiamine'],
    vit_b2: ['비타민B2', 'vitamin b2', '리보플라빈', 'riboflavin'],
    vit_b3: ['비타민B3', 'vitamin b3', '나이아신', 'niacin', '니코틴산아미드', 'nicotinamide'],
    vit_b6: ['비타민B6', 'vitamin b6', '피리독신', 'pyridoxine', '피리독살포스페이트'],
    vit_b12: ['비타민B12', 'vitamin b12', '코발라민', 'cobalamin', '시아노코발라민', '메틸코발라민', 'cyanocobalamin', 'methylcobalamin'],
    folate: ['엽산', '폴산', '비타민B9', 'folate', 'folic acid'],
    biotin: ['비오틴', '비타민B7', 'biotin'],
    pantothenic_acid: ['판토텐산', '판토텐산칼슘', '비타민B5', 'pantothenic acid'],
    calcium: ['칼슘', 'calcium', '탄산칼슘', '구연산칼슘'],
    iron: ['철', '철분', 'iron', '푸마르산제일철', '글루콘산철', 'ferrous fumarate'],
    magnesium: ['마그네슘', 'magnesium', '산화마그네슘', '구연산마그네슘'],
    zinc: ['아연', 'zinc', '산화아연'],
    selenium: ['셀레늄', '셀렌', 'selenium'],
    omega3: ['오메가3', '오메가-3', 'omega-3', 'omega3', 'EPA', 'DHA', '피쉬오일', 'fish oil'],
    iodine: ['요오드', '아이오딘', 'iodine'],
    copper: ['구리', 'copper'],
    chromium: ['크롬', 'chromium'],
    potassium: ['칼륨', '포타슘', 'potassium'],
    inositol: ['이노시톨', 'inositol'],
    probiotics: ['프로바이오틱스', '유산균', 'probiotics', '락토바실러스', '비피도박테리움'],
    collagen: ['콜라겐', 'collagen', '저분자 콜라겐', '콜라겐 펩타이드'],
    curcumin: ['커큐민', '강황', 'curcumin', 'turmeric'],
    glutathione: ['글루타치온', 'glutathione']
  };

  var PARSER_INDEX = null;
  function normKey(s) {
    return String(s || '').toLowerCase()
      .replace(/[（(][^）)]*[）)]/g, ' ')
      .replace(/[\s\-_·.,:：/\\\[\]{}]/g, '')
      .replace(/[™®]/g, '');
  }
  function buildParserIndex() {
    if (PARSER_INDEX) return PARSER_INDEX;
    var entries = [];
    ING.forEach(function (ing) {
      var keys = [];
      keys.push(ing.name); keys.push(ing.nameEn);
      (ing.aliases || []).forEach(function (a) { keys.push(a); });
      [ing.name, ing.nameEn].forEach(function (nm) {
        var out = String(nm).replace(/[（(][^）)]*[）)]/g, ' ').split(/[·/,]/).map(function (x) { return x.trim(); }).filter(Boolean);
        out.forEach(function (x) { keys.push(x); });
        var inn = String(nm).match(/[（(][^）)]*[）)]/g) || [];
        inn.forEach(function (x) { keys.push(x.replace(/[（）()]/g, '')); });
      });
      keys.push(String(ing.name).replace(/[（）()]/g, ' '));
      (EXTRA_ALIASES[ing.id] || []).forEach(function (a) { keys.push(a); });
      var seen = {};
      keys.forEach(function (k) {
        var nk = normKey(k);
        if (!nk || nk.length < 1 || seen[nk]) return;
        seen[nk] = true;
        entries.push({ key: nk, ing: ing, tracked: !!(ing.nutrients && ing.nutrients.length) });
      });
    });
    PARSER_INDEX = entries;
    return entries;
  }
  function matchParsedIngredient(rawName) {
    var entries = buildParserIndex();
    var key = normKey(rawName);
    var keyNoParen = normKey(String(rawName).replace(/[（(][^）)]*[）)]/g, ' '));
    var candidates = [key];
    if (keyNoParen && keyNoParen !== key) candidates.push(keyNoParen);
    var best = null;
    candidates.forEach(function (k) {
      if (!k) return;
      entries.forEach(function (e) {
        var score = 0;
        if (e.key === k) score = 100;
        else if (e.key.indexOf(k) === 0 || k.indexOf(e.key) === 0) score = 80 - Math.abs(e.key.length - k.length) * 0.1;
        else if (k.length >= 2 && e.key.indexOf(k) >= 0) score = 60 - (e.key.length - k.length) * 0.1;
        else if (e.key.length >= 2 && k.indexOf(e.key) >= 0) score = 55 - (k.length - e.key.length) * 0.1;
        if (score > 0) {
          score += e.tracked ? 3 : 0;
          if (!best || score > best.score) best = { ing: e.ing, score: score };
        }
      });
    });
    if (!best || best.score < 40) return null;
    return best.ing;
  }
  function convertParsedAmount(ing, amount, unit) {
    var spec = ing.nutrients && ing.nutrients[0];
    if (!spec) {
      return { value: null, amount: amount, unit: unit, display: fmtAmount(amount) + ' ' + unit, note: '영양소 게이지 비추적 성분(그대로 담김)' };
    }
    var nut = NUT_BY_ID[spec.nutrient];
    var target = nut.unit;
    var res = null, note = '';
    if (unit === 'IU') {
      if (spec.nutrient === 'vitamin_d') { res = amount / 40; note = '1 µg = 40 IU'; }
      else if (spec.nutrient === 'vitamin_a') { res = amount / 3.33; note = '1 µg RAE ≈ 3.33 IU(레티놀 기준)'; }
      else if (spec.nutrient === 'vitamin_e') { res = amount * 0.67; note = '1 IU = 0.67 mg α-TE(천연 d-α 기준)'; }
      else note = '이 성분은 IU 환산 계수가 없어 원문을 확인하세요';
    } else {
      var inMg = unit === 'mg' ? amount : unit === 'mcg' ? amount / 1000 : unit === 'g' ? amount * 1000 : null;
      if (inMg != null) {
        if (target.indexOf('mcg') === 0 || target.indexOf('µg') === 0) res = inMg * 1000;
        else if (target.indexOf('mg') === 0) res = inMg;
        else if (target === 'g') res = inMg / 1000;
        else res = inMg;
        note = '단위 변환: ' + fmtAmount(amount) + ' ' + unit + ' → ' + target;
      }
    }
    if (res == null || isNaN(res)) {
      return { value: null, amount: amount, unit: unit, display: fmtAmount(amount) + ' ' + unit, note: '단위를 자동 변환하지 못했어요 — 확인 필요' };
    }
    var rounded = Math.round(res * 100) / 100;
    return { value: rounded, amount: rounded, unit: target, display: fmtAmount(rounded) + ' ' + target, note: note };
  }
  function parseLabelText(text) {
    var src = String(text || '').replace(/[µμ㎍]/g, 'mcg').replace(/㎎/g, 'mg');
    var rawLines = src.split(/\r?\n/);
    var items = [], unknown = [];
    rawLines.forEach(function (line) {
      var cleaned = line.replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/^[\s•\-*·]+/, '').trim();
      if (!cleaned) return;
      if (/^(supplement facts|serving size|amount per|% daily|영양성분|1일 섭취량|섭취방법|원재료)/i.test(cleaned)) return;
      var segs = [];
      cleaned.split(/[;|]/).forEach(function (part) {
        var cur = '';
        for (var i = 0; i < part.length; i++) {
          var ch = part[i];
          if (ch === ',' && !(/\d/.test(part[i - 1] || '') && /\d/.test(part[i + 1] || ''))) { segs.push(cur); cur = ''; }
          else cur += ch;
        }
        segs.push(cur);
      });
      segs.map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (seg) {
        var m = seg.match(/^(.*?)[\s:：]*(\d+(?:\.\d+)?)\s*(mg|mcg|ug|g|IU|iu)\b(.*)$/i);
        if (!m) {
          if (seg.length >= 3 && !/^(열량|칼로리|kcal)/i.test(seg)) unknown.push(seg.slice(0, 90));
          return;
        }
        var rawName = m[1].replace(/[\s:：]+$/, '').trim();
        var amount = parseFloat(m[2]);
        var unitRaw = m[3].toLowerCase();
        var unit = unitRaw === 'iu' ? 'IU' : unitRaw === 'ug' ? 'mcg' : unitRaw;
        var ing = matchParsedIngredient(rawName);
        var conv = ing ? convertParsedAmount(ing, amount, unit) : null;
        items.push({
          raw: seg, rawName: rawName, amount: amount, unit: unit, ing: ing,
          ingId: ing ? ing.id : null, ingName: ing ? ing.name : null,
          value: conv ? conv.value : null, converted: conv ? conv.display : null, note: conv ? conv.note : '',
          checked: !!ing
        });
        if (!ing) unknown.push(seg.slice(0, 90));
      });
    });
    return { items: items, unknown: unknown };
  }
  function renderParserResult() {
    var box = $('#parser-result');
    if (!box) return;
    var p = state.parsed;
    if (!p) { box.innerHTML = ''; return; }
    if (!p.items.length) {
      box.innerHTML = '<div class="parse-empty">성분명 + 함량(mg/mcg/µg/g/IU) 형식을 찾지 못했어요. 예: <code>비타민 A 900mcg</code> · <code>Vitamin D3 2,000 IU</code></div>' +
        (p.unknown.length ? '<div class="parse-unknown"><b>인식하지 못한 줄</b><ul>' + p.unknown.slice(0, 8).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '');
      return;
    }
    var rows = p.items.map(function (it, idx) {
      var matched = !!it.ing;
      var convTxt = matched ? (it.converted + (it.note ? ' · ' + it.note : '')) : 'DB에 없는 성분 — 직접 검색/추가 이용';
      return '<label class="parse-row' + (matched ? '' : ' unmatched') + '">' +
        '<input type="checkbox" data-parse-idx="' + idx + '"' + (it.checked ? ' checked' : '') + (matched ? '' : ' disabled') + '>' +
        '<span class="parse-main"><span class="parse-orig">' + esc(it.raw) + '</span>' +
        '<span class="parse-match">' + (matched ? '→ <b>' + esc(it.ingName) + '</b> · ' + esc(convTxt) : esc(convTxt)) + '</span></span>' +
        '<span class="parse-badge ' + (matched ? 'ok' : 'no') + '">' + (matched ? '매칭' : '미매칭') + '</span></label>';
    }).join('');
    var matchedCount = p.items.filter(function (x) { return !!x.ing; }).length;
    var selectedCount = p.items.filter(function (x) { return x.checked && x.ing; }).length;
    box.innerHTML = '<div class="parse-head"><b>추출 결과 ' + p.items.length + '개</b> · 매칭 ' + matchedCount + '개 · 선택 ' + selectedCount + '개</div>' +
      '<div class="parse-rows">' + rows + '</div>' +
      (p.unknown.length ? '<div class="parse-unknown"><b>인식하지 못한 줄 ' + p.unknown.length + '개</b> <small>' + esc(p.unknown.slice(0, 5).join(' / ')) + '</small></div>' : '') +
      '<div class="parse-actions">' +
      '<button type="button" class="btn primary tiny" data-parser-add="routine"' + (selectedCount ? '' : ' disabled') + '>＋ 선택 항목 내 루틴에 추가</button>' +
      '<button type="button" class="btn ghost tiny" data-parser-add="wishlist"' + (selectedCount ? '' : ' disabled') + '>☆ 선택 항목 위시리스트에 추가</button>' +
      '</div>';
  }
  function runParser() {
    var el = $('#parser-text');
    state.parsed = parseLabelText(el ? el.value : '');
    renderParserResult();
  }
  function addParsedSelected(target) {
    var p = state.parsed;
    if (!p) return;
    var chosen = p.items.filter(function (x) { return x.checked && x.ing; });
    if (!chosen.length) { toast('먼저 추가할 성분을 선택해 주세요'); return; }
    var items = chosen.map(function (x) {
      var item = { ingredientId: x.ingId, amount: x.value != null ? x.value : x.amount, unit: x.unit, label: x.ingName };
      if (x.value != null) item.value = x.value;
      else item.valueLabel = fmtAmount(x.amount) + ' ' + x.unit;
      return item;
    });
    applyBatch(items, target, { sourceName: '라벨 파서', source: 'parser' });
  }

  // ───────────────────────── v1.2: 진짜 효과 있을까? ─────────────────────────
  function fcCardHtml(fc) {
    var ing = ING_BY_ID[fc.ingredientId];
    return '<article class="fc-card" id="fc-' + esc(fc.id) + '" data-fc-card="' + esc(fc.id) + '">' +
      '<div class="fc-head"><div class="fc-num">' + ('0' + fc.num).slice(-2) + '</div>' +
      '<div class="fc-title-wrap"><h3>' + esc(fc.title) + '</h3>' +
      '<div class="fc-target">대상 성분: ' + (ing ? '<button type="button" class="fc-ing-link" data-open-ing="' + esc(ing.id) + '">' + esc(ing.name) + '</button>' : '') + '</div></div>' +
      fcBadgeHtml(fc.level) + '</div>' +
      '<p class="fc-verdict">' + esc(fc.verdict) + '</p>' +
      '<div class="fc-sec"><h4>🧪 흡수율 · 분자량 핵심</h4><p>' + esc(fc.absorption.text) + '</p>' +
      '<div class="fc-metrics">' + fc.absorption.metrics.map(function (m) { return '<div class="fc-metric"><span>' + esc(m.label) + '</span><b>' + esc(m.value) + '</b></div>'; }).join('') + '</div></div>' +
      '<div class="fc-sec"><h4>💊 제형별 비교 — 먹는 것 vs 바르는 것</h4><div class="table-scroll"><table class="fc-table"><thead><tr><th>제형/방법</th><th>흡수·작용 특징</th><th>근거 수준</th></tr></thead><tbody>' +
      fc.formulations.map(function (f) { return '<tr><td class="name">' + esc(f.name) + '</td><td>' + esc(f.absorption) + '</td><td><span class="fc-evi">' + esc(f.evidence) + '</span></td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
      '<div class="fc-sec"><h4>📢 광고 문구 팩트체크</h4><div class="fc-claims">' +
      fc.claims.map(function (c) { return '<div class="fc-claim"><div class="fc-quote">' + esc(c.quote) + ' <span class="fc-verdict-tag">' + esc(c.verdict) + '</span></div><p>' + esc(c.analysis) + '</p></div>'; }).join('') +
      '</div></div>' +
      '<div class="fc-two"><div class="fc-sec"><h4>✅ 핵심 포인트</h4><ul>' + fc.keyPoints.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="fc-sec"><h4>⚠️ 주의사항</h4><ul>' + fc.cautions.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="fc-src"><b>공식 출처</b> ' + fc.sources.map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>'; }).join('') + '</div>' +
      (ing ? '<div class="fc-foot"><button type="button" class="btn tiny ghost" data-open-ing="' + esc(ing.id) + '">📚 ' + esc(ing.name.split(' (')[0]) + ' 상세 모달 열기</button></div>' : '') +
      '</article>';
  }

  // v1.4: 진짜 효과 있을까? 실시간 검색
  var _fcHay = {};
  function fcHaystack(fc) {
    if (_fcHay[fc.id]) return _fcHay[fc.id];
    var ing = ING_BY_ID[fc.ingredientId];
    var parts = [fc.title, fc.shortTitle, fc.verdict, fc.levelLabel, fc.levelDesc];
    if (ing) parts.push(ing.name, ing.nameEn, (ing.aliases || []).join(' '), ing.summary);
    if (fc.absorption) {
      parts.push(fc.absorption.text);
      (fc.absorption.metrics || []).forEach(function (m) { parts.push(m.label, m.value); });
    }
    (fc.formulations || []).forEach(function (f) { parts.push(f.name, f.absorption, f.evidence); });
    (fc.claims || []).forEach(function (c) { parts.push(c.quote, c.verdict, c.analysis); });
    (fc.keyPoints || []).forEach(function (k) { parts.push(k); });
    (fc.cautions || []).forEach(function (k) { parts.push(k); });
    var hay = parts.join(' ').toLowerCase().replace(/[“”"']/g, '');
    _fcHay[fc.id] = hay;
    return hay;
  }
  function fcMatchesQuery(fc, q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return true;
    var tokens = s.replace(/[“”"']/g, '').split(/\s+/).filter(Boolean);
    var hay = fcHaystack(fc);
    return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
  }

  function renderFactCheck() {
    var hero = $('#fc-hero');
    if (hero && !hero.innerHTML) {
      hero.innerHTML = '<div class="fc-hero-in">' + '<b>🔬 광고 문구를 공식 근거로 검증합니다</b>' +
        '<p>NIH ODS · NCCIH · FDA · EFSA · PubChem · 동료심사 논문을 기준으로 <b>근거 수준</b>, <b>흡수율·분자량</b>, <b>제형별 차이</b>, <b>광고 문구의 진위</b>를 정리했습니다.</p>' +
        '<div class="fc-levels">' + Object.keys(EVIDENCE).map(function (k) { return '<span class="fc-badge lv-' + esc(k) + '">' + esc(EVIDENCE[k].icon) + ' ' + esc(EVIDENCE[k].label) + ' <small>' + esc(EVIDENCE[k].desc) + '</small></span>'; }).join('') + '</div>' +
        '<p class="fc-hero-note">' + esc((D.meta && D.meta.factcheckNote) || '') + '</p></div>';
    }
    var q = state.fcQuery || '';
    var byQuery = FACTCHECKS.filter(function (f) { return fcMatchesQuery(f, q); });
    var counts = {};
    byQuery.forEach(function (f) { counts[f.level] = (counts[f.level] || 0) + 1; });
    var filter = $('#fc-filter');
    if (filter) {
      filter.innerHTML = '<button type="button" class="chip' + (state.fcFilter === 'all' ? ' active' : '') + '" data-fc-filter="all">전체<span class="n">' + byQuery.length + '</span></button>' +
        Object.keys(EVIDENCE).map(function (k) {
          return '<button type="button" class="chip' + (state.fcFilter === k ? ' active' : '') + '" data-fc-filter="' + esc(k) + '">' + esc(EVIDENCE[k].icon) + ' ' + esc(EVIDENCE[k].label) + '<span class="n">' + (counts[k] || 0) + '</span></button>';
        }).join('') +
        '<button type="button" class="chip mini fc-reset-chip' + ((q || state.fcFilter !== 'all') ? ' on' : '') + '" data-fc-reset="1" id="fc-reset">↺ 필터 초기화</button>';
    }
    var list = byQuery.filter(function (f) { return state.fcFilter === 'all' || f.level === state.fcFilter; });
    list = list.slice().sort(function (a, b) { return a.num - b.num; });
    var live = $('#fc-live-count');
    if (live) live.textContent = list.length + '건 표시';
    var clearBtn = $('#fc-search-clear');
    if (clearBtn) clearBtn.hidden = !q;
    var count = $('#fc-count');
    if (count) count.textContent = '심층 팩트체크 ' + FACTCHECKS.length + '종 · ' + list.length + '건 표시' + (q ? ' · 검색 “' + q + '”' : '') + ' · 전 성분 모달에 근거 배지 표시';
    var grid = $('#fc-grid');
    if (grid) {
      grid.innerHTML = list.length ? list.map(fcCardHtml).join('') : '<div class="empty-state">' + (q ? '“' + esc(q) + '” 검색 결과가 없어요. 다른 검색어를 입력하거나 ' : '이 근거 수준에 해당하는 팩트체크가 없어요. ') +
        '<button type="button" class="chip mini" data-fc-reset="1">↺ 검색·필터 초기화</button></div>';
    }
  }

  // ───────────────────────── 렌더: 성분 백과 ─────────────────────────
  function filteredIngredients() {
    var q = state.encQuery.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return ING.filter(function (i) {
      if (state.encCat === 'retinoid') {
        if ((i.legacyCategories || []).indexOf('retinoid') < 0) return false;
      } else if (state.encCat !== 'all' && i.categories.indexOf(state.encCat) < 0) return false;
      if (state.encSub && (i.subCategories || []).indexOf(state.encSub) < 0) return false;
      if (state.encTag && i.tags.indexOf(state.encTag) < 0) return false;
      if (!tokens.length) return true;
      var hay = [i.name, i.nameEn].concat(i.aliases || []).concat(i.categories.map(function (c) { return MAJOR_LABEL[c] || ''; })).concat((i.subCategories || []).map(function (s) { return SUB_LABEL[s] || ''; })).concat([TYPE_LABEL[i.type], i.summary, i.tags.join(' ')]).join(' ').toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }

  function retinoidCompareHtml() {
    var list = ING.filter(function (i) { return !!i.retinoidInfo; }).sort(function (a, b) { return a.retinoidInfo.order - b.retinoidInfo.order; });
    var rows = list.map(function (i) {
      var r = i.retinoidInfo;
      var dayCls = r.dayUse.indexOf('밤') >= 0 ? 'night' : 'day';
      return '<tr>' +
        '<td class="name"><button type="button" class="cmp-link" data-open-ing="' + esc(i.id) + '">' + esc(i.name) + '</button><small>' + esc(i.nameEn) + '</small></td>' +
        '<td>' + esc(r.strength) + '</td>' +
        '<td>' + esc(r.conversion) + '</td>' +
        '<td><span class="pill ' + dayCls + '">' + esc(r.dayUse) + '</span></td>' +
        '<td>' + esc(r.photoStable) + '</td>' +
        '<td>' + esc(r.irritancy) + '</td>' +
        '<td>' + esc(r.otc) + '</td>' +
        '</tr>';
    }).join('');
    var cards = list.map(function (i) {
      var r = i.retinoidInfo;
      var dayCls = r.dayUse.indexOf('밤') >= 0 ? 'night' : 'day';
      function kv(label, val) { return '<div class="cmp-mkv"><b>' + label + '</b><span>' + esc(val) + '</span></div>'; }
      return '<div class="cmp-mcard">' +
        '<div class="cmp-mhead"><button type="button" class="cmp-link" data-open-ing="' + esc(i.id) + '">' + esc(i.name) + '</button>' +
        '<span class="pill ' + dayCls + '">' + esc(r.dayUse) + '</span></div>' +
        '<div class="cmp-mgrid">' +
        kv('강도', r.strength) + kv('전환 단계', r.conversion) +
        kv('광안정성', r.photoStable) + kv('자극', r.irritancy) + kv('구분', r.otc) +
        '</div></div>';
    }).join('');
    return '<div class="compare-head"><h3>📊 레티노이드 형태별 정밀 비교</h3><p>강도 · 전환 단계 · 낮/밤 사용 여부 · 광안정성 · 자극도 · 구분(처방/OTC/화장품). 성분 이름을 누르면 상세 설명이 열려요.</p></div>' +
      '<div class="table-scroll cmp-desktop"><table class="cmp-table"><thead><tr>' +
      '<th>성분</th><th>강도</th><th>전환 단계</th><th>낮 / 밤</th><th>광안정성</th><th>자극</th><th>구분</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="cmp-mobile">' + cards + '</div>';
  }

  function encSubChipsHtml() {
    var major = MAJOR_BY_ID[state.encCat];
    if (!major || state.encCat === 'retinoid') return '';
    return '<span class="chip-row-label">소분류</span>' +
      '<button type="button" class="chip mini' + (!state.encSub ? ' active' : '') + '" data-enc-sub="">전체</button>' +
      major.subs.map(function (s) {
        var n = ING.filter(function (i) { return i.categories.indexOf(major.id) >= 0 && (i.subCategories || []).indexOf(s.id) >= 0; }).length;
        return '<button type="button" class="chip' + (state.encSub === s.id ? ' active' : '') + '" data-enc-sub="' + esc(s.id) + '">' + esc(s.label) + '<span class="n">' + n + '</span></button>';
      }).join('');
  }

  function renderEnc() {
    // 7대 대분류 칩 + 전체
    var majorChips = '<button type="button" class="chip' + (state.encCat === 'all' ? ' active' : '') + '" data-enc-cat="all">전체<span class="n">' + ING.length + '</span></button>' +
      (D.majorCategories || []).map(function (c) {
        var n = ING.filter(function (i) { return i.categories.indexOf(c.id) >= 0; }).length;
        return '<button type="button" class="chip major-chip' + (state.encCat === c.id ? ' active' : '') + '" data-enc-cat="' + esc(c.id) + '"><span aria-hidden="true">' + esc(c.icon || '') + '</span> ' + esc(c.label) + '<span class="n">' + n + '</span></button>';
      }).join('');
    $('#enc-cats').innerHTML = majorChips;

    // 선택한 대분류의 소분류 칩
    var subBox = $('#enc-subs');
    var subHtml = encSubChipsHtml();
    if (subHtml) { subBox.innerHTML = subHtml; subBox.hidden = false; }
    else { subBox.innerHTML = ''; subBox.hidden = true; }

    // 뱃지 필터
    $('#enc-tags').innerHTML = D.tagFilters.map(function (t) {
      var n = ING.filter(function (i) { return i.tags.indexOf(t.id) >= 0; }).length;
      return '<button type="button" class="chip tag' + (state.encTag === t.id ? ' active' : '') + '" data-enc-tag="' + esc(t.id) + '">' + esc(t.label) + '<span class="n">' + n + '</span></button>';
    }).join('') + (state.encTag ? '<button type="button" class="chip mini" data-enc-tag-clear="1">✕ 뱃지 해제</button>' : '');

    // 레티노이드 비교표
    var cmp = $('#retinoid-compare');
    if (state.encCat === 'retinoid') {
      cmp.hidden = false;
      cmp.innerHTML = retinoidCompareHtml();
    } else {
      cmp.hidden = true;
      cmp.innerHTML = '';
    }

    var list = filteredIngredients();
    var catLabel = state.encCat === 'all' ? '전체 대분류' : (state.encCat === 'retinoid' ? '레티노이드' : (MAJOR_SHORT[state.encCat] || state.encCat));
    var subLabel = state.encSub ? SUB_LABEL[state.encSub] : null;
    $('#enc-count').textContent = '전체 ' + ING.length + '종 · ' + list.length + '종 표시 · ' + catLabel + (subLabel ? ' › ' + subLabel : '') + (state.encTag ? ' · ' + state.encTag : '') + ' · 다중 태그 교차 소속';
    var grid = $('#enc-grid');
    if (!list.length) {
      grid.innerHTML = '';
      $('#enc-empty').hidden = false;
      return;
    }
    $('#enc-empty').hidden = true;
    grid.innerHTML = list.map(function (i) {
      var tags = i.tags.slice(0, 4).map(function (t) { return '<span class="enc-tag ' + tagClass(t) + '">' + esc(t) + '</span>'; }).join('');
      var main = i.mainCategory;
      var cross = i.categories.filter(function (c) { return c !== main; }).slice(0, 2);
      var crossShorts = i.categories.filter(function (c) { return c !== main; }).map(function (c) { return MAJOR_SHORT[c]; });
      var showType = TYPE_LABEL[i.type] !== MAJOR_SHORT[main] && crossShorts.indexOf(TYPE_LABEL[i.type]) < 0;
      var subs = (i.subCategories || []).slice(0, 2).map(function (s) { return SUB_LABEL[s] || ''; }).filter(Boolean).join(' · ');
      var iNut = (i.nutrients && i.nutrients.length) ? NUT_BY_ID[i.nutrients[0].nutrient] : null;
      var miniBadges = iNut ? ((ulFor(iNut) != null ? '<span class="mini-badge ul">UL 있음</span>' : '') + ((iNut.form_conversion || []).length > 1 ? '<span class="mini-badge form">형태별 환산</span>' : '')) : '';
      return '<button type="button" class="enc-card" data-open-ing="' + esc(i.id) + '" data-main-cat="' + esc(main) + '">' +
        '<div class="enc-top"><span class="cat-badge major ' + esc(main) + '">' + esc(MAJOR_SHORT[main] || '') + '</span>' +
        cross.map(function (c) { return '<span class="cat-badge cross">↔ ' + esc(MAJOR_SHORT[c] || '') + '</span>'; }).join('') +
        (showType ? '<span class="enc-tag">' + esc(TYPE_LABEL[i.type]) + '</span>' : '') + miniBadges + '</div>' +
        '<div class="enc-name">' + esc(i.name) + '</div>' +
        '<div class="enc-en">' + esc(i.nameEn) + '</div>' +
        (subs ? '<div class="enc-subline">' + esc(subs) + '</div>' : '') +
        '<div class="enc-summary">' + esc(i.summary) + '</div>' +
        '<div class="enc-tags">' + tags + '</div>' +
        '<div class="enc-more">자세히 보기 →</div>' +
        '</button>';
    }).join('');
  }

  // ───────────────────────── v1.3: 제형 기술 백과 · 9단계 논쟁 · 검증 저널 ─────────────────────────
  function levelBadgeHtml(level) {
    var lv = DEBATE_LEVELS[level] || EVIDENCE[level] || { label: level, icon: '', desc: '' };
    return '<span class="fc-badge lv-' + esc(level) + '" title="' + esc(lv.desc || '') + '">' + esc(lv.icon || '') + ' ' + esc(lv.label || level) + '</span>';
  }
  var FORM_CAT_CLS = { '경구': 'oral', '피부': 'skin', '공통': 'common' };

  function filteredFormulations() {
    var q = state.formQuery.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return FORMULATIONS.filter(function (f) {
      if (state.formCat !== 'all' && f.category !== state.formCat) return false;
      if (!tokens.length) return true;
      var hay = [f.name, f.nameEn, f.category, f.summary, f.mechanism, f.delivery.headline, f.delivery.text]
        .concat(f.limitations || []).concat(f.marketing || [])
        .concat((f.suitable || []).map(function (s) { var ing = ING_BY_ID[s.ingredientId]; return (ing ? ing.name + ' ' + ing.nameEn + ' ' : '') + s.note; }))
        .join(' ').toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }

  function formulationCardHtml(f) {
    var suit = (f.suitable || []).map(function (s) {
      var ing = ING_BY_ID[s.ingredientId];
      if (!ing) return '';
      return '<button type="button" class="form-ing-btn" data-open-ing="' + esc(ing.id) + '" title="' + esc(ing.nameEn) + ' 상세 모달 열기">' +
        '<b>' + esc(ing.name.split(' (')[0]) + ' ↗</b><small>' + esc(s.note) + '</small></button>';
    }).join('');
    return '<article class="form-card" id="form-' + esc(f.id) + '" data-form-card="' + esc(f.id) + '" data-cat="' + esc(f.category) + '">' +
      '<div class="form-head">' +
        '<div class="form-num">' + ('0' + f.num).slice(-2) + '</div>' +
        '<div class="form-title-wrap"><h3>' + esc(f.name) + ' <small>' + esc(f.nameEn) + '</small></h3>' +
        '<div class="form-meta"><span class="form-cat-badge ' + esc(FORM_CAT_CLS[f.category] || 'common') + '">' + esc(f.category) + '</span>' +
        '<span class="form-meta-note">실제 전달 개선 근거</span></div></div>' +
        levelBadgeHtml(f.delivery.level) +
      '</div>' +
      '<p class="form-summary">' + esc(f.summary) + '</p>' +
      '<div class="fc-sec"><h4>⚙️ 작동 원리</h4><p>' + esc(f.mechanism) + '</p></div>' +
      '<div class="form-delivery"><div class="form-delivery-head"><span class="form-delivery-k">실제 체내·피부 전달 개선 여부</span><b>' + esc(f.delivery.headline) + '</b></div>' +
      '<p>' + esc(f.delivery.text) + '</p></div>' +
      '<div class="fc-sec"><h4>🎯 적합한 성분 <small class="form-hint">(클릭하면 성분 상세 모달)</small></h4><div class="form-suit">' + (suit || '<span class="form-hint">연결된 성분 없음</span>') + '</div></div>' +
      '<div class="fc-two"><div class="fc-sec"><h4>⚠️ 한계</h4><ul>' + (f.limitations || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="fc-sec"><h4>📢 마케팅 과장 주의점</h4><ul>' + (f.marketing || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="fc-src"><b>공식 출처</b> ' + (f.sources || []).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>'; }).join('') + '</div>' +
      '</article>';
  }

  function renderFormulations() {
    var legend = $('#form-level-legend');
    if (legend && !legend.innerHTML) {
      legend.innerHTML = Object.keys(DEBATE_LEVELS).map(function (k) {
        return '<span class="fc-badge lv-' + esc(k) + '" title="' + esc(DEBATE_LEVELS[k].desc) + '">' + esc(DEBATE_LEVELS[k].icon) + ' ' + esc(DEBATE_LEVELS[k].label) + ' <small>' + esc(DEBATE_LEVELS[k].desc) + '</small></span>';
      }).join('');
    }
    var cats = $('#form-cats');
    if (cats) {
      cats.innerHTML = FORM_CATS.map(function (c) {
        var n = c.id === 'all' ? FORMULATIONS.length : FORMULATIONS.filter(function (f) { return f.category === c.id; }).length;
        return '<button type="button" class="chip' + (state.formCat === c.id ? ' active' : '') + '" data-form-cat="' + esc(c.id) + '">' + esc(c.label) + '<span class="n">' + n + '</span></button>';
      }).join('');
    }
    var list = filteredFormulations();
    var count = $('#form-count');
    if (count) count.textContent = '제형 기술 ' + FORMULATIONS.length + '종 · ' + list.length + '종 표시';
    var grid = $('#form-grid');
    if (grid) grid.innerHTML = list.length ? list.map(formulationCardHtml).join('') : '';
    var empty = $('#form-empty');
    if (empty) empty.hidden = list.length > 0;
  }

  function filteredDebates() {
    var q = state.debateQuery.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return DEBATES.filter(function (d) {
      if (state.debateField !== 'all' && d.field !== state.debateField) return false;
      if (state.debateLevel !== 'all' && d.level !== state.debateLevel) return false;
      if (!tokens.length) return true;
      var ingNames = (d.ingredientIds || []).map(function (id) { var i = ING_BY_ID[id]; return i ? i.name + ' ' + i.nameEn : ''; }).join(' ');
      var hay = [d.title, d.background, d.conclusion, d.mechanism, d.pro, d.con, d.humanTrials, d.preclinical, d.fieldLabel, d.levelLabel, ingNames]
        .concat(d.checklist || [])
        .concat((d.subDebates || []).map(function (s) { return s.title + ' ' + s.summary + ' ' + s.verdict; }))
        .join(' ').toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }

  function debateCardHtml(d) {
    var open = !!state.debateOpen[d.id];
    var ingChips = (d.ingredientIds || []).map(function (id) {
      var ing = ING_BY_ID[id];
      if (!ing) return '';
      return '<button type="button" class="deb-ing-btn" data-open-ing="' + esc(ing.id) + '">' + esc(ing.name.split(' (')[0]) + ' ↗</button>';
    }).join('');
    var steps = DEBATE_STEPS.map(function (st) {
      var body;
      if (st.key === 'level') {
        var lv = DEBATE_LEVELS[d.level] || {};
        body = '<p class="deb-level-line">' + levelBadgeHtml(d.level) + '<span>' + esc(lv.desc || '') + '</span></p>';
      } else if (st.key === 'checklist') {
        body = '<ul>' + (d.checklist || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      } else {
        body = '<p>' + esc(d[st.key] || '') + '</p>';
      }
      return '<li class="deb-step" data-step="' + st.n + '"><div class="deb-step-head"><span class="deb-step-n">' + st.n + '</span><b>' + esc(st.icon) + ' ' + esc(st.label) + '</b></div>' + body + '</li>';
    }).join('');
    var sub = '';
    if (d.subDebates && d.subDebates.length) {
      sub = '<div class="deb-sub6"><h4>🔎 ' + d.subDebates.length + '개 세부 논쟁</h4><div class="deb-sub6-grid">' +
        d.subDebates.map(function (s) {
          return '<div class="deb-sub6-item"><b>' + esc(s.title) + '</b><p>' + esc(s.summary) + '</p><span class="deb-sub6-verdict">' + esc(s.verdict) + '</span></div>';
        }).join('') + '</div></div>';
    }
    var fieldBadge = '<span class="deb-field-badge ' + esc(d.field) + '">' + esc((DEBATE_FIELDS[d.field] || {}).icon || '') + ' ' + esc(d.fieldLabel || d.field) + '</span>';
    return '<article class="deb-card' + (open ? ' open' : '') + '" id="deb-' + esc(d.id) + '" data-deb-card="' + esc(d.id) + '" data-field="' + esc(d.field) + '" data-level="' + esc(d.level) + '">' +
      '<button type="button" class="deb-head" data-deb-toggle="' + esc(d.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="deb-body-' + esc(d.id) + '">' +
        '<span class="deb-num">' + ('0' + d.num).slice(-2) + '</span>' +
        '<span class="deb-title-wrap">' +
          '<span class="deb-badges">' + fieldBadge + levelBadgeHtml(d.level) + '<span class="deb-step-count">9단계 표준 포맷</span></span>' +
          '<strong class="deb-title">' + esc(d.title) + '</strong>' +
        '</span>' +
        '<span class="deb-toggle">' + (open ? '접기 ▴' : '9단계 보기 ▾') + '</span>' +
      '</button>' +
      '<div class="deb-body" id="deb-body-' + esc(d.id) + '"' + (open ? '' : ' hidden') + '>' +
        '<ol class="deb-steps">' + steps + '</ol>' + sub +
        '<div class="deb-foot">' + (ingChips ? '<div class="deb-ings"><span>관련 성분 상세 보기</span>' + ingChips + '</div>' : '') +
        '<div class="fc-src"><b>공식 출처</b> ' + (d.sources || []).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>'; }).join('') + '</div></div>' +
      '</div>' +
      '</article>';
  }

  function renderDebates() {
    var fields = $('#debate-fields');
    if (fields) {
      var nAll = DEBATES.length;
      var nCos = DEBATES.filter(function (d) { return d.field === 'cosmetic'; }).length;
      var nSup = DEBATES.filter(function (d) { return d.field === 'supplement'; }).length;
      fields.innerHTML = '<button type="button" class="chip' + (state.debateField === 'all' ? ' active' : '') + '" data-deb-field="all">전체<span class="n">' + nAll + '</span></button>' +
        '<button type="button" class="chip' + (state.debateField === 'cosmetic' ? ' active' : '') + '" data-deb-field="cosmetic">' + esc(DEBATE_FIELDS.cosmetic.icon) + ' ' + esc(DEBATE_FIELDS.cosmetic.label) + '<span class="n">' + nCos + '</span></button>' +
        '<button type="button" class="chip' + (state.debateField === 'supplement' ? ' active' : '') + '" data-deb-field="supplement">' + esc(DEBATE_FIELDS.supplement.icon) + ' ' + esc(DEBATE_FIELDS.supplement.label) + '<span class="n">' + nSup + '</span></button>';
    }
    var levels = $('#debate-levels');
    if (levels) {
      var base = DEBATES.filter(function (d) { return state.debateField === 'all' || d.field === state.debateField; });
      levels.innerHTML = '<button type="button" class="chip mini' + (state.debateLevel === 'all' ? ' active' : '') + '" data-deb-level="all">전체</button>' +
        Object.keys(DEBATE_LEVELS).map(function (k) {
          var n = base.filter(function (d) { return d.level === k; }).length;
          return '<button type="button" class="chip mini' + (state.debateLevel === k ? ' active' : '') + '" data-deb-level="' + esc(k) + '">' + esc(DEBATE_LEVELS[k].icon) + ' ' + esc(DEBATE_LEVELS[k].label) + '<span class="n">' + n + '</span></button>';
        }).join('');
    }
    var list = filteredDebates();
    var count = $('#debate-count');
    if (count) count.textContent = '9단계 논쟁 ' + DEBATES.length + '건 · ' + list.length + '건 표시 · 화장품 15 · 영양제 18';
    var box = $('#debate-list');
    if (box) box.innerHTML = list.length ? list.map(debateCardHtml).join('') : '';
    var empty = $('#debate-empty');
    if (empty) empty.hidden = list.length > 0;
  }

  function journalTags() {
    var seen = {}, out = [];
    JOURNAL.forEach(function (a) { (a.tags || []).forEach(function (t) { if (!seen[t]) { seen[t] = 1; out.push(t); } }); });
    return out;
  }

  function filteredJournal() {
    return JOURNAL.filter(function (a) {
      if (state.journalTag !== 'all' && (a.tags || []).indexOf(state.journalTag) < 0) return false;
      return true;
    });
  }

  function journalCardHtml(a) {
    var sci = (a.science || []).map(function (s) { return '<div class="jn-sci-item"><h5>' + esc(s.heading) + '</h5><p>' + esc(s.text) + '</p></div>'; }).join('');
    var traps = (a.adTraps || []).map(function (t) { return '<div class="fc-claim"><div class="fc-quote">' + esc(t.quote) + '</div><p>' + esc(t.why) + '</p></div>'; }).join('');
    var tags = (a.tags || []).map(function (t) { return '<button type="button" class="jn-tag' + (state.journalTag === t ? ' active' : '') + '" data-journal-tag="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('');
    return '<article class="journal-card" id="journal-' + esc(a.id) + '" data-journal-card="' + esc(a.id) + '">' +
      '<div class="jn-head"><div class="fc-num">' + ('0' + a.num).slice(-2) + '</div>' +
        '<div class="jn-title-wrap"><h3>' + esc(a.title) + '</h3>' +
          '<div class="jn-meta"><span class="jn-verdict-badge">⚖️ ' + esc(a.verdictBadge) + '</span>' + levelBadgeHtml(a.level) + '<span class="jn-date">📅 발행 ' + esc(a.publishedAt) + '</span></div></div></div>' +
      '<div class="jn-myth"><span class="jn-myth-k">❌ 흔한 오해·광고 문구</span><q>' + esc(a.myth) + '</q></div>' +
      '<div class="jn-conclusion"><span class="jn-conc-k">✅ 한눈에 결론</span><p>' + esc(a.conclusion) + '</p></div>' +
      '<div class="fc-sec"><h4>🔬 핵심 과학 설명</h4><div class="jn-sci">' + sci + '</div></div>' +
      '<div class="fc-sec"><h4>📢 실제 광고 함정 예시</h4><div class="fc-claims">' + traps + '</div></div>' +
      '<div class="fc-sec"><h4>🧾 소비자 체크리스트</h4><ul class="jn-check">' + (a.checklist || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="fc-src"><b>공식 출처</b> ' + (a.sources || []).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>'; }).join('') + '</div>' +
      '<div class="jn-tags">' + tags + '</div>' +
      '</article>';
  }

  function renderJournal() {
    var note = $('#journal-note');
    if (note) {
      note.innerHTML = '<b>ℹ️ 정적 근거 리뷰 안내</b><p>' + esc((D.meta && D.meta.journalNote) || '편집자가 공식 기관·동료심사 문헌을 직접 검토해 작성한 정적(static) 근거 리뷰입니다. 방문자 브라우저에서 AI(제미나이)를 호출하지 않으며(호출 0회), 서버 저장도 없습니다.') + '</p>';
    }
    var tagBox = $('#journal-tags');
    if (tagBox) {
      var tags = journalTags();
      var tCount = {};
      JOURNAL.forEach(function (a) { (a.tags || []).forEach(function (t) { tCount[t] = (tCount[t] || 0) + 1; }); });
      var barTags = tags.filter(function (t) { return tCount[t] >= 2; });
      if (state.journalTag !== 'all' && barTags.indexOf(state.journalTag) < 0) barTags = [state.journalTag].concat(barTags);
      tagBox.innerHTML = '<button type="button" class="chip mini' + (state.journalTag === 'all' ? ' active' : '') + '" data-journal-tag="all">전체<span class="n">' + JOURNAL.length + '</span></button>' +
        barTags.map(function (t) {
          return '<button type="button" class="chip mini' + (state.journalTag === t ? ' active' : '') + '" data-journal-tag="' + esc(t) + '">#' + esc(t) + '<span class="n">' + tCount[t] + '</span></button>';
        }).join('') +
        '<span class="jn-filter-hint">글 안의 태그를 누르면 해당 주제만 모아 볼 수 있어요</span>';
    }
    var list = filteredJournal();
    var count = $('#journal-count');
    if (count) count.textContent = '검증 저널 ' + JOURNAL.length + '편 · ' + list.length + '편 표시 · 발행일 2026-12-20';
    var grid = $('#journal-grid');
    if (grid) grid.innerHTML = list.length ? list.map(journalCardHtml).join('') : '';
    var empty = $('#journal-empty');
    if (empty) empty.hidden = list.length > 0;
  }

  function debateBlockHtml(ing) {
    var list = DEBATES.filter(function (d) { return (d.ingredientIds || []).indexOf(ing.id) >= 0; });
    if (!list.length) return '';
    return '<div class="m-block m-debate" id="modal-debates">' +
      '<h4>⚖️ 관련 9단계 과학 논쟁 (' + list.length + ')</h4>' +
      '<div class="m-deb-list">' + list.map(function (d) {
        return '<button type="button" class="m-deb-btn" data-goto-debate="' + esc(d.id) + '">' +
          '<span class="m-deb-badges">' + levelBadgeHtml(d.level) + '</span>' +
          '<span class="m-deb-title">' + esc(d.title) + '</span>' +
          '<span class="m-deb-go">관련 9단계 과학 논쟁 보기 →</span></button>';
      }).join('') + '</div></div>';
  }

  // ───────────────────────── 모달 ─────────────────────────
  function srcLinks(list) {
    return (list || []).map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>';
    }).join('');
  }

  function fcBadgeHtml(level) {
    var lv = EVIDENCE[level] || { label: level, icon: '', desc: '' };
    return '<span class="fc-badge lv-' + esc(level) + '" title="' + esc(lv.desc || '') + '">' + esc(lv.icon || '') + ' ' + esc(lv.label || level) + '</span>';
  }

  function fcBlockHtml(ing) {
    var fc = ing.factCheck || {};
    var deep = fc.deepId ? FC_BY_ID[fc.deepId] : null;
    var html = '<div class="m-block m-fc" id="modal-fc">' +
      '<h4>🔬 진짜 효과 있을까? ' + fcBadgeHtml(fc.level) + '</h4>' +
      '<p class="m-fc-tip"><b>제형·흡수 핵심 팁</b> ' + esc(fc.tip || '') + '</p>';
    if (deep) {
      html += '<p class="m-fc-verdict">' + esc(deep.verdict) + '</p>' +
        '<div class="fc-metrics">' + deep.absorption.metrics.map(function (m) { return '<div class="fc-metric"><span>' + esc(m.label) + '</span><b>' + esc(m.value) + '</b></div>'; }).join('') + '</div>' +
        '<div class="table-scroll"><table class="fc-table small"><thead><tr><th>제형/방법</th><th>흡수·작용 특징</th><th>근거</th></tr></thead><tbody>' +
        deep.formulations.map(function (f) { return '<tr><td class="name">' + esc(f.name) + '</td><td>' + esc(f.absorption) + '</td><td><span class="fc-evi">' + esc(f.evidence) + '</span></td></tr>'; }).join('') +
        '</tbody></table></div>' +
        '<div class="fc-claims">' + deep.claims.map(function (c) {
          return '<div class="fc-claim"><div class="fc-quote">' + esc(c.quote) + ' <span class="fc-verdict-tag">' + esc(c.verdict) + '</span></div><p>' + esc(c.analysis) + '</p></div>';
        }).join('') + '</div>' +
        '<div class="m-fc-deep-src">심층 출처: ' + srcLinks(deep.sources) + '</div>' +
        '<button type="button" class="btn tiny ghost" data-goto-fc="' + esc(deep.id) + '">🔬 ‘진짜 효과 있을까?’ 탭에서 전체 카드 보기 →</button>';
    }
    html += '</div>';
    return html;
  }

  // ───────────────────────── v1.4: 영양소 안전 가이드 박스 ─────────────────────────
  function nutrientSafetyHtml(n) {
    var ulBlock;
    if (n.ul == null) {
      ulBlock = '<div class="safety-ul-main none">UL 미설정</div>' +
        '<div class="safety-sub">' + esc(n.ulReason || '') + '</div>';
    } else if (n.ulIsReference) {
      ulBlock = '<div class="safety-ul-main ref">참고 경고선 ' + amountText(n.ul, n) + ' <span class="ul-tag ref">공식 UL 아님</span></div>' +
        '<div class="safety-sub">' + esc(n.ulReason || '') + '</div>' +
        '<div class="safety-sub"><b>적용 기준</b> ' + esc(n.ulBasis || '') + '</div>';
    } else {
      var main = n.ulSex ? ('남 ' + amountText(n.ulSex.m, n) + ' · 여 ' + amountText(n.ulSex.f, n)) : amountText(n.ul, n);
      var refNote = n.ulUs != null ? ('NIH ODS 기준 ' + amountText(n.ulUs, n)) : 'NIH ODS 동일';
      ulBlock = '<div class="safety-ul-main">' + main + ' <span class="ul-tag">🛑 상한 주의</span></div>' +
        '<div class="safety-sub"><b>KDRIs 2025</b> 기준 · ' + esc(refNote) + '</div>' +
        '<div class="safety-sub"><b>적용 대상</b> ' + esc(n.ulBasis || '') + '</div>';
    }
    var forms = (n.form_conversion || []).map(function (f) {
      return '<tr><td class="name">' + esc(f.form) + '</td><td>' + esc(f.conversion) + '</td><td>' + esc(f.note) + '</td></tr>';
    }).join('');
    var headBadge;
    if (n.ul == null) headBadge = '<span class="ul-badge none">UL 미설정</span>';
    else if (n.ulIsReference) headBadge = '<span class="ul-badge ref">공식 UL 없음 · 참고 경고선</span>';
    else headBadge = '<span class="ul-badge set">🛑 UL 있음</span>';
    return '<div class="safety-box" data-safety-nut="' + esc(n.id) + '">' +
      '<div class="safety-head"><span class="safety-title">📏 일일 권장량 · 상한선(UL) · 부족/과다 가이드</span>' + headBadge + '</div>' +
      '<div class="safety-grid">' +
        '<div class="safety-cell rda"><div class="safety-lbl">🥗 일일 권장량 (RDA/AI)</div>' +
          '<div class="safety-line"><b>🇰🇷 KR</b> ' + esc(n.rda_ai.kr) + '</div>' +
          '<div class="safety-line"><b>🇺🇸 US</b> ' + esc(n.rda_ai.us) + '</div>' +
          '<div class="safety-line preg"><b>🤰 임신·수유</b> ' + esc(n.rda_ai.pregnancy) + '</div>' +
        '</div>' +
        '<div class="safety-cell ul"><div class="safety-lbl">🛑 상한섭취량 (UL)</div>' + ulBlock + '</div>' +
        '<div class="safety-cell def"><div class="safety-lbl">📉 부족하면?</div><p>' + esc(n.deficiency) + '</p></div>' +
        '<div class="safety-cell exc"><div class="safety-lbl">☠️ 상한 넘으면? · 과다 복용 시</div><p>' + esc(n.excess_toxicity) + '</p></div>' +
      '</div>' +
      '<div class="safety-forms"><div class="safety-lbl">🧪 형태별 환산 · 차이</div>' +
        '<div class="table-scroll"><table class="safety-table"><thead><tr><th>형태</th><th>환산 · 기준</th><th>주의 · 메모</th></tr></thead><tbody>' + forms + '</tbody></table></div>' +
      '</div>' +
      '<div class="safety-foot"><div class="safety-src"><b>공식 출처</b> ' + srcLinks(n.sources) + '</div>' +
      (n.id === 'vitamin_a' ? '<button type="button" class="btn tiny ghost" data-open-nut="beta_carotene">🥕 베타카로틴 가이드 보기 →</button>' : '') +
      '</div>' +
      '</div>';
  }

  function openNutrientModal(id) {
    var n = NUT_BY_ID[id];
    if (!n) return;
    var html = '<div class="m-top"><span class="cat-badge major supp">📏 영양소 기준 가이드</span>' +
      (n.guideOnly ? '<span class="mini-badge guide">가이드 전용</span>' : '') +
      (ulFor(n) != null ? '<span class="mini-badge ul">UL 있음</span>' : '') +
      ((n.form_conversion || []).length > 1 ? '<span class="mini-badge form">형태별 환산</span>' : '') + '</div>' +
      '<h3 class="m-name" id="modal-title">' + esc(n.name) + '</h3>' +
      '<div class="m-en">단위: ' + esc(n.unit) + (n.iuFactor ? ' · 1 ' + esc(n.unit) + ' = ' + n.iuFactor + ' IU' : '') + ' · 기준: 2025 KDRIs · NIH ODS · EFSA</div>' +
      (n.cardWarning ? '<p class="m-summary nut-warn-inline">⚠️ ' + esc(n.cardWarning) + '</p>' : '') +
      nutrientSafetyHtml(n) +
      '<div class="m-block"><h4>🥗 대표 식품</h4><div class="m-chips">' + (n.foods || []).map(function (f) { return '<span class="m-chip">' + esc(f) + '</span>'; }).join('') + '</div></div>' +
      (n.supplementIds && n.supplementIds.length ? '<div class="m-block"><h4>💊 관련 보충제 성분</h4><div class="m-chips">' + n.supplementIds.map(function (sid) {
        var si = ING_BY_ID[sid];
        return si ? '<button type="button" class="supp-link" data-open-ing="' + esc(sid) + '">💊 ' + esc(si.name) + ' 상세 모달 →</button>' : '';
      }).join('') + '</div></div>' : '') +
      '<div class="m-reviewed">최종 검토일 ' + esc(D.meta.reviewed) + ' · 공식 자료(KDRIs 2025 · NIH ODS · EFSA) 기반 정리이며 진단·처방을 대체하지 않습니다.</div>';
    $('#modal-body').innerHTML = html;
    var modal = $('#modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
  }

  function openModal(id) {
    var ing = ING_BY_ID[id];
    if (!ing) return;
    var rel = (D.interactionIndex[id] || []).map(function (rid) { return RULE_BY_ID[rid]; }).filter(Boolean)
      .sort(function (a, b) { return SEV[a.severity].order - SEV[b.severity].order; });

    var catBadges = ing.categories.map(function (c, idx) {
      var cls = idx === 0 ? 'cat-badge major ' + esc(c) : 'cat-badge cross';
      return '<span class="' + cls + '">' + (idx === 0 ? '' : '↔ ') + esc(idx === 0 ? (MAJOR_LABEL[c] || '') : (MAJOR_SHORT[c] || '')) + '</span>';
    }).join('');
    var subBadges = (ing.subCategories || []).map(function (s) { return '<span class="cat-badge subc">' + esc(SUB_LABEL[s] || '') + '</span>'; }).join('');
    var tagBadges = ing.tags.map(function (t) { return '<span class="enc-tag ' + tagClass(t) + '">' + esc(t) + '</span>'; }).join('');
    var ingCrossShorts = ing.categories.filter(function (c) { return c !== ing.mainCategory; }).map(function (c) { return MAJOR_SHORT[c]; });
    var ingShowType = TYPE_LABEL[ing.type] !== MAJOR_SHORT[ing.mainCategory] && ingCrossShorts.indexOf(TYPE_LABEL[ing.type]) < 0;
    var ingNut = (ing.nutrients && ing.nutrients.length) ? NUT_BY_ID[ing.nutrients[0].nutrient] : null;
    var safetyBadges = ingNut ? ((ulFor(ingNut) != null ? '<span class="mini-badge ul">UL 있음</span>' : '') + ((ingNut.form_conversion || []).length > 1 ? '<span class="mini-badge form">형태별 환산</span>' : '')) : '';
    var html = '<div class="m-top">' + catBadges + subBadges + (ingShowType ? '<span class="enc-tag">' + esc(TYPE_LABEL[ing.type]) + '</span>' : '') + tagBadges + safetyBadges + '</div>' +
      '<h3 class="m-name" id="modal-title">' + esc(ing.name) + '</h3>' +
      '<div class="m-en">' + esc(ing.nameEn) + '</div>' +
      (ing.aliases && ing.aliases.length ? '<div class="m-aliases">다른 이름: ' + esc(ing.aliases.join(' · ')) + '</div>' : '') +
      '<p class="m-summary">' + esc(ing.summary) + '</p>';

    html += fcBlockHtml(ing);
    if (ingNut) {
      html += '<div class="m-block m-safety" id="modal-safety">' + nutrientSafetyHtml(ingNut) + '</div>';
    }
    html += debateBlockHtml(ing);

    if (ing.retinoidInfo) {
      var r = ing.retinoidInfo;
      html += '<div class="m-block"><h4>🔬 레티노이드 비교 정보</h4><div class="m-grid">' +
        '<div class="m-kv"><b>강도</b>' + esc(r.strength) + '</div>' +
        '<div class="m-kv"><b>전환 단계</b>' + esc(r.conversion) + '</div>' +
        '<div class="m-kv"><b>낮 / 밤</b>' + esc(r.dayUse) + '</div>' +
        '<div class="m-kv"><b>광안정성</b>' + esc(r.photoStable) + '</div>' +
        '<div class="m-kv"><b>자극도</b>' + esc(r.irritancy) + '</div>' +
        '<div class="m-kv"><b>구분</b>' + esc(r.otc) + '</div>' +
        '</div></div>';
    }

    html += '<div class="m-block"><h4>✨ 효능 · 작용</h4><ul>' + ing.benefits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="m-block"><h4>⏰ 복용 · 도포 시간 & 방법</h4><p>' + esc(ing.howTo) + '</p></div>';
    html += '<div class="m-block"><h4>⚠️ 주의 (낮/밤 · 임신 · 병용)</h4><p>' + esc(ing.caution) + '</p></div>';

    if (ing.nutrients && ing.nutrients.length) {
      html += '<div class="m-block"><h4>📦 영양소 함량 옵션</h4><div class="m-chips">' +
        ing.nutrients[0].options.map(function (o) { return '<span class="m-chip">' + esc(o.label) + '</span>'; }).join('') + '</div></div>';
    }

    var cypParts = [];
    [['inhibitor', '억제 Inhibitor', 'crit'], ['inducer', '유도 Inducer', 'warn'], ['substrate', '기질 Substrate', 'good']].forEach(function (p) {
      if (ing.cyp && ing.cyp[p[0]] && ing.cyp[p[0]].length) {
        cypParts.push(ing.cyp[p[0]].map(function (e) { return '<span class="m-chip ' + p[2] + '">' + p[1] + ': ' + esc(e) + '</span>'; }).join(''));
      }
    });
    if (cypParts.length) {
      html += '<div class="m-block"><h4>🧬 CYP450 · P-gp 효소 역할</h4><div class="m-chips">' + cypParts.join('') + '</div></div>';
    }

    html += '<div class="m-block"><h4>💥 주요 부작용</h4><div class="m-chips">' + ing.sideEffects.map(function (s) { return '<span class="m-chip">' + esc(s) + '</span>'; }).join('') + '</div></div>';

    if (rel.length) {
      html += '<div class="m-block"><h4>🔗 관련 상호작용 · 주의 조합 (' + rel.length + ')</h4><div class="m-rel">' +
        rel.map(function (r) {
          var otherId = r.a === id ? r.b : r.a;
          var other = ING_BY_ID[otherId];
          var otherName = other ? other.name.split(' (')[0] : otherId;
          var cls = r.severity === 'critical' ? 'crit' : r.severity === 'spacing' ? 'warn' : r.severity === 'consult' ? 'caution' : 'good';
          return '<div class="m-rel-item"><span class="sev-emoji">' + SEV[r.severity].emoji + '</span><div><b>' + esc(otherName) + '</b> <span class="m-chip ' + cls + '" style="margin-left:4px">' + SEV[r.severity].label + '</span>' +
            '<small>' + esc(r.advice) + '</small></div></div>';
        }).join('') + '</div></div>';
    }

    html += '<div class="m-block"><h4>📎 공식 출처</h4><div class="m-sources">' + srcLinks(ing.sources) + '</div></div>' +
      '<div class="m-reviewed">최종 검토일 ' + esc(ing.reviewed) + ' · 공식 자료 기반 정리이며 진단·처방을 대체하지 않습니다. 복용 중인 약이 있다면 의사·약사에게 확인하세요.</div>' +
      '<div class="m-actions">' +
      '<button type="button" class="btn primary" data-modal-add="' + esc(id) + '">+ 내 루틴에 담기</button>' +
      '<button type="button" class="btn ghost" data-modal-wish="' + esc(id) + '">☆ 위시리스트에 담기</button>' +
      '</div>';

    $('#modal-body').innerHTML = html;
    var modal = $('#modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
  }
  function closeModal() {
    $('#modal').hidden = true;
    document.body.style.overflow = '';
    $('#modal-body').innerHTML = '';
  }

  // ───────────────────────── 탭 전환 ─────────────────────────
  function setTab(name, updateHash) {
    if (['schedule', 'interactions', 'nutrition', 'encyclopedia', 'factcheck', 'formulations', 'debates', 'journal'].indexOf(name) < 0) name = 'schedule';
    state.tab = name;
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'tab-' + name); });
    if (updateHash !== false) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* noop */ }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ───────────────────────── 예시·백업·초기화 ─────────────────────────
  function loadExample(force) {
    if (!force && state.routine.length) {
      var ok = window.confirm('예시 루틴으로 덮어쓸까요? 지금 담은 루틴과 위시리스트는 사라져요.');
      if (!ok) return;
    }
    state.routine = D.exampleRoutine.map(function (e) {
      var ing = ING_BY_ID[e.ingredientId];
      var out = { uid: uid(), id: e.ingredientId };
      if (ing && ing.nutrients && ing.nutrients.length) out.value = e.nutrientValue != null ? e.nutrientValue : ing.nutrients[0].default;
      return out;
    }).filter(function (e) { return !!ING_BY_ID[e.id]; });
    state.wishlist = D.exampleWishlist.map(function (e) {
      var ing = ING_BY_ID[e.ingredientId];
      var out = { uid: uid(), id: e.ingredientId };
      if (ing && ing.nutrients && ing.nutrients.length) out.value = e.nutrientValue != null ? e.nutrientValue : ing.nutrients[0].default;
      return out;
    }).filter(function (e) { return !!ING_BY_ID[e.id]; });
    state.wishlistSim = true;
    state.includeWishlist = true;
    persist(); renderAll();
    toast('예시 루틴과 위시리스트를 불러왔어요');
  }

  function doBackup() {
    var payload = {
      app: 'label-lab', version: D.meta.version, exportedAt: new Date().toISOString(),
      data: {
        routine: state.routine, wishlist: state.wishlist, ref: state.ref, sex: state.sex,
        includeWishlist: state.includeWishlist, wishlistSim: state.wishlistSim
      }
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var now = new Date();
    var stamp = '' + now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    var a = document.createElement('a');
    a.href = url; a.download = 'label-lab-backup-' + stamp + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('JSON 백업 파일을 만들었어요 (다운로드 폴더 확인)');
  }

  function doRestore(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(String(reader.result));
        var d = obj && obj.data ? obj.data : obj;
        if (!d || !Array.isArray(d.routine) || !Array.isArray(d.wishlist)) throw new Error('bad format');
        var okRoutine = d.routine.map(cleanEntry).filter(Boolean);
        var okWish = d.wishlist.map(cleanEntry).filter(function (e) { return e && !e.custom; });
        state.routine = okRoutine; state.wishlist = okWish;
        if (d.ref === 'kr' || d.ref === 'us') state.ref = d.ref;
        if (d.sex === 'f' || d.sex === 'm') state.sex = d.sex;
        if (typeof d.includeWishlist === 'boolean') state.includeWishlist = d.includeWishlist;
        if (typeof d.wishlistSim === 'boolean') state.wishlistSim = d.wishlistSim;
        persist(); renderAll();
        toast('복원 완료 · 루틴 ' + okRoutine.length + '개 · 위시리스트 ' + okWish.length + '개');
      } catch (err) {
        toast('복원 실패: 올바른 라벨 랩 JSON 백업 파일이 아니에요');
      }
      $('#file-restore').value = '';
    };
    reader.readAsText(file);
  }

  function doReset() {
    if (!window.confirm('내 루틴과 위시리스트를 모두 비울까요? 되돌릴 수 없어요.')) return;
    state.routine = []; state.wishlist = [];
    persist(); renderAll();
    renderProductResult(null);
    toast('모든 기록을 초기화했어요');
  }

  // ───────────────────────── 이벤트 바인딩 ─────────────────────────
  function showSuggest(inputEl, suggestEl, list, addedSet, allowCustom) {
    var q = inputEl.value;
    if (!q.trim()) { suggestEl.hidden = true; suggestEl.innerHTML = ''; return; }
    suggestEl.innerHTML = suggestHtml(list, addedSet, q, allowCustom);
    suggestEl.hidden = false;
  }
  function hideSuggest(suggestEl) { suggestEl.hidden = true; suggestEl.innerHTML = ''; }

  function bindEvents() {
    // 탭
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    });

    // 스케줄 검색
    var schedInput = $('#sched-search'), schedSug = $('#sched-suggest');
    function refreshSchedSuggest() {
      var added = new Set();
      state.routine.forEach(function (e) { if (e.id) added.add(e.id); });
      showSuggest(schedInput, schedSug, searchIngredients(schedInput.value), added, true);
    }
    schedInput.addEventListener('input', refreshSchedSuggest);
    schedInput.addEventListener('focus', refreshSchedSuggest);
    schedInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !schedSug.hidden) {
        var first = schedSug.querySelector('.suggest-item');
        if (first) { e.preventDefault(); first.click(); }
      } else if (e.key === 'Escape') { hideSuggest(schedSug); }
    });
    schedSug.addEventListener('click', function (e) {
      var b = e.target.closest('.suggest-item'); if (!b) return;
      if (b.hasAttribute('data-add-id')) {
        addRoutine(b.getAttribute('data-add-id'));
      } else if (b.hasAttribute('data-add-custom')) {
        addCustomRoutine(b.getAttribute('data-add-custom'));
      }
      schedInput.value = ''; hideSuggest(schedSug);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.add-card') && !e.target.closest('.wishlist-card')) { hideSuggest(schedSug); hideSuggest($('#wish-suggest')); }
    });

    // 위시 검색
    var wishInput = $('#wish-search'), wishSug = $('#wish-suggest');
    function refreshWishSuggest() {
      var added = new Set();
      state.wishlist.forEach(function (e) { added.add(e.id); });
      showSuggest(wishInput, wishSug, searchIngredients(wishInput.value), added, false);
    }
    wishInput.addEventListener('input', refreshWishSuggest);
    wishInput.addEventListener('focus', refreshWishSuggest);
    wishInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !wishSug.hidden) {
        var first = wishSug.querySelector('.suggest-item');
        if (first) { e.preventDefault(); first.click(); }
      } else if (e.key === 'Escape') { hideSuggest(wishSug); }
    });
    wishSug.addEventListener('click', function (e) {
      var b = e.target.closest('.suggest-item'); if (!b) return;
      if (b.hasAttribute('data-add-id')) addWish(b.getAttribute('data-add-id'));
      wishInput.value = ''; hideSuggest(wishSug);
    });

    // 스케줄 quick chips
    $('#sched-quick').addEventListener('click', function (e) {
      var b = e.target.closest('[data-quick-routine]'); if (!b) return;
      var id = b.getAttribute('data-quick-routine');
      if (state.routine.some(function (x) { return x.id === id; })) { removeRoutine(state.routine.filter(function (x) { return x.id === id; })[0].uid); }
      else addRoutine(id);
    });
    $('#wish-quick').addEventListener('click', function (e) {
      var b = e.target.closest('[data-quick-wish]'); if (!b) return;
      var id = b.getAttribute('data-quick-wish');
      if (state.wishlist.some(function (x) { return x.id === id; })) { removeWish(state.wishlist.filter(function (x) { return x.id === id; })[0].uid); }
      else addWish(id);
    });

    // 루틴 리스트 이벤트
    $('#routine-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-remove-routine]'); if (b) removeRoutine(b.getAttribute('data-remove-routine'));
    });
    $('#routine-list').addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-dose-uid')) {
        var uidv = t.getAttribute('data-dose-uid');
        state.routine.forEach(function (en) { if (en.uid === uidv) en.value = Number(t.value); });
        persist(); renderAll();
      } else if (t.hasAttribute('data-custom-slot-uid')) {
        var u2 = t.getAttribute('data-custom-slot-uid');
        state.routine.forEach(function (en) { if (en.uid === u2) en.slot = t.value; });
        persist(); renderAll();
      }
    });

    // 위시 리스트 이벤트
    $('#wishlist-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-remove-wish]'); if (b) removeWish(b.getAttribute('data-remove-wish'));
    });
    $('#wishlist-list').addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-dose-uid')) {
        var uidv = t.getAttribute('data-dose-uid');
        state.wishlist.forEach(function (en) { if (en.uid === uidv) en.value = Number(t.value); });
        persist(); renderAll();
      }
    });

    // 상단 버튼
    $('#btn-example').addEventListener('click', function () { loadExample(false); });
    $('#btn-backup').addEventListener('click', doBackup);
    $('#file-restore').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) doRestore(e.target.files[0]);
    });
    $('#btn-reset').addEventListener('click', doReset);

    // 상호작용 탭
    $('#include-wishlist').addEventListener('change', function (e) {
      state.includeWishlist = e.target.checked; persist(); renderInteractions(); renderCYP(); renderTimeline();
    });
    $('#interaction-list').addEventListener('click', function (e) {
      var goto = e.target.closest('[data-goto-tab]');
      if (goto) { setTab(goto.getAttribute('data-goto-tab')); return; }
      var ex = e.target.closest('[data-goto-example]');
      if (ex) { loadExample(true); setTab('schedule'); }
    });
    $('#cyp-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cyp]'); if (!b) return;
      state.cyp = b.getAttribute('data-cyp'); renderCYP();
    });

    // 영양소 탭
    $('#ref-toggle').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ref]'); if (!b) return;
      state.ref = b.getAttribute('data-ref'); persist(); renderNutrition(); renderWishlist();
    });
    $('#sex-toggle').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sex]'); if (!b) return;
      state.sex = b.getAttribute('data-sex'); persist(); renderNutrition(); renderWishlist();
    });
    $('#nut-filters').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]'); if (!b) return;
      state.nutFilter = b.getAttribute('data-filter'); renderNutrition();
    });
    $('#nutrient-bars').addEventListener('click', function (e) {
      var bn = e.target.closest('[data-open-nut]'); if (bn) { openNutrientModal(bn.getAttribute('data-open-nut')); return; }
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });
    $('#wishlist-sim').addEventListener('change', function (e) {
      state.wishlistSim = e.target.checked; persist(); renderWishlist();
    });

    // v1.2 제품 프리셋 · 라벨 파서
    var pSearch = $('#product-search');
    if (pSearch) pSearch.addEventListener('input', function (e) { state.productQuery = e.target.value; renderProducts(); });
    $('#product-quick').addEventListener('click', function (e) {
      var b = e.target.closest('[data-product-quick]'); if (!b) return;
      var p = PRODUCT_BY_ID[b.getAttribute('data-product-quick')]; if (!p) return;
      state.productQuery = p.name; $('#product-search').value = p.name; renderProducts();
      var first = $('#product-list .product-item');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('#product-list').addEventListener('click', function (e) {
      var r = e.target.closest('[data-product-routine]');
      if (r) { var pid = r.getAttribute('data-product-routine'); var pr = PRODUCT_BY_ID[pid]; if (pr) applyBatch(productToItems(pr), 'routine', { sourceName: pr.name, productId: pr.id, productName: pr.name, source: 'product' }); return; }
      var w = e.target.closest('[data-product-wish]');
      if (w) { var pid2 = w.getAttribute('data-product-wish'); var pw = PRODUCT_BY_ID[pid2]; if (pw) applyBatch(productToItems(pw), 'wishlist', { sourceName: pw.name, productId: pw.id, productName: pw.name, source: 'product' }); }
    });
    $('#product-result').addEventListener('click', function (e) {
      if (e.target.closest('[data-product-result-close]')) { renderProductResult(null); return; }
      var g = e.target.closest('[data-goto-tab]');
      if (g) setTab(g.getAttribute('data-goto-tab'));
    });
    $('#parser-run').addEventListener('click', runParser);
    $('#parser-sample').addEventListener('click', function () {
      $('#parser-text').value = '비타민 A 900mcg\n비타민 D3 2000 IU\n아연 15mg';
      runParser();
    });
    $('#parser-clear').addEventListener('click', function () {
      $('#parser-text').value = ''; state.parsed = null; renderParserResult();
    });
    $('#parser-result').addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-parse-idx') && state.parsed) {
        var idx = Number(t.getAttribute('data-parse-idx'));
        if (state.parsed.items[idx]) state.parsed.items[idx].checked = !!t.checked;
        renderParserResult();
      }
    });
    $('#parser-result').addEventListener('click', function (e) {
      var b = e.target.closest('[data-parser-add]'); if (!b) return;
      addParsedSelected(b.getAttribute('data-parser-add'));
    });

    // v1.3 진짜 효과 있을까? — 필터에 항목이 있는 근거 수준만 표시
    // v1.4 실시간 검색 + 근거 필터 + 초기화
    var fcSearchEl = $('#fc-search');
    if (fcSearchEl) fcSearchEl.addEventListener('input', function (e) { state.fcQuery = e.target.value; renderFactCheck(); });
    var fcClearEl = $('#fc-search-clear');
    if (fcClearEl) fcClearEl.addEventListener('click', function () {
      state.fcQuery = ''; if (fcSearchEl) { fcSearchEl.value = ''; fcSearchEl.focus(); }
      renderFactCheck();
    });
    $('#fc-filter').addEventListener('click', function (e) {
      var rs = e.target.closest('[data-fc-reset]');
      if (rs) {
        state.fcQuery = ''; state.fcFilter = 'all';
        if (fcSearchEl) fcSearchEl.value = '';
        renderFactCheck(); return;
      }
      var b = e.target.closest('[data-fc-filter]'); if (!b) return;
      state.fcFilter = b.getAttribute('data-fc-filter'); renderFactCheck();
    });
    $('#fc-grid').addEventListener('click', function (e) {
      var rs = e.target.closest('[data-fc-reset]');
      if (rs) {
        state.fcQuery = ''; state.fcFilter = 'all';
        if (fcSearchEl) fcSearchEl.value = '';
        renderFactCheck(); return;
      }
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });

    // v1.3 제형 기술 백과
    $('#form-search').addEventListener('input', function (e) { state.formQuery = e.target.value; renderFormulations(); });
    $('#form-cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-form-cat]'); if (!b) return;
      state.formCat = b.getAttribute('data-form-cat'); renderFormulations();
    });
    $('#form-grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });

    // v1.3 9단계 논쟁 & 검증
    $('#debate-search').addEventListener('input', function (e) { state.debateQuery = e.target.value; renderDebates(); });
    $('#debate-fields').addEventListener('click', function (e) {
      var b = e.target.closest('[data-deb-field]'); if (!b) return;
      state.debateField = b.getAttribute('data-deb-field'); renderDebates();
    });
    $('#debate-levels').addEventListener('click', function (e) {
      var b = e.target.closest('[data-deb-level]'); if (!b) return;
      state.debateLevel = b.getAttribute('data-deb-level'); renderDebates();
    });
    $('#debate-expand-all').addEventListener('click', function () {
      filteredDebates().forEach(function (d) { state.debateOpen[d.id] = true; });
      renderDebates();
    });
    $('#debate-collapse-all').addEventListener('click', function () {
      state.debateOpen = {};
      renderDebates();
    });
    $('#debate-list').addEventListener('click', function (e) {
      var tg = e.target.closest('[data-deb-toggle]');
      if (tg) {
        var id = tg.getAttribute('data-deb-toggle');
        var card = tg.closest('.deb-card');
        var body = document.getElementById('deb-body-' + id);
        var willOpen = !state.debateOpen[id];
        state.debateOpen[id] = willOpen;
        if (card) card.classList.toggle('open', willOpen);
        if (body) body.hidden = !willOpen;
        tg.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        var lbl = tg.querySelector('.deb-toggle');
        if (lbl) lbl.textContent = willOpen ? '접기 ▴' : '9단계 보기 ▾';
        return;
      }
      var ing = e.target.closest('[data-open-ing]'); if (ing) openModal(ing.getAttribute('data-open-ing'));
    });

    // v1.3 검증 저널
    $('#journal-tags').addEventListener('click', function (e) {
      var b = e.target.closest('[data-journal-tag]'); if (!b) return;
      state.journalTag = b.getAttribute('data-journal-tag'); renderJournal();
    });
    $('#journal-grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-journal-tag]'); if (!b) return;
      state.journalTag = b.getAttribute('data-journal-tag'); renderJournal();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // 성분 백과
    $('#enc-search').addEventListener('input', function (e) { state.encQuery = e.target.value; renderEnc(); });
    $('#enc-cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-enc-cat]'); if (!b) return;
      var next = b.getAttribute('data-enc-cat');
      state.encCat = next;
      state.encSub = null;
      renderEnc();
    });
    $('#enc-subs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-enc-sub]'); if (!b) return;
      var s = b.getAttribute('data-enc-sub');
      state.encSub = (!s || state.encSub === s) ? null : s;
      renderEnc();
    });
    $('#enc-tags').addEventListener('click', function (e) {
      var clear = e.target.closest('[data-enc-tag-clear]');
      if (clear) { state.encTag = null; renderEnc(); return; }
      var b = e.target.closest('[data-enc-tag]'); if (!b) return;
      var t = b.getAttribute('data-enc-tag');
      state.encTag = state.encTag === t ? null : t;
      renderEnc();
    });
    $('#enc-retinoid-btn').addEventListener('click', function () {
      state.encCat = 'retinoid'; state.encSub = null; state.encQuery = ''; state.encTag = null;
      $('#enc-search').value = '';
      renderEnc();
      var cmp = $('#retinoid-compare');
      if (cmp && !cmp.hidden) cmp.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#enc-grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });
    $('#retinoid-compare').addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });
    $('#cyp-panel').addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
    });

    // 모달
    $('#modal').addEventListener('click', function (e) {
      if (e.target.closest('[data-modal-close]')) { closeModal(); return; }
      var onut = e.target.closest('[data-open-nut]');
      if (onut) { openNutrientModal(onut.getAttribute('data-open-nut')); return; }
      var oing = e.target.closest('[data-open-ing]');
      if (oing) { openModal(oing.getAttribute('data-open-ing')); return; }
      var gfc = e.target.closest('[data-goto-fc]');
      if (gfc) {
        var fcid = gfc.getAttribute('data-goto-fc');
        closeModal(); state.fcFilter = 'all'; renderFactCheck(); setTab('factcheck');
        var card = document.getElementById('fc-' + fcid);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var gdb = e.target.closest('[data-goto-debate]');
      if (gdb) {
        var dbid = gdb.getAttribute('data-goto-debate');
        closeModal();
        state.debateField = 'all'; state.debateLevel = 'all'; state.debateQuery = '';
        var dsearch = $('#debate-search'); if (dsearch) dsearch.value = '';
        state.debateOpen = {}; state.debateOpen[dbid] = true;
        renderDebates(); setTab('debates');
        var dcard = document.getElementById('deb-' + dbid);
        if (dcard) {
          dcard.classList.add('deb-hit');
          dcard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(function () { dcard.classList.remove('deb-hit'); }, 2600);
        }
        return;
      }
      var add = e.target.closest('[data-modal-add]');
      if (add) { var id = add.getAttribute('data-modal-add'); closeModal(); addRoutine(id); setTab('schedule'); return; }
      var wish = e.target.closest('[data-modal-wish]');
      if (wish) { var wid = wish.getAttribute('data-modal-wish'); closeModal(); addWish(wid); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
    });
  }

  // ───────────────────────── 전체 렌더 & 시작 ─────────────────────────
  function syncStatic() {
    $('#disclaimer-text').textContent = D.meta.disclaimer;
    $('#footer-disclaimer').textContent = D.meta.disclaimer;
    $('#include-wishlist').checked = !!state.includeWishlist;
    $('#wishlist-sim').checked = !!state.wishlistSim;
  }

  function renderAll() {
    renderQuick();
    renderRoutineList();
    renderTimeline();
    renderInteractions();
    renderCYP();
    renderNutrition();
    renderWishlist();
    renderProducts();
    renderEnc();
    renderFactCheck();
    renderFormulations();
    renderDebates();
    renderJournal();
    syncStatic();
  }

  function init() {
    load();
    bindEvents();
    renderAll();
    var h = (location.hash || '').replace('#', '');
    setTab(['schedule', 'interactions', 'nutrition', 'encyclopedia', 'factcheck', 'formulations', 'debates', 'journal'].indexOf(h) >= 0 ? h : 'schedule', false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
