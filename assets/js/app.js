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
    fcKind: 'all',
    fcLevel: 'all',
    fcField: 'all',
    fcShown: 12,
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
    journalTag: 'all',
    // v2.2
    nutVizMode: 'combo',
    nutVizFilter: 'all'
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
    renderNutrientViz(totals);
  }

  // ───────────────────────── v2.2: 내 영양소 누적 막대 · 부족분 · 음식 환산 ─────────────────────────
  var FOOD_BY_NUT = {};
  (D.foodSources || []).forEach(function (fs) { FOOD_BY_NUT[fs.nutrientId] = fs; });

  function wishlistNutrientEntries() {
    return state.wishlist.filter(function (w) { return !state.routine.some(function (r) { return r.id === w.id; }); })
      .map(function (w) { return { uid: w.uid, id: w.id, value: w.value, ing: ING_BY_ID[w.id], source: 'wishlist' }; });
  }
  function niceMult(k) {
    if (!(k > 0)) return 0;
    if (k < 1) return Math.max(0.1, Math.round(k * 10) / 10);
    if (k < 5) return Math.round(k * 2) / 2;
    return Math.round(k);
  }
  function multLabel(m) {
    if (Math.abs(m - Math.round(m)) < 1e-9) return String(Math.round(m));
    return String(Math.round(m * 10) / 10);
  }
  function gramLabel(g) {
    if (g == null) return '';
    var v = Math.round(g);
    if (v >= 1000) return (Math.round(v / 100) / 10).toFixed(1) + 'kg';
    return v + 'g';
  }

  function nutVizFoodsHtml(n, shortfall) {
    var fs = FOOD_BY_NUT[n.id];
    if (!fs || !fs.foods || !fs.foods.length) return '';
    var items = fs.foods.map(function (f) {
      var k = f.amountPerServing > 0 ? shortfall / f.amountPerServing : 0;
      var capped = k > 10;
      var m = capped ? 10 : niceMult(k);
      var grams = capped ? null : (f.gramPerServing != null ? f.gramPerServing * m : null);
      var qty = capped ? ('10' + (f.portionUnit || '인분') + ' 이상') : ('약 ' + multLabel(m) + (f.portionUnit || '인분'));
      var gramsTxt = (grams != null && m > 0) ? (' (' + gramLabel(grams) + ')') : '';
      return { f: f, capped: capped, m: m, qty: qty, gramsTxt: gramsTxt };
    });
    var inline = items.slice(0, 3).map(function (x) {
      return '<span class="nv-food-q' + (x.capped ? ' over' : '') + '">' + esc(x.f.name) + ' ' + esc(x.qty) + '</span>';
    }).join('<span class="nv-or">또는</span>');
    var details = items.map(function (x) {
      return '<div class="nv-food-item">' +
        '<div class="nv-food-main"><b>' + esc(x.f.servingLabel) + '</b> = ' + num(x.f.amountPerServing) + ' ' + esc(x.f.unit) +
        (x.f.note ? '<small> · ' + esc(x.f.note) + '</small>' : '') + '</div>' +
        '<div class="nv-food-calc' + (x.capped ? ' over' : '') + '">부족분 ' + num(shortfall) + ' ' + esc(n.unit) + ' → <b>' + esc(x.f.name) + ' ' +
        (x.capped ? ('10' + (x.f.portionUnit || '인분') + ' 이상 (음식만으로 채우기엔 양이 많아요)') : ('약 ' + multLabel(x.m) + (x.f.portionUnit || '인분') + x.gramsTxt)) + '</b></div>' +
        '<a class="nv-food-src" href="' + esc(x.f.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(x.f.sourceLabel) + ' ↗</a>' +
        '</div>';
    }).join('');
    return '<div class="nv-food-inline"><span class="nv-short-tag">부족 ' + num(shortfall) + ' ' + esc(n.unit) + '</span><span class="nv-arrow">→</span>' + inline + '</div>' +
      '<details class="nv-food-details"><summary>🥗 음식으로 채우기 · 함량·출처 보기</summary>' +
      '<div class="nv-food-list">' + details + '</div>' +
      (fs.note ? '<div class="nv-food-note">ℹ️ ' + esc(fs.note) + '</div>' : '') +
      '</details>';
  }

  function nutVizRowHtml(n, cur, wish) {
    var target = n[state.ref][state.sex] || 0;
    var ul = ulFor(n);
    var combo = cur + wish;
    var comboMode = state.nutVizMode !== 'current';
    var active = comboMode ? combo : cur;
    var pct = target > 0 ? (active / target) * 100 : 0;
    var curPct = target > 0 ? (cur / target) * 100 : 0;
    var comboPct = target > 0 ? (combo / target) * 100 : 0;
    var over = !!(ul && active > ul);
    var status = over ? 'over' : (pct >= 100 ? 'met' : 'short');
    var scaleMax = Math.max(target * 1.05, active * 1.03, ul || 0);
    var curW = Math.min(100, (cur / scaleMax) * 100);
    var wishW = Math.min(100 - curW, (wish / scaleMax) * 100);
    var targetPos = Math.min(100, (target / scaleMax) * 100);
    var ulPos = ul ? Math.min(100, (ul / scaleMax) * 100) : null;
    var shortfall = Math.max(0, target - active);
    var chipLabel = over ? '🛑 상한 초과' : (status === 'met' ? '✅ 충족 ' + pctText(pct) : '부족 ' + pctText(pct));

    var html = '<div class="nv-row ' + status + '" data-nv-nut="' + esc(n.id) + '" data-nv-status="' + status + '">' +
      '<div class="nv-head"><div class="nv-title"><b>' + esc(n.name) + '</b><small>' + esc(n.unit) + '</small></div>' +
      '<div class="nv-badges"><span class="nv-chip ' + status + '">' + chipLabel + '</span>' +
      (ul ? '<span class="nv-ul-info" title="상한섭취량(UL)">UL ' + num(ul) + ' ' + esc(n.unit) + '</span>' : '<span class="nv-ul-info none">UL 미설정</span>') +
      '<button type="button" class="nv-guide-btn" data-open-nut="' + esc(n.id) + '" aria-label="' + esc(n.name) + ' 가이드 열기">📏</button></div></div>' +
      '<div class="nv-amounts"><span class="nv-cur">현재 ' + num(cur) + ' ' + esc(n.unit) + ' / 권장 ' + num(target) + ' ' + esc(n.unit) + ' (' + pctText(curPct) + ')</span>' +
      (wish > 0 ? '<span class="nv-wish">+ 위시 ' + num(wish) + ' → 합계 ' + num(combo) + ' ' + esc(n.unit) + ' (' + pctText(comboPct) + ')</span>' : '') + '</div>' +
      '<div class="nv-bar" role="img" aria-label="' + esc(n.name + ' 현재 ' + num(cur) + ' ' + n.unit + ', 권장 ' + num(target) + ' ' + n.unit + ', ' + Math.round(pct) + '%') + '">' +
        '<div class="nv-track">' +
          '<div class="nv-seg cur" style="width:' + curW.toFixed(2) + '%"></div>' +
          (comboMode && wish > 0 && wishW > 0 ? '<div class="nv-seg wish" style="left:' + curW.toFixed(2) + '%;width:' + wishW.toFixed(2) + '%"></div>' : '') +
          '<div class="nv-mark target" style="left:' + targetPos.toFixed(2) + '%"><span>100%</span></div>' +
          (ul ? '<div class="nv-mark ul" style="left:' + ulPos.toFixed(2) + '%"><span>UL</span></div>' : '') +
        '</div>' +
      '</div>';
    if (over) html += '<div class="nv-over-note">🛑 상한섭취량(UL ' + num(ul) + ' ' + esc(n.unit) + ')을 ' + num(active - ul) + ' ' + esc(n.unit) + ' 초과했어요.</div>';
    if (shortfall > 0) html += nutVizFoodsHtml(n, shortfall);
    html += '</div>';
    return html;
  }

  function renderNutrientViz(curTotals) {
    var box = $('#nutviz-list');
    if (!box) return;
    var wishEntries = wishlistNutrientEntries();
    var wishTotals = computeNutrients(wishEntries);
    var mode = state.nutVizMode === 'current' ? 'current' : 'combo';
    state.nutVizMode = mode;
    var filter = state.nutVizFilter || 'all';
    $$('#nut-viz-mode button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-nutmode') === mode); });
    $$('#nut-viz-filters button').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-nvf') === filter); });

    var stats = { cur: { short: 0, met: 0, ul: 0 }, combo: { short: 0, met: 0, ul: 0 } };
    var rows = [];
    NUT.forEach(function (n, idx) {
      var target = n[state.ref][state.sex] || 0;
      var ul = ulFor(n);
      var cur = curTotals[n.id] || 0;
      var wish = wishTotals[n.id] || 0;
      var combo = cur + wish;
      [['cur', cur], ['combo', combo]].forEach(function (p) {
        var amt = p[1];
        var pct = target > 0 ? (amt / target) * 100 : 0;
        var over = !!(ul && amt > ul);
        if (over) stats[p[0]].ul++;
        else if (pct >= 100) stats[p[0]].met++;
        else stats[p[0]].short++;
      });
      var active = mode === 'combo' ? combo : cur;
      var pct = target > 0 ? (active / target) * 100 : 0;
      var over = !!(ul && active > ul);
      var st = over ? 'over' : (pct >= 100 ? 'met' : 'short');
      rows.push({ n: n, cur: cur, wish: wish, active: active, target: target, ul: ul, pct: pct, st: st, idx: idx });
    });

    function sumCol(key, title, sub) {
      var st = stats[key];
      return '<div class="nv-sum-col ' + key + '"><div class="nv-sum-head"><b>' + title + '</b><small>' + esc(sub) + '</small></div>' +
        '<div class="nv-sum-grid">' +
          '<div class="nv-sum-item short"><b>' + st.short + '</b><span>부족 &lt;100%</span></div>' +
          '<div class="nv-sum-item met"><b>' + st.met + '</b><span>충족 100%+</span></div>' +
          '<div class="nv-sum-item ul"><b>' + st.ul + '</b><span>⚠️ 상한 주의 &gt;UL</span></div>' +
        '</div></div>';
    }
    var sumBox = $('#nutviz-summary');
    if (sumBox) {
      sumBox.innerHTML = sumCol('cur', '현재 복용', '루틴 ' + state.routine.length + '개') +
        sumCol('combo', '+ 위시리스트 포함 시', wishEntries.length ? ('추가 ' + wishEntries.length + '개') : '추가 항목 없음');
    }

    var show = rows.filter(function (r) {
      if (filter === 'short') return r.st === 'short';
      if (filter === 'met') return r.st === 'met';
      if (filter === 'ul') return r.st === 'over';
      return true;
    });
    var pri = { over: 0, short: 1, met: 2 };
    show.sort(function (a, b) { return pri[a.st] - pri[b.st] || a.idx - b.idx; });
    box.innerHTML = show.length ? show.map(function (r) { return nutVizRowHtml(r.n, r.cur, r.wish); }).join('') :
      '<div class="empty-state">이 조건에 해당하는 영양소가 없어요.</div>';

    var hint = $('#nutviz-hint');
    if (hint) {
      var fname = { all: '전체 28', short: '부족한 성분만', met: '충족', ul: '상한 주의' }[filter] || '전체';
      hint.textContent = '지금 보기: ' + (mode === 'combo' ? '현재 + 위시리스트' : '현재 복용') + ' · ' + fname + ' ' + show.length + '종' +
        (!state.routine.length ? ' · 아직 루틴이 비어 있어 0% 기준이에요' : '');
    }
    var disc = $('#nutviz-disclaimer');
    if (disc) disc.textContent = '⚠️ ' + ((D.meta && D.meta.foodSourceNote) || '음식 함량은 평균값이며 조리법·산지별 차이가 있습니다.');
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
  function fcQueryTokens(q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    return s.replace(/[“”"']/g, '').split(/\s+/).filter(Boolean);
  }
  function hayHasTokens(hay, tokens) {
    for (var i = 0; i < tokens.length; i++) { if (hay.indexOf(tokens[i]) < 0) return false; }
    return true;
  }
  function fcMatchesQuery(fc, q) {
    var tokens = fcQueryTokens(q);
    if (!tokens.length) return true;
    return hayHasTokens(fcHaystack(fc), tokens);
  }

  // ═══════════════ v2.1: 🔍 팩트체크 통합 (광고·효과 + 찬반 논쟁 + 최신 저널 + 매일 1편) ═══════════════
  var FC_LEVEL_KEYS = ['high', 'moderate', 'limited', 'insufficient', 'hype'];
  function fcLevelInfo(k) {
    return DEBATE_LEVELS[k] || EVIDENCE[k] || { label: k, icon: '', desc: '' };
  }
  var _jnHay = {};
  function journalHaystack(a) {
    if (_jnHay[a.id]) return _jnHay[a.id];
    var parts = [a.title, a.myth, a.verdictBadge, a.conclusion, a.levelLabel || '', a.publishedAt || ''];
    (a.science || []).forEach(function (x) { parts.push(x.heading, x.text); });
    (a.adTraps || []).forEach(function (x) { parts.push(x.quote, x.why); });
    (a.checklist || []).forEach(function (x) { parts.push(x); });
    (a.tags || []).forEach(function (x) { parts.push(x); });
    var hay = parts.join(' ').toLowerCase().replace(/[“”"']/g, '');
    _jnHay[a.id] = hay;
    return hay;
  }
  function journalMatchesQuery(a, q) {
    var tokens = fcQueryTokens(q);
    if (!tokens.length) return true;
    return hayHasTokens(journalHaystack(a), tokens);
  }

  // 매일 1편 자동 발행 피드 (data/factcheck-feed.json · 있을 때만 맨 위에 표시)
  var FEED = { loaded: false, loading: null, items: [], meta: null };
  function ensureFeedData() {
    if (FEED.loaded) return Promise.resolve(FEED.items);
    if (FEED.loading) return FEED.loading;
    FEED.loading = fetch('data/factcheck-feed.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      FEED.items = (j && Array.isArray(j.items)) ? j.items.filter(function (x) { return x && x.title; }) : [];
      FEED.meta = (j && j.meta) || null;
      FEED.items.forEach(feedHaystack);
      FEED.loaded = true; FEED.loading = null;
      if (state.tab === 'factcheck') renderFactCheck();
      return FEED.items;
    }).catch(function () {
      FEED.items = []; FEED.loaded = true; FEED.loading = null;
      return FEED.items;
    });
    return FEED.loading;
  }
  function onFactcheckTabEnter() {
    ensureFeedData();
    renderFactCheck();
  }
  // v3.1.1: 검색용 정규화 색인을 페이지 로드 때 한 번만 생성(키 입력마다 401건 문자열 재생성 방지)
  function buildFactcheckSearchIndex() {
    FACTCHECKS.forEach(fcHaystack);
    DEBATES.forEach(debateHaystack);
    JOURNAL.forEach(journalHaystack);
    FEED.items.forEach(feedHaystack);
  }
  var _feedHay = {};
  function feedHaystack(it) {
    if (_feedHay[it.id]) return _feedHay[it.id];
    var parts = [it.title, it.topic, it.verdict, it.summary, it.journal, it.publishedAt, it.levelLabel];
    (it.keyPoints || []).forEach(function (x) { parts.push(x); });
    (it.cautions || []).forEach(function (x) { parts.push(x); });
    (it.sources || []).forEach(function (x) { parts.push(x.label); });
    _feedHay[it.id] = parts.join(' ').toLowerCase().replace(/[“”"']/g, '');
    return _feedHay[it.id];
  }
  function feedMatchesQuery(it, q) {
    var tokens = fcQueryTokens(q);
    if (!tokens.length) return true;
    return hayHasTokens(feedHaystack(it), tokens);
  }
  function feedCardHtml(it) {
    var lv = fcLevelInfo(it.level);
    var pts = (it.keyPoints || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var caut = (it.cautions || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var srcs = (it.sources || []).map(function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.label) + ' ↗</a>'; }).join('');
    return '<article class="fc-feed-card" id="feed-' + esc(it.id) + '" data-feed-card="' + esc(it.id) + '">' +
      '<div class="fc-feed-top"><span class="fc-feed-date">📅 ' + esc(it.publishedAt || it.generatedAt || '') + '</span>' +
      (it.journal ? '<span class="fc-feed-jn">' + esc(it.journal) + '</span>' : '') +
      '<span class="fc-badge lv-' + esc(it.level || 'limited') + '">' + esc(lv.icon) + ' ' + esc(it.levelLabel || lv.label) + '</span>' +
      (it.topic ? '<span class="fc-feed-topic">#' + esc(it.topic) + '</span>' : '') + '</div>' +
      '<h3>' + esc(it.title) + '</h3>' +
      (it.verdict ? '<p class="fc-verdict">' + esc(it.verdict) + '</p>' : '') +
      (it.summary ? '<p class="fc-feed-sum">' + esc(it.summary) + '</p>' : '') +
      (pts ? '<div class="fc-sec"><h4>✅ 핵심 포인트</h4><ul>' + pts + '</ul></div>' : '') +
      (caut ? '<div class="fc-sec"><h4>⚠️ 주의사항</h4><ul>' + caut + '</ul></div>' : '') +
      (srcs ? '<div class="fc-src"><b>공식 출처</b> ' + srcs + '</div>' : '') +
      '<div class="fc-feed-note">매일 1편 자동 발행(PubMed 논문 · 저빈도 배치) · 참고용 요약이며 진단·처방을 대체하지 않습니다.</div>' +
      '</article>';
  }

  var _dbHay = {};
  function debateHaystack(d) {
    if (_dbHay[d.id]) return _dbHay[d.id];
    var ingNames = (d.ingredientIds || []).map(function (id) { var i = ING_BY_ID[id]; return i ? i.name + ' ' + i.nameEn : ''; }).join(' ');
    var hay = [d.title, d.background, d.conclusion, d.mechanism, d.pro, d.con, d.humanTrials, d.preclinical, d.fieldLabel, d.levelLabel, ingNames]
      .concat(d.checklist || [])
      .concat((d.subDebates || []).map(function (sb) { return sb.title + ' ' + sb.summary + ' ' + sb.verdict; }))
      .join(' ').toLowerCase().replace(/[“”"']/g, '');
    _dbHay[d.id] = hay;
    return hay;
  }
  function filterDebates(qv, field, levelv, tokensIn) {
    var tokens = tokensIn || fcQueryTokens(qv);
    return DEBATES.filter(function (d) {
      if (field !== 'all' && d.field !== field) return false;
      if (levelv !== 'all' && d.level !== levelv) return false;
      if (!tokens.length) return true;
      return hayHasTokens(debateHaystack(d), tokens);
    });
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
    return filterDebates(state.fcQuery, state.debateField, state.fcLevel);
  }

  // ═══════════════ v2.2: 🔍 팩트체크 — 컴팩트 카드 + 상세 모달 + 더 보기 ═══════════════
  var FC_TYPE_META = {
    ad: { label: '🔥 광고·효과', cls: 'ad' },
    debate: { label: '⚖️ 찬반 논쟁', cls: 'debate' },
    journal: { label: '📰 최신 저널', cls: 'journal' },
    feed: { label: '📡 매일 1편', cls: 'feed' }
  };
  var FC_FIELD_META = { all: '전체', cosmetic: '화장품', supplement: '영양제', common: '공통' };
  var FC_FIELD_KEYS = ['all', 'cosmetic', 'supplement', 'common'];
  var FC_PAGE_SIZE = 12;
  var DEBATE_BY_ID = {};
  DEBATES.forEach(function (d) { DEBATE_BY_ID[d.id] = d; });
  var JOURNAL_BY_ID = {};
  JOURNAL.forEach(function (a) { JOURNAL_BY_ID[a.id] = a; });

  function fcFieldOfAd(fc) {
    var ing = ING_BY_ID[fc.ingredientId];
    if (ing) return (ing.mainCategory === 'skin' || ing.type === 'cosmetic') ? 'cosmetic' : 'supplement';
    return /피부|바르|경피|크림|세럼|화장품/.test(String(fc.title || '')) ? 'cosmetic' : 'supplement';
  }
  function fcFieldOfJournal(a) {
    var tags = a.tags || [];
    if (tags.some(function (t) { return ['피부과 테스트', '저자극', '비건', '자외선', '화장품', '피부'].indexOf(t) >= 0; })) return 'cosmetic';
    if (tags.some(function (t) { return ['비타민', '엽산', '활성형', '영양제', '건강기능식품', '의약품', '식약처'].indexOf(t) >= 0; })) return 'supplement';
    return 'common';
  }
  function debateMatchesQuery(d, q) {
    var tokens = fcQueryTokens(q);
    if (!tokens.length) return true;
    return hayHasTokens(debateHaystack(d), tokens);
  }

  // 종류(kind)·근거(level)·분야(field)·검색어(q)를 모두 적용한 통합 목록
  function factcheckUnified(q, kind, level, field) {
    var out = [];
    var tokens = fcQueryTokens(q);
    var hasQ = tokens.length > 0;
    function pass(lv, fld) {
      if (level !== 'all' && lv !== level) return false;
      if (field !== 'all' && fld !== field) return false;
      return true;
    }
    if (kind === 'all' || kind === 'ad') {
      FACTCHECKS.forEach(function (fc) {
        var fld = fcFieldOfAd(fc);
        if (!pass(fc.level, fld)) return;
        if (hasQ && !hayHasTokens(fcHaystack(fc), tokens)) return;
        out.push({ type: 'ad', id: fc.id, num: fc.num, level: fc.level, field: fld, title: fc.title,
          summary: fc.verdict || '', sourcesCount: (fc.sources || []).length, data: fc });
      });
    }
    if (kind === 'all' || kind === 'debate') {
      DEBATES.forEach(function (d) {
        var fld = d.field === 'cosmetic' ? 'cosmetic' : 'supplement';
        if (!pass(d.level, fld)) return;
        if (hasQ && !hayHasTokens(debateHaystack(d), tokens)) return;
        out.push({ type: 'debate', id: d.id, num: d.num, level: d.level, field: fld, title: d.title,
          summary: d.conclusion || '', sourcesCount: (d.sources || []).length, data: d });
      });
    }
    if (kind === 'all' || kind === 'journal') {
      JOURNAL.forEach(function (a) {
        var fld = fcFieldOfJournal(a);
        if (!pass(a.level, fld)) return;
        if (hasQ && !hayHasTokens(journalHaystack(a), tokens)) return;
        out.push({ type: 'journal', id: a.id, num: a.num, level: a.level, field: fld, title: a.title,
          summary: a.conclusion || a.myth || '', sourcesCount: (a.sources || []).length, data: a });
      });
    }
    if (kind === 'all' && FEED.items.length) {
      FEED.items.forEach(function (it) {
        if (!pass(it.level || 'limited', 'common')) return;
        if (hasQ && !hayHasTokens(feedHaystack(it), tokens)) return;
        out.push({ type: 'feed', id: it.id, num: (it.num || 0), level: it.level || 'limited', field: 'common', title: it.title,
          summary: it.verdict || it.summary || '', sourcesCount: (it.sources || []).length, data: it });
      });
    }
    return out;
  }

  function fc2CardHtml(it) {
    var tm = FC_TYPE_META[it.type] || FC_TYPE_META.ad;
    var lv = fcLevelInfo(it.level);
    return '<article class="fc2-card type-' + tm.cls + '" id="fcitem-' + esc(it.type) + '-' + esc(it.id) + '" data-fc-item="' + esc(it.type + ':' + it.id) + '" data-fc-type="' + esc(it.type) + '" data-fc-id="' + esc(it.id) + '" data-level="' + esc(it.level) + '" data-field="' + esc(it.field) + '" tabindex="0" role="button" aria-label="' + esc(it.title + ' — 자세히 보기') + '">' +
      '<div class="fc2-card-top"><span class="fc2-type-pill ' + tm.cls + '">' + tm.label + '</span>' +
      '<span class="fc-badge lv-' + esc(it.level) + '" title="' + esc(lv.desc || '') + '">' + esc(lv.icon || '') + ' ' + esc(lv.label || it.level) + '</span></div>' +
      '<h3 class="fc2-title">' + esc(it.title) + '</h3>' +
      '<p class="fc2-sum"><b>결론</b> ' + esc(it.summary) + '</p>' +
      '<div class="fc2-card-foot"><span class="fc2-src-count">📎 근거 ' + it.sourcesCount + '건</span><span class="fc2-go">자세히 보기 →</span></div>' +
      '</article>';
  }

  function renderFactCheck() {
    var q = state.fcQuery || '';
    var kind = state.fcKind || 'all';
    var level = state.fcLevel || 'all';
    var field = state.fcField || 'all';
    if (!state.fcShown || state.fcShown < FC_PAGE_SIZE) state.fcShown = FC_PAGE_SIZE;

    // v3.1.1: 검색어로 한 번만 훑어 종류·분야·근거 카운트와 표시 목록을 한 번에 계산(입력 시 15회 재스캔 제거)
    var all = factcheckUnified(q, 'all', 'all', 'all');
    var counts = { all: 0, ad: 0, debate: 0, journal: 0, feed: 0 };
    var fieldCounts = { all: 0, cosmetic: 0, supplement: 0, common: 0 };
    var levelCounts = { all: 0, high: 0, moderate: 0, limited: 0, insufficient: 0, hype: 0 };
    var list = [];
    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      var okKind = (kind === 'all' || it.type === kind);
      var okLevel = (level === 'all' || it.level === level);
      var okField = (field === 'all' || it.field === field);
      if (okLevel && okField) {
        counts.all++;
        if (counts[it.type] !== undefined) counts[it.type]++;
      }
      if (okKind && okLevel) {
        fieldCounts.all++;
        if (fieldCounts[it.field] !== undefined) fieldCounts[it.field]++;
      }
      if (okKind && okField) {
        levelCounts.all++;
        if (levelCounts[it.level] !== undefined) levelCounts[it.level]++;
      }
      if (okKind && okLevel && okField) list.push(it);
    }

    // 1) 종류 탭 (전체 / 광고·효과 / 찬반 논쟁 / 최신 저널)
    var kindBox = $('#fc-kind');
    if (kindBox) {
      var tabs = [
        { k: 'all', label: '전체' },
        { k: 'ad', label: '🔥 광고·효과' },
        { k: 'debate', label: '⚖️ 찬반 논쟁' },
        { k: 'journal', label: '📰 최신 저널' }
      ];
      kindBox.innerHTML = tabs.map(function (t) {
        return '<button type="button" class="fc-tab' + (kind === t.k ? ' active' : '') + '" role="tab" aria-selected="' + (kind === t.k ? 'true' : 'false') + '" data-fc-kind="' + t.k + '">' + t.label + '<span class="n">' + counts[t.k] + '</span></button>';
      }).join('');
    }

    // 2) 세부 필터 — 분야
    var fieldBox = $('#fc-field');
    if (fieldBox) {
      fieldBox.innerHTML = FC_FIELD_KEYS.map(function (f) {
        var n = fieldCounts[f] || 0;
        return '<button type="button" class="chip' + (field === f ? ' active' : '') + '" data-fc-field="' + f + '">' + FC_FIELD_META[f] + '<span class="n">' + n + '</span></button>';
      }).join('');
    }

    // 3) 세부 필터 — 근거 수준
    var levelBox = $('#fc-level');
    if (levelBox) {
      var lvAll = levelCounts.all;
      levelBox.innerHTML = '<button type="button" class="chip' + (level === 'all' ? ' active' : '') + '" data-fc-level="all">전체<span class="n">' + lvAll + '</span></button>' +
        FC_LEVEL_KEYS.map(function (k) {
          var lv = fcLevelInfo(k);
          var n = levelCounts[k] || 0;
          return '<button type="button" class="chip' + (level === k ? ' active' : '') + '" data-fc-level="' + esc(k) + '">' + esc(lv.icon) + ' ' + esc(lv.label) + '<span class="n">' + n + '</span></button>';
        }).join('');
    }
    var legend = $('#fc-level-legend');
    if (legend) {
      legend.innerHTML = FC_LEVEL_KEYS.map(function (k) {
        var lv = fcLevelInfo(k);
        return '<span class="fc-badge lv-' + esc(k) + '" title="' + esc(lv.desc || '') + '">' + esc(lv.icon || '') + ' ' + esc(lv.label || k) + '</span>';
      }).join('');
    }
    var moreSum = $('#fc-more-summary');
    if (moreSum) {
      var activeBits = [];
      if (field !== 'all') activeBits.push('분야 ' + FC_FIELD_META[field]);
      if (level !== 'all') activeBits.push('근거 ' + fcLevelInfo(level).label);
      moreSum.textContent = activeBits.length ? '— ' + activeBits.join(' · ') + ' 적용 중' : '— 분야·근거 수준';
    }

    // 4) 카드 목록 + 더 보기
    var shown = list.slice(0, state.fcShown);
    var grid = $('#fc-grid');
    if (grid) grid.innerHTML = shown.map(fc2CardHtml).join('');
    var empty = $('#fc-empty');
    if (empty) empty.hidden = list.length > 0;
    var moreWrap = $('#fc-more-wrap');
    if (moreWrap) moreWrap.hidden = !(list.length > shown.length);
    var moreBtn = $('#fc-more-btn');
    if (moreBtn) moreBtn.innerHTML = '더 보기 <span id="fc-more-n">(남은 ' + Math.max(0, list.length - shown.length) + '건)</span>';

    var live = $('#fc-live-count');
    if (live) live.textContent = '총 ' + counts[kind] + '건 중 ' + shown.length + '건 표시' + (q ? ' · 검색 “' + q + '”' : '');
    var clearBtn = $('#fc-search-clear');
    if (clearBtn) clearBtn.hidden = !q;
    var count = $('#fc-count');
    if (count) count.textContent = '광고·효과 ' + FACTCHECKS.length + ' · 찬반 논쟁 ' + DEBATES.length + ' · 저널 ' + JOURNAL.length + '편' + (FEED.items.length ? ' · 매일 피드 ' + FEED.items.length + '편' : '');
    var note = $('#fc2-note');
    if (note) note.textContent = (D.meta && D.meta.factcheckNote) || '';
    var rst = $('#fc-reset');
    if (rst) rst.classList.toggle('on', !!(q || kind !== 'all' || level !== 'all' || field !== 'all'));
    var feedSec = $('#fc-feed-sec');
    if (feedSec) { feedSec.hidden = true; feedSec.innerHTML = ''; }
  }

  // ── 상세 모달 본문 빌더 ──
  function fcSourcesBoxHtml(srcs) {
    if (!srcs || !srcs.length) return '';
    return '<div class="fc-src"><b>공식 출처</b> ' + srcs.map(function (s) {
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' ↗</a>';
    }).join('') + '</div>';
  }
  function fcDetailAdHtml(fc) {
    var ing = ING_BY_ID[fc.ingredientId];
    var metrics = ((fc.absorption && fc.absorption.metrics) || []).map(function (m) {
      return '<div class="fc-metric"><span>' + esc(m.label) + '</span><b>' + esc(m.value) + '</b></div>';
    }).join('');
    var rows = (fc.formulations || []).map(function (f) {
      return '<tr><td class="name">' + esc(f.name) + '</td><td>' + esc(f.absorption) + '</td><td><span class="fc-evi">' + esc(f.evidence) + '</span></td></tr>';
    }).join('');
    var claims = (fc.claims || []).map(function (c) {
      return '<div class="fc-claim"><div class="fc-quote">' + esc(c.quote) + ' <span class="fc-verdict-tag">' + esc(c.verdict) + '</span></div><p>' + esc(c.analysis) + '</p></div>';
    }).join('');
    return '<p class="fc-detail-verdict"><b>결론</b> ' + esc(fc.verdict) + '</p>' +
      '<div class="fc-sec"><h4>🧪 흡수율 · 분자량 핵심</h4><p>' + esc((fc.absorption && fc.absorption.text) || '') + '</p><div class="fc-metrics">' + metrics + '</div></div>' +
      '<div class="fc-sec"><h4>💊 제형별 비교 — 먹는 것 vs 바르는 것</h4><div class="table-scroll"><table class="fc-table"><thead><tr><th>제형/방법</th><th>흡수·작용 특징</th><th>근거 수준</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="fc-sec"><h4>📢 광고 문구 팩트체크</h4><div class="fc-claims">' + claims + '</div></div>' +
      '<div class="fc-two"><div class="fc-sec"><h4>✅ 핵심 포인트</h4><ul>' + (fc.keyPoints || []).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="fc-sec"><h4>⚠️ 주의사항</h4><ul>' + (fc.cautions || []).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div></div>' +
      (ing ? '<div class="fc-foot"><button type="button" class="btn tiny ghost" data-open-ing="' + esc(ing.id) + '">📚 ' + esc(ing.name.split(' (')[0]) + ' 상세 모달 열기</button></div>' : '');
  }
  function fcDetailDebateHtml(d) {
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
    return '<p class="fc-detail-verdict"><b>한눈에 결론</b> ' + esc(d.conclusion || '') + '</p>' +
      '<ol class="deb-steps">' + steps + '</ol>' + sub +
      (ingChips ? '<div class="deb-ings"><span>관련 성분 상세 보기</span>' + ingChips + '</div>' : '');
  }
  function fcDetailJournalHtml(a) {
    var sci = (a.science || []).map(function (s) { return '<div class="jn-sci-item"><h5>' + esc(s.heading) + '</h5><p>' + esc(s.text) + '</p></div>'; }).join('');
    var traps = (a.adTraps || []).map(function (t) { return '<div class="fc-claim"><div class="fc-quote">' + esc(t.quote) + '</div><p>' + esc(t.why) + '</p></div>'; }).join('');
    var tags = (a.tags || []).map(function (t) { return '<span class="jn-tag">#' + esc(t) + '</span>'; }).join('');
    return '<div class="jn-myth"><span class="jn-myth-k">❌ 흔한 오해·광고 문구</span><q>' + esc(a.myth || '') + '</q></div>' +
      '<div class="jn-conclusion"><span class="jn-conc-k">✅ 한눈에 결론</span><p>' + esc(a.conclusion || '') + '</p></div>' +
      '<div class="fc-sec"><h4>🔬 핵심 과학 설명</h4><div class="jn-sci">' + sci + '</div></div>' +
      '<div class="fc-sec"><h4>📢 실제 광고 함정 예시</h4><div class="fc-claims">' + traps + '</div></div>' +
      '<div class="fc-sec"><h4>🧾 소비자 체크리스트</h4><ul class="jn-check">' + (a.checklist || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="jn-tags">' + tags + '</div>';
  }
  function fcDetailFeedHtml(it) {
    var lv = fcLevelInfo(it.level);
    return '<p class="fc-detail-verdict"><b>판정</b> ' + esc(it.verdict || '') + '</p>' +
      (it.summary ? '<p>' + esc(it.summary) + '</p>' : '') +
      ((it.keyPoints || []).length ? '<div class="fc-sec"><h4>✅ 핵심 포인트</h4><ul>' + it.keyPoints.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      ((it.cautions || []).length ? '<div class="fc-sec"><h4>⚠️ 주의사항</h4><ul>' + it.cautions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p class="fc-feed-note">' + esc(it.journal || '') + ' · ' + esc(it.publishedAt || it.generatedAt || '') + ' · ' + esc(it.levelLabel || lv.label || '') + '</p>';
  }

  function openFactcheckDetail(type, id) {
    var it = null, body = '', sources = [];
    if (type === 'ad') {
      var fc = FC_BY_ID[id]; if (!fc) return;
      it = { type: 'ad', id: fc.id, level: fc.level, field: fcFieldOfAd(fc), title: fc.title };
      body = fcDetailAdHtml(fc); sources = fc.sources || [];
    } else if (type === 'debate') {
      var d = DEBATE_BY_ID[id]; if (!d) return;
      it = { type: 'debate', id: d.id, level: d.level, field: d.field === 'cosmetic' ? 'cosmetic' : 'supplement', title: d.title };
      body = fcDetailDebateHtml(d); sources = d.sources || [];
    } else if (type === 'journal') {
      var a = JOURNAL_BY_ID[id]; if (!a) return;
      it = { type: 'journal', id: a.id, level: a.level, field: fcFieldOfJournal(a), title: a.title };
      body = fcDetailJournalHtml(a); sources = a.sources || [];
    } else if (type === 'feed') {
      var fit = FEED.items.filter(function (x) { return x.id === id; })[0]; if (!fit) return;
      it = { type: 'feed', id: fit.id, level: fit.level || 'limited', field: 'common', title: fit.title };
      body = fcDetailFeedHtml(fit); sources = fit.sources || [];
    }
    if (!it) return;
    var tm = FC_TYPE_META[it.type] || FC_TYPE_META.ad;
    var lv = fcLevelInfo(it.level);
    var metaBits = [];
    if (it.field) metaBits.push('분야: ' + FC_FIELD_META[it.field]);
    metaBits.push('근거: ' + (lv.label || it.level));
    if (it.type === 'journal' && JOURNAL_BY_ID[id] && JOURNAL_BY_ID[id].publishedAt) metaBits.push('발행 ' + JOURNAL_BY_ID[id].publishedAt);
    if (it.type === 'journal' && JOURNAL_BY_ID[id] && JOURNAL_BY_ID[id].verdictBadge) metaBits.unshift('판정: ' + JOURNAL_BY_ID[id].verdictBadge);
    var html = '<div class="fc-detail" data-fc-detail="' + esc(it.type + ':' + it.id) + '">' +
      '<div class="m-top"><span class="fc2-type-pill ' + tm.cls + '">' + tm.label + '</span>' +
      '<span class="fc-badge lv-' + esc(it.level) + '" title="' + esc(lv.desc || '') + '">' + esc(lv.icon || '') + ' ' + esc(lv.label || it.level) + '</span></div>' +
      '<h3 class="m-name" id="modal-title">' + esc(it.title) + '</h3>' +
      '<div class="m-en">' + esc(metaBits.join(' · ')) + '</div>' +
      '<div class="fc-detail-body">' + body + '</div>' +
      fcSourcesBoxHtml(sources) +
      '<div class="m-reviewed">공식 기관·동료심사 문헌을 바탕으로 한 참고용 정리이며 진단·처방을 대체하지 않습니다. · 최종 검토 ' + esc((D.meta && D.meta.reviewed) || '') + '</div>' +
      '</div>';
    $('#modal-body').innerHTML = html;
    var modal = $('#modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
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
        '<button type="button" class="btn tiny ghost" data-goto-fc="' + esc(deep.id) + '">🔍 ‘팩트체크’ 탭에서 전체 카드 보기 →</button>';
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
    if (name === 'debates' || name === 'journal') name = 'factcheck';
    if (['schedule', 'interactions', 'nutrition', 'encyclopedia', 'factcheck', 'formulations', 'official'].indexOf(name) < 0) name = 'schedule';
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
    if (name === 'official') onOfficialTabEnter();
    if (name === 'factcheck') onFactcheckTabEnter();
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
    toast('내 기록 백업 파일을 만들었어요 (다운로드 폴더 확인)');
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
        toast('기록 불러오기 완료 · 루틴 ' + okRoutine.length + '개 · 위시리스트 ' + okWish.length + '개');
      } catch (err) {
        toast('불러오기 실패: 올바른 라벨 랩 기록 백업 파일이 아니에요');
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
    var nutVizModeEl = $('#nut-viz-mode');
    if (nutVizModeEl) nutVizModeEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nutmode]'); if (!b) return;
      state.nutVizMode = b.getAttribute('data-nutmode'); renderNutrition();
    });
    var nutVizFilterEl = $('#nut-viz-filters');
    if (nutVizFilterEl) nutVizFilterEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nvf]'); if (!b) return;
      state.nutVizFilter = b.getAttribute('data-nvf'); renderNutrition();
    });
    var nutVizListEl = $('#nutviz-list');
    if (nutVizListEl) nutVizListEl.addEventListener('click', function (e) {
      var bn = e.target.closest('[data-open-nut]'); if (bn) { openNutrientModal(bn.getAttribute('data-open-nut')); return; }
      var b = e.target.closest('[data-open-ing]'); if (b) openModal(b.getAttribute('data-open-ing'));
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

    // v2.2 🔍 팩트체크 — 컴팩트 카드 · 탭 · 세부 필터 · 더 보기 · 상세 모달
    var fcSearchEl = $('#fc-search');
    // v3.1.1: 한글 IME 조합 중에는 필터를 다시 그리지 않고, compositionend 뒤에만 적용.
    // 일반 타이핑은 140ms 디바운스로 모바일 Safari 메인 스레드 블로킹을 막는다.
    var fcComposing = false;
    var fcSearchTimer = null;
    var cancelFcSearchTimer = function () {
      if (fcSearchTimer) { clearTimeout(fcSearchTimer); fcSearchTimer = null; }
    };
    var applyFcSearch = function () {
      cancelFcSearchTimer();
      if (!fcSearchEl) return;
      var v = fcSearchEl.value;
      if (state.fcQuery === v) return;
      state.fcQuery = v; state.fcShown = FC_PAGE_SIZE; renderFactCheck();
    };
    var scheduleFcSearch = function () {
      cancelFcSearchTimer();
      fcSearchTimer = setTimeout(applyFcSearch, 140);
    };
    var resetFactCheckFilters = function () {
      fcComposing = false; cancelFcSearchTimer();
      state.fcQuery = ''; state.fcKind = 'all'; state.fcLevel = 'all'; state.fcField = 'all'; state.fcShown = FC_PAGE_SIZE;
      if (fcSearchEl) fcSearchEl.value = '';
      renderFactCheck();
    };
    if (fcSearchEl) {
      fcSearchEl.addEventListener('compositionstart', function () { fcComposing = true; cancelFcSearchTimer(); });
      fcSearchEl.addEventListener('compositionend', function () { fcComposing = false; applyFcSearch(); });
      fcSearchEl.addEventListener('input', function (e) {
        if (fcComposing || (e && e.isComposing)) return;
        scheduleFcSearch();
      });
      fcSearchEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !fcComposing && !e.isComposing) applyFcSearch();
      });
    }
    var fcClearEl = $('#fc-search-clear');
    if (fcClearEl) fcClearEl.addEventListener('click', function () {
      cancelFcSearchTimer();
      state.fcQuery = ''; state.fcShown = FC_PAGE_SIZE; if (fcSearchEl) { fcSearchEl.value = ''; fcSearchEl.focus(); }
      renderFactCheck();
    });
    var fcKindEl = $('#fc-kind');
    if (fcKindEl) fcKindEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fc-kind]'); if (!b) return;
      state.fcKind = b.getAttribute('data-fc-kind'); state.fcShown = FC_PAGE_SIZE; renderFactCheck();
    });
    var fcFieldEl = $('#fc-field');
    if (fcFieldEl) fcFieldEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fc-field]'); if (!b) return;
      state.fcField = b.getAttribute('data-fc-field'); state.fcShown = FC_PAGE_SIZE; renderFactCheck();
    });
    var fcLevelEl = $('#fc-level');
    if (fcLevelEl) fcLevelEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fc-level]'); if (!b) return;
      state.fcLevel = b.getAttribute('data-fc-level'); state.fcShown = FC_PAGE_SIZE; renderFactCheck();
    });
    var fcResetEl = $('#fc-reset');
    if (fcResetEl) fcResetEl.addEventListener('click', resetFactCheckFilters);
    var fcEmptyEl = $('#fc-empty');
    if (fcEmptyEl) fcEmptyEl.addEventListener('click', function (e) { if (e.target.closest('[data-fc-reset]')) resetFactCheckFilters(); });
    var fcMoreEl = $('#fc-more-btn');
    if (fcMoreEl) fcMoreEl.addEventListener('click', function () {
      state.fcShown = (state.fcShown || FC_PAGE_SIZE) + FC_PAGE_SIZE;
      renderFactCheck();
    });
    var fcGridEl = $('#fc-grid');
    if (fcGridEl) fcGridEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var c = e.target.closest('.fc2-card'); if (!c) return;
      e.preventDefault();
      openFactcheckDetail(c.getAttribute('data-fc-type'), c.getAttribute('data-fc-id'));
    });
    var fcSectionEl = $('#tab-factcheck');
    if (fcSectionEl) fcSectionEl.addEventListener('click', function (e) {
      if (e.target.closest('#fc-reset')) { resetFactCheckFilters(); return; }
      var rs = e.target.closest('#fc-empty [data-fc-reset]'); if (rs) { resetFactCheckFilters(); return; }
      var oing = e.target.closest('[data-open-ing]'); if (oing) { openModal(oing.getAttribute('data-open-ing')); return; }
      var card = e.target.closest('.fc2-card');
      if (card) openFactcheckDetail(card.getAttribute('data-fc-type'), card.getAttribute('data-fc-id'));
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
        closeModal();
        state.fcKind = 'ad'; state.fcLevel = 'all'; state.fcField = 'all'; state.fcQuery = ''; state.fcShown = 999;
        var fcs = $('#fc-search'); if (fcs) fcs.value = '';
        setTab('factcheck', false);
        renderFactCheck();
        openFactcheckDetail('ad', fcid);
        return;
      }
      var gdb = e.target.closest('[data-goto-debate]');
      if (gdb) {
        var dbid = gdb.getAttribute('data-goto-debate');
        closeModal();
        state.fcKind = 'debate'; state.fcLevel = 'all'; state.fcField = 'all'; state.fcQuery = ''; state.fcShown = 999;
        var dsearch = $('#fc-search'); if (dsearch) dsearch.value = '';
        setTab('factcheck', false);
        renderFactCheck();
        openFactcheckDetail('debate', dbid);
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

  // ═══════════════════════════════════════════════════════════════
  // v2.0 — 📚 공식 전체 사전 (식약처 화장품 원료 ~22,000건 + 사용제한 원료
  //        + 식품안전나라 건강기능식품 원료) · 🧴 전성분 복붙 파서
  //        · 🌍 Open Beauty Facts 제품명 검색
  //        ※ 공식 JSON 은 이 탭/파서를 열 때만 fetch() 로 1회 로드(메모리 캐시)
  // ═══════════════════════════════════════════════════════════════
  var OFF = {
    cos: null, res: null, hf: null,
    otc: null, otcHay: null, otcLoading: null, otcError: null,
    loading: null, error: null,
    cosHay: null, cosDeep: null, cosRes: null, cosKeyMap: null,
    resByKo: null, resByEn: null, resByCas: null,
    hfHay: null, hfDeep: null,
    deepKeyMap: null
  };
  var OFF_SUB = 'cosmetics';
  var OFF_COS_PAGE_SIZE = 48;
  var OFF_HF_PAGE_SIZE = 24;
  var OFF_OTC_PAGE_SIZE = 24;
  var offState = {
    cosQuery: '', cosRestrict: false, cosPage: 1,
    hfQuery: '', hfPage: 1,
    otcQuery: '', otcPage: 1,
    obfQuery: '', obfPage: 1, obfCount: 0, obfPageCount: 1, obfResults: null,
    obfLoading: false, obfError: null, obfLive: null,
    parsed: null, parsedProduct: '', parsedText: ''
  };
  var OFF_OBF_ENDPOINT = 'https://world.openbeautyfacts.org/cgi/search.pl';
  var OFF_OBF_FIELDS = 'code,product_name,product_name_ko,brands,quantity,image_front_small_url,ingredients_text,ingredients_text_ko';

  // 공식 사전 → 라벨 랩 심층 DB(226종) 수동 보정 별칭 (공식 표준명 기준)
  var DEEP_EXTRA_ALIASES = {
    tea_tree_oil: ['티트리잎', '티트리잎오일', '티트리잎수', '티트리추출물', '멜라루카알터니폴리아잎오일', 'Melaleuca Alternifolia Leaf Oil'],
    hyaluronic_acid: ['소듐하이알루로네이트', '하이드롤라이즈드하이알루로닉애씨드', '하이알루로닉애씨드', '소듐하이알루로네이트크로스폴리머', '하이드록시프로필트라이모늄하이알루로네이트', '소듐아세틸레이티드하이알루로네이트'],
    ceramide: ['세라마이드엔피', '세라마이드에이피', '세라마이드에이에스', '세라마이드에이지', '세라마이드이오피', '세라마이드엔에스', '세라마이드3', 'Ceramide NP', 'Ceramide AP', 'Ceramide AS', 'Ceramide EOP', 'Ceramide NS', 'Ceramide NG'],
    argireline: ['아세틸헥사펩타이드-8'],
    palmitoyl_pentapeptide: ['팔미토일펜타펩타이드-4'],
    vit_c_ascorbic: ['아스코빅애씨드', '엘아스코빅애씨드'],
    vit_c_derivative: ['소듐아스코빌포스페이트', '마그네슘아스코빌포스페이트', '소듐아스코빌글루코사이드', '아스코빌글루코사이드', '에칠아스코빌에텔', '3-O-에틸아스코빅애씨드', '테트라헥실데실아스코베이트', '아스코빌팔미테이트', '맥시딜릴테트라데실아스코베이트'],
    exosome: ['엑소좀', '연어정소엑소좀', '대구정소엑소좀', '우유엑소좀'],
    centella: ['병풀추출물', '센텔라아시아티카추출물', '병풀잎추출물'],
    green_tea: ['녹차추출물', '녹차', '카멜리아시넨시스잎추출물'],
    aloe_vera: ['알로에베라잎즙', '알로에베라잎추출물', '알로에베라잎수'],
    witch_hazel: ['위치하젤추출물', '위치하젤', '하마멜리스버지니아나추출물'],
    rosehip_oil: ['로즈힙열매오일', '로즈힙열매추출물', '로즈힙꽃오일'],
    snail_mucin: ['달팽이점액여과물'],
    panthenol: ['덱스판테놀', '판테놀', '디판테놀'],
    glutathione_topical: ['글루타티온'],
    tretinoin: ['트레티노인', '레티노익애씨드'],
    adapalene: ['아다팔렌'],
    tazarotene: ['타자로틴'],
    azelaic_acid: ['아젤라익애씨드'],
    benzoyl_peroxide: ['벤조일퍼옥사이드'],
    hydroquinone: ['하이드로퀴논'],
    peptides: ['팔미토일트라이펩타이드-1', '팔미토일테트라펩타이드-7'],
    pdrn: ['피디알엔', '폴리데옥시리보뉴클레오티드'],
    minoxidil: ['미녹시딜'],
    retinyl_palmitate: ['레티닐팔미테이트', '레티닐아세테이트', '레티닐리놀리에이트'],
    hpr: ['하이드록시피나콜론레티노에이트'],
    bakuchiol: ['바쿠치올'],
    madecassoside: ['마데카소사이드'],
    asiaticoside: ['아시아티코사이드'],
    beta_glucan: ['베타글루칸'],
    ectoin: ['엑토인'],
    bisabolol: ['비사보롤'],
    licorice_root: ['감초추출물', '감초뿌리추출물', '글라브리딘'],
    houttuynia: ['어성초추출물', '약모밀추출물'],
    mugwort: ['쑥추출물', '쑥잎추출물'],
    shea_butter: ['시어버터'],
    jojoba_oil: ['호호바오일', '호호바씨오일'],
    cholesterol: ['콜레스테롤'],
    trehalose: ['트레할로스'],
    betaine: ['베타인'],
    glycerin: ['글리세린', '글리세롤'],
    zinc_oxide: ['징크옥사이드'],
    titanium_dioxide: ['티타늄디옥사이드'],
    avobenzone: ['아보벤존', '부틸메톡시다이벤조일메탄'],
    oxybenzone: ['옥시벤존', '벤조페논-3'],
    octinoxate: ['에칠헥실메톡시신나메이트', '옥티녹세이트', '옥틸메톡시신나메이트'],
    tinosorb_s: ['티노소브S', '비스에칠헥실옥시페놀메톡시페닐트리아진'],
    tinosorb_m: ['티노소브M', '메틸렌비스-벤조트리아졸릴테트라메틸부틸페놀'],
    uvinal_a_plus: ['유비눌APlus', '디에칠아미노하이드록시벤조일헥실벤조에이트'],
    sulfur: ['설퍼', '유황'],
    calamine: ['칼라민'],
    ferulic_acid: ['페룰릭애씨드'],
    sodium_pca: ['소듐피씨에이', '소듐피시에이'],
    polyglutamic_acid: ['폴리글루타믹애씨드'],
    linoleic_acid: ['리놀레익애씨드'],
    zinc_pca: ['징크피씨에이'],
    caffeine_topical: ['카페인'],
    lactobacillus_ferment: ['락토바실러스발효용해물', '락토바실러스발효물'],
    phytosphingosine: ['피토스핑고신'],
    panthenyl_triacetate: ['판테닐트라이아세테이트'],
    kojic_acid: ['코직애씨드'],
    urea: ['우레아'],
    allantoin: ['알란토인'],
    squalane: ['스쿠알란', '식물성스쿠알란'],
    adenosine: ['아데노신'],
    niacinamide: ['나이아신아마이드', '니코틴아마이드'],
    alpha_arbutin: ['알파-알부틴', '알부틴'],
    tranexamic_acid: ['트라넥사믹애씨드'],
    salicylic_acid: ['살리실릭애씨드'],
    glycolic_acid: ['글라이콜릭애씨드'],
    lactic_acid: ['락틱애씨드'],
    mandelic_acid: ['만델릭애씨드'],
    gluconolactone: ['글루코노락톤'],
    lactobionic_acid: ['락토바이오닉애씨드'],
    lha: ['카프릴로일살리실릭애씨드'],
    retinol: ['레티놀'],
    retinal: ['레티날'],
    coq10: ['코엔자임Q10', '유비퀴논', '유비퀴놀']
  };

  function offNumComma(n) {
    return String(n == null ? '' : n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function normChem(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* 구형 브라우저 */ }
    s = s.replace(/[（(][^）)]*[）)]/g, ' ').replace(/\[[^\]]*\]/g, ' ');
    s = s.replace(/[™®]/g, '');
    s = s.replace(/[\s\-_·ㆍ•∙・.,;:+'"’‘“”/\\|]/g, '');
    return s;
  }
  function splitSynText(s) {
    if (!s) return [];
    return String(s).split(/[;,\n]/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 2; });
  }
  function buildDeepKeyMap() {
    if (OFF.deepKeyMap) return OFF.deepKeyMap;
    var map = Object.create(null);
    function add(k, id) {
      k = normChem(k);
      if (!k || k.length < 2) return;
      if (!map[k]) map[k] = [];
      if (map[k].indexOf(id) < 0) map[k].push(id);
    }
    ING.forEach(function (ing) {
      var keys = [ing.name, ing.nameEn].concat(ing.aliases || [], EXTRA_ALIASES[ing.id] || [], DEEP_EXTRA_ALIASES[ing.id] || []);
      [ing.name, ing.nameEn].forEach(function (nm) {
        String(nm).replace(/[（(][^）)]*[）)]/g, ' ').split(/[·/,]/).forEach(function (x) { keys.push(x); });
        (String(nm).match(/[（(][^）)]*[）)]/g) || []).forEach(function (x) { keys.push(x.replace(/[（）()]/g, '')); });
      });
      keys.forEach(function (k) { add(k, ing.id); });
    });
    OFF.deepKeyMap = map;
    return map;
  }
  function pickDeep(ids, preferSkin) {
    if (!ids || !ids.length) return null;
    if (ids.length === 1) return ids[0];
    var want = null;
    ids.forEach(function (id) {
      if (want) return;
      var ing = ING_BY_ID[id];
      if (!ing) return;
      var cats = ing.categories || [];
      if (preferSkin === true && cats.indexOf('skin') >= 0) want = id;
      else if (preferSkin === false && cats.indexOf('supp') >= 0) want = id;
      else if (preferSkin === null) want = id;
    });
    return want || ids[0];
  }
  function addToMap(map, k, v) {
    if (!k) return;
    if (!map[k]) map[k] = [];
    if (map[k].indexOf(v) < 0) map[k].push(v);
  }

  function fetchOfficialJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' · ' + url);
      return r.json();
    });
  }

  function buildOfficialIndexes() {
    var deepMap = buildDeepKeyMap();
    // 1) 사용제한 원료 인덱스
    var rKoName = Object.create(null), rEnName = Object.create(null), rCas = Object.create(null), rSyn = Object.create(null);
    var resItems = OFF.res.items || [];
    function addNameParts(map, text, idx) {
      addToMap(map, normChem(text), idx);
      splitSynText(text).forEach(function (x) { addToMap(map, normChem(x), idx); });
    }
    resItems.forEach(function (it, idx) {
      // 주의: 사용제한 원료의 표준명은 쉼표로 구분된 괄호성 별칭이 아니라 '한 염류의 전체 이름'인 경우가 있어
      // (예: 'Citric acid, ammonium nickel salt') 쉼표 분할을 하지 않고 전체 문자열로만 매칭한다.
      addToMap(rKoName, normChem(it[0]), idx);
      addToMap(rEnName, normChem(it[1]), idx);
      if (it[2]) addToMap(rCas, normChem(it[2]), idx);
      splitSynText(it[3]).forEach(function (s) { addToMap(rSyn, normChem(s), idx); });
    });
    OFF.resByKo = rKoName; OFF.resByEn = rEnName; OFF.resByCas = rCas; OFF.resBySyn = rSyn;

    // 2) 화장품 원료 사전 인덱스
    var cosItems = OFF.cos.items || [];
    var n = cosItems.length;
    var hay = new Array(n), deep = new Array(n), resHit = new Array(n);
    var keyMap = Object.create(null);
    for (var i = 0; i < n; i++) {
      var it = cosItems[i];
      var ko = it[0], en = it[1], cas = it[2], orig = it[3], syn = it[4];
      hay[i] = (ko + ' ' + en + ' ' + cas + ' ' + syn + ' ' + orig).toLowerCase();
      var dIds = deepMap[normChem(ko)] || deepMap[normChem(en)] || null;
      if (!dIds && en) {
        var enParts = splitSynText(en);
        for (var e = 0; e < enParts.length && !dIds; e++) dIds = deepMap[normChem(enParts[e])] || null;
      }
      if (!dIds && syn) {
        var syns = splitSynText(syn);
        for (var s = 0; s < syns.length && !dIds; s++) dIds = deepMap[normChem(syns[s])] || null;
      }
      deep[i] = dIds ? pickDeep(dIds, true) : null;
      // 제한/금지 매칭 (이름·CAS 우선 → 없을 때만 이명)
      var rk = normChem(ko), re = normChem(en), rc = normChem(cas);
      var rh = rKoName[rk] || rEnName[re] || (rc ? rCas[rc] : null) || rSyn[rk] || rSyn[re] || null;
      resHit[i] = rh ? rh[0] : -1;

      addNameParts(keyMap, ko, i);
      addNameParts(keyMap, en, i);
      if (syn) splitSynText(syn).forEach(function (x) { addToMap(keyMap, normChem(x), i); });
    }
    OFF.cosHay = hay; OFF.cosDeep = deep; OFF.cosRes = resHit; OFF.cosKeyMap = keyMap;

    // 3) 건강기능식품 원료 인덱스
    var hfItems = OFF.hf.items || [];
    var hHay = new Array(hfItems.length), hDeep = new Array(hfItems.length);
    var deepKeys = Object.keys(deepMap);
    for (var j = 0; j < hfItems.length; j++) {
      var h = hfItems[j];
      hHay[j] = [h.name, h.recogNo, h.function, h.intake, h.caution, h.date].join(' ').toLowerCase();
      var hn = normChem(h.name);
      var hd = deepMap[hn] || null;
      if (!hd) {
        // 포함 관계로 보수적 매칭 (긴 키 우선)
        var best = null;
        for (var k = 0; k < deepKeys.length; k++) {
          var dk = deepKeys[k];
          if (dk.length >= 3 && hn.indexOf(dk) >= 0 && (!best || dk.length > best.length)) best = dk;
        }
        if (best) hd = deepMap[best];
      }
      hDeep[j] = hd ? pickDeep(hd, false) : null;
    }
    OFF.hfHay = hHay; OFF.hfDeep = hDeep;
  }

  function renderOfficialLoadState() {
    var loading = $('#official-loading'), errBox = $('#official-error'), count = $('#official-count');
    if (loading) loading.hidden = !OFF.loading;
    if (errBox) {
      if (OFF.error && !OFF.cos) {
        errBox.hidden = false;
        errBox.innerHTML = '⚠️ 공식 사전 데이터를 불러오지 못했어요. (' + esc(String(OFF.error.message || OFF.error)) + ')' +
          '<br><small>네트워크 연결을 확인하거나 잠시 후 다시 시도해 주세요. <code>file://</code> 로 직접 연 경우 로컬 서버(HTTP)로 열어야 데이터를 불러올 수 있습니다.</small>' +
          '<br><button type="button" class="btn tiny primary" id="official-retry">↻ 다시 시도</button>';
        var rb = $('#official-retry');
        if (rb) rb.addEventListener('click', function () { OFF.error = null; ensureOfficialData(); });
      } else {
        errBox.hidden = true; errBox.innerHTML = '';
      }
    }
    if (count) {
      if (OFF.cos && OFF.hf) {
        count.textContent = '화장품 ' + offNumComma(OFF.cos.items.length) + ' · 제한 ' + offNumComma(OFF.res.items.length) + ' · 건기식 ' + offNumComma(OFF.hf.items.length) + (OFF.otc ? ' · 의약품 ' + offNumComma(OFF.otc.items.length) : '');
      } else if (OFF.loading) {
        count.textContent = '공식 사전 불러오는 중…';
      } else if (OFF.error) {
        count.textContent = '불러오기 실패';
      } else {
        count.textContent = '불러오기 전';
      }
    }
  }

  function ensureOfficialData() {
    if (OFF.cos) return Promise.resolve();
    if (OFF.loading) return OFF.loading;
    OFF.error = null;
    OFF.loading = Promise.all([
      fetchOfficialJson('data/official-cosmetics.json'),
      fetchOfficialJson('data/official-cosmetic-restrictions.json'),
      fetchOfficialJson('data/official-health-foods.json')
    ]).then(function (arr) {
      OFF.cos = arr[0]; OFF.res = arr[1]; OFF.hf = arr[2];
      buildOfficialIndexes();
      OFF.loading = null;
      renderOfficialLoadState();
      renderOfficialAll();
      if (offState.parsedText) runCosParser();
      return true;
    }).catch(function (err) {
      OFF.error = err;
      OFF.loading = null;
      renderOfficialLoadState();
      return false;
    });
    renderOfficialLoadState();
    return OFF.loading;
  }

  function onOfficialTabEnter() {
    ensureOfficialData();
    updateOfficialSubtabs();
  }

  function updateOfficialSubtabs() {
    $$('#official-subtabs .pill-tab').forEach(function (b) {
      var on = b.getAttribute('data-off-tab') === OFF_SUB;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('#tab-official .official-pane').forEach(function (p) {
      p.classList.toggle('active', p.id === 'off-pane-' + OFF_SUB);
    });
  }
  function onOfficialSubEnter() {
    if (OFF_SUB === 'cosmetics') { renderOfficialCos(); }
    else if (OFF_SUB === 'health') { renderOfficialHf(); }
    else if (OFF_SUB === 'otc') { ensureOtcData(); }
    else if (OFF_SUB === 'dsld') { renderDsld(); }
    else if (OFF_SUB === 'obf') { renderObf(); }
    else if (OFF_SUB === 'myprod') { renderMyProducts(); }
  }

  // ── 공통: 제한/금지 원료 디코딩 ──
  function decodeResRow(row) {
    return {
      c: OFF.res.countries[row[0]] || '',
      t: OFF.res.types[row[1]] || '',
      p: row[2] >= 0 ? (OFF.res.p[row[2]] || '') : '',
      l: row[3] >= 0 ? (OFF.res.l[row[3]] || '') : ''
    };
  }
  function resInfo(ridx) {
    var it = OFF.res.items[ridx];
    var rows = it[6].map(decodeResRow);
    var banRows = rows.filter(function (r) { return r.t.indexOf('금지') >= 0; });
    var limRows = rows.filter(function (r) { return r.t.indexOf('한도') >= 0; });
    var korea = rows.filter(function (r) { return r.c === '한국'; })[0] || null;
    return { idx: ridx, nameKo: it[0], nameEn: it[1], cas: it[2], synth: it[3], blocked: !!it[4], rows: rows, banRows: banRows, limRows: limRows, korea: korea };
  }
  function resCountryBrief(rows) {
    var names = [];
    rows.forEach(function (r) { if (r.c && names.indexOf(r.c) < 0) names.push(r.c); });
    names.sort(function (a, b) { if (a === '한국') return -1; if (b === '한국') return 1; return 0; });
    if (!names.length) return '';
    if (names.length <= 3) return names.join('·');
    return names.slice(0, 3).join('·') + ' 외 ' + (names.length - 3) + '개국';
  }
  function resKoreaDetail(info) {
    if (info.korea) return (info.korea.l || info.korea.p || '');
    var withText = info.rows.filter(function (r) { return r.l || r.p; })[0];
    return withText ? (withText.l || withText.p) : '';
  }
  function cosRestrictionIds(idx) {
    var it = OFF.cos.items[idx];
    if (!it) return [];
    var out = [];
    var ko = normChem(it[0]), en = normChem(it[1]), cas = normChem(it[2]);
    var sets = [OFF.resByKo[ko], OFF.resByEn[en], it[2] ? OFF.resByCas[cas] : null];
    sets.forEach(function (hit) {
      if (hit) hit.forEach(function (ri) { if (out.indexOf(ri) < 0) out.push(ri); });
    });
    if (!out.length) {
      [OFF.resBySyn[ko], OFF.resBySyn[en]].forEach(function (hit) {
        if (hit) hit.forEach(function (ri) { if (out.indexOf(ri) < 0) out.push(ri); });
      });
    }
    return out;
  }

  // ── 서브탭 1: 화장품 원료 전체 ──
  function officialCosFiltered() {
    var q = offState.cosQuery.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    var restrict = offState.cosRestrict;
    var items = OFF.cos.items, hay = OFF.cosHay, res = OFF.cosRes;
    var out = [];
    for (var i = 0; i < items.length; i++) {
      if (restrict && res[i] < 0) continue;
      if (tokens.length) {
        var h = hay[i], ok = true;
        for (var t = 0; t < tokens.length; t++) { if (h.indexOf(tokens[t]) < 0) { ok = false; break; } }
        if (!ok) continue;
      }
      out.push(i);
    }
    return out;
  }

  function cosCardHtml(idx) {
    var it = OFF.cos.items[idx];
    var ko = it[0], en = it[1], cas = it[2], orig = it[3], syn = it[4];
    var deepId = OFF.cosDeep[idx];
    var rids = cosRestrictionIds(idx);
    var infos = rids.map(resInfo);
    var hasBan = infos.some(function (x) { return x.banRows.length > 0; });
    var hasLimit = infos.some(function (x) { return x.limRows.length > 0; });
    var badges = '';
    infos.forEach(function (x) {
      if (x.banRows.length) badges += '<span class="off-badge ban">배합금지 · ' + esc(resCountryBrief(x.banRows)) + '</span>';
      if (x.limRows.length) badges += '<span class="off-badge limit">배합한도 · ' + esc(resCountryBrief(x.limRows)) + '</span>';
    });
    var detailHtml = '';
    if (infos.length) {
      var lis = '';
      infos.forEach(function (x) {
        var rows = x.rows.slice().sort(function (a, b) {
          if (a.c === '한국' && b.c !== '한국') return -1;
          if (b.c === '한국' && a.c !== '한국') return 1;
          var ab = a.t.indexOf('금지') >= 0 ? 0 : 1, bb = b.t.indexOf('금지') >= 0 ? 0 : 1;
          return ab - bb;
        });
        rows.forEach(function (r) {
          var txt = (r.l || r.p || '');
          lis += '<li' + (r.c === '한국' ? ' class="ko"' : '') + '><b>' + esc(r.c || '—') + '</b> · ' + esc(r.t || '—') +
            (txt ? '<span class="off-rl">' + esc(txt) + '</span>' : '') + '</li>';
        });
      });
      detailHtml = '<details class="off-restrict"><summary>⚠️ 배합제한·금지 상세 — 국가별 단서조항·제한사항 보기 (' + esc(infos.map(function (x) { return x.nameKo; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' / ')) + ')</summary><ul>' + lis + '</ul></details>';
    }
    var meta = '';
    if (cas) meta += '<span>CAS ' + esc(cas) + '</span>';
    if (syn) meta += '<span>이명 ' + esc(syn.length > 70 ? syn.slice(0, 70) + '…' : syn) + '</span>';
    return '<article class="off-card' + (hasBan ? ' has-ban' : (hasLimit ? ' has-limit' : '')) + '" data-off-cos-idx="' + idx + '">' +
      '<div class="off-card-head"><b class="off-name">' + esc(ko) + '</b>' + (en ? '<span class="off-en">' + esc(en) + '</span>' : '') + '</div>' +
      (meta ? '<div class="off-meta">' + meta + '</div>' : '') +
      (orig ? '<p class="off-origin">' + esc(orig) + '</p>' : '') +
      '<div class="off-badges">' +
      (badges || '<span class="off-badge info">제한·금지 목록 없음</span>') +
      (deepId ? '<button type="button" class="off-deep-btn" data-open-ing="' + esc(deepId) + '">🔬 심층 분석 보기 →</button>' : '') +
      '</div>' + detailHtml + '</article>';
  }

  function renderPager(sel, page, pages, kind) {
    var box = $(sel);
    if (!box) return;
    if (pages <= 1) { box.innerHTML = ''; return; }
    var nums = [];
    var start = Math.max(1, page - 2), end = Math.min(pages, page + 2);
    if (start > 1) { nums.push(1); if (start > 2) nums.push('…'); }
    for (var p = start; p <= end; p++) nums.push(p);
    if (end < pages) { if (end < pages - 1) nums.push('…'); nums.push(pages); }
    var html = '<button type="button" data-pg-kind="' + kind + '" data-pg="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>‹ 이전</button>';
    nums.forEach(function (n) {
      if (n === '…') html += '<span class="pager-gap">…</span>';
      else html += '<button type="button" class="' + (n === page ? 'active' : '') + '" data-pg-kind="' + kind + '" data-pg="' + n + '">' + n + '</button>';
    });
    html += '<button type="button" data-pg-kind="' + kind + '" data-pg="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>다음 ›</button>';
    html += '<span class="pager-info">' + page + ' / ' + pages + '페이지</span>';
    box.innerHTML = html;
  }

  function renderOfficialCos() {
    if (!OFF.cos) return;
    var list = officialCosFiltered();
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / OFF_COS_PAGE_SIZE));
    if (offState.cosPage > pages) offState.cosPage = pages;
    if (offState.cosPage < 1) offState.cosPage = 1;
    var start = (offState.cosPage - 1) * OFF_COS_PAGE_SIZE;
    var pageItems = list.slice(start, start + OFF_COS_PAGE_SIZE);
    var q = offState.cosQuery.trim();
    var cnt = $('#off-cos-count');
    if (cnt) {
      cnt.innerHTML = '공식 화장품 원료 <b>' + offNumComma(OFF.cos.items.length) + '건</b> 중 <b>' + offNumComma(total) + '건</b>' +
        (q ? ' · 검색 “' + esc(q) + '”' : '') + (offState.cosRestrict ? ' · 배합제한/금지 원료만' : '') +
        ' · ' + offState.cosPage + '/' + pages + '페이지' +
        (OFF.cos.meta && OFF.cos.meta.totalCount ? ' <span class="off-hint">(원천 ' + offNumComma(OFF.cos.meta.totalCount) + '행)</span>' : '');
    }
    var box = $('#off-cos-list');
    if (box) {
      box.innerHTML = pageItems.length ? pageItems.map(cosCardHtml).join('') :
        '<div class="empty-state off-empty">조건에 맞는 화장품 원료가 없어요. 검색어를 바꾸거나 필터를 초기화해 보세요.<br><button type="button" class="chip mini" id="off-cos-reset2">↺ 검색·필터 초기화</button></div>';
      var r2 = $('#off-cos-reset2');
      if (r2) r2.addEventListener('click', resetOfficialCosFilters);
    }
    renderPager('#off-cos-pager', offState.cosPage, pages, 'cos');
  }
  function resetOfficialCosFilters() {
    offState.cosQuery = ''; offState.cosRestrict = false; offState.cosPage = 1;
    var si = $('#off-cos-search'); if (si) si.value = '';
    var tg = $('#off-cos-restrict-toggle'); if (tg) tg.checked = false;
    renderOfficialCos();
  }

  // ── 서브탭 2: 건강기능식품 원료 ──
  function officialHfFiltered() {
    var q = offState.hfQuery.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    var hay = OFF.hfHay, out = [];
    for (var i = 0; i < hay.length; i++) {
      if (tokens.length) {
        var h = hay[i], ok = true;
        for (var t = 0; t < tokens.length; t++) { if (h.indexOf(tokens[t]) < 0) { ok = false; break; } }
        if (!ok) continue;
      }
      out.push(i);
    }
    return out;
  }
  function hfDateText(d) {
    d = String(d || '');
    return d.length === 8 ? d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8) : d;
  }
  function hfCardHtml(i) {
    var x = OFF.hf.items[i];
    var deepId = OFF.hfDeep[i];
    var bounds = '';
    if (x.min != null && x.max != null) {
      if (x.min === x.max) bounds = '<span class="off-bound">1일 ' + offNumComma(x.min) + ' ' + esc(x.unit || '') + '</span>';
      else bounds = '<span class="off-bound">하한 ' + offNumComma(x.min) + ' ' + esc(x.unit || '') + '</span><span class="off-bound">상한 ' + offNumComma(x.max) + ' ' + esc(x.unit || '') + '</span>';
    }
    return '<article class="off-card off-hf-card" data-off-hf-idx="' + i + '">' +
      '<div class="off-card-head"><b class="off-name">' + esc(x.name) + '</b></div>' +
      '<div class="off-meta"><span>개별인정형</span>' + (x.recogNo ? '<span>인정번호 ' + esc(x.recogNo) + '</span>' : '') + (x.date ? '<span>인정일 ' + esc(hfDateText(x.date)) + '</span>' : '') + '</div>' +
      (x.function ? '<p class="off-func">🧬 ' + esc(x.function) + '</p>' : '') +
      '<p class="off-intake"><b>1일 섭취량</b> ' + (x.intake && x.intake !== '.' ? esc(x.intake) : '<small>공식 데이터에 미기재</small>') + (bounds ? '<span class="off-intake-bounds">' + bounds + '</span>' : '') + '</p>' +
      (x.caution && x.caution !== '-' ? '<p class="off-caution">⚠️ 섭취 시 주의사항: ' + esc(x.caution) + '</p>' : '') +
      '<div class="off-badges">' + (deepId ? '<button type="button" class="off-deep-btn" data-open-ing="' + esc(deepId) + '">🔬 심층 분석 보기 →</button>' : '') + '</div>' +
      '</article>';
  }
  function renderOfficialHf() {
    if (!OFF.hf) return;
    var list = officialHfFiltered();
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / OFF_HF_PAGE_SIZE));
    if (offState.hfPage > pages) offState.hfPage = pages;
    if (offState.hfPage < 1) offState.hfPage = 1;
    var start = (offState.hfPage - 1) * OFF_HF_PAGE_SIZE;
    var pageItems = list.slice(start, start + OFF_HF_PAGE_SIZE);
    var q = offState.hfQuery.trim();
    var cnt = $('#off-hf-count');
    if (cnt) {
      cnt.innerHTML = '건강기능식품 기능성 원료(개별인정형) <b>' + offNumComma(OFF.hf.items.length) + '건</b> 중 <b>' + offNumComma(total) + '건</b>' +
        (q ? ' · 검색 “' + esc(q) + '”' : '') + ' · ' + offState.hfPage + '/' + pages + '페이지' +
        ' <span class="off-hint">원천 ' + offNumComma((OFF.hf.meta && OFF.hf.meta.totalCount) || OFF.hf.items.length) + '행 · 고시형 원료 API는 활용신청 미승인으로 미수록</span>';
    }
    var box = $('#off-hf-list');
    if (box) {
      box.innerHTML = pageItems.length ? pageItems.map(hfCardHtml).join('') :
        '<div class="empty-state off-empty">조건에 맞는 건강기능식품 원료가 없어요. 다른 검색어를 입력하거나 <button type="button" class="chip mini" id="off-hf-reset2">↺ 검색 초기화</button> 해 보세요.</div>';
      var r2 = $('#off-hf-reset2');
      if (r2) r2.addEventListener('click', function () { offState.hfQuery = ''; offState.hfPage = 1; var si = $('#off-hf-search'); if (si) si.value = ''; renderOfficialHf(); });
    }
    renderPager('#off-hf-pager', offState.hfPage, pages, 'hf');
  }

  // ── 서브탭 3: Open Beauty Facts 제품명 검색 ──
  function renderObfStatus() {
    var st = $('#obf-status');
    if (!st) return;
    if (offState.obfLoading) {
      st.className = 'obf-status loading';
      st.textContent = '🌍 Open Beauty Facts에서 “' + offState.obfQuery + '” 제품을 찾는 중…';
      return;
    }
    if (offState.obfError) {
      st.className = 'obf-status error';
      st.textContent = '⚠️ Open Beauty Facts에 연결하지 못했어요 (' + (offState.obfError.message || offState.obfError) + '). 잠시 후 다시 검색하거나, 제품 뒷면의 전성분을 위 전성분 복붙 파서에 직접 붙여넣어 분석해 주세요.';
      return;
    }
    if (offState.obfResults == null) {
      st.className = 'obf-status';
      st.textContent = '브랜드·제품명을 영어/브랜드 표기로 검색해 보세요. 예: La Roche-Posay Cicaplast · CeraVe · The Ordinary';
      return;
    }
    if (!offState.obfResults.length) {
      st.className = 'obf-status none';
      st.textContent = '“' + offState.obfQuery + '” 검색 결과가 없어요. Open Beauty Facts는 해외·글로벌 브랜드 위주의 무료 공개 DB라 국내 신제품·중소 브랜드는 없을 수 있어요. 브랜드/영문명으로 다시 검색하거나, 전성분을 위 전성분 복붙 파서에 직접 붙여넣어 주세요.';
      return;
    }
    st.className = 'obf-status';
    var from = (offState.obfPage - 1) * 24 + 1;
    var to = Math.min(offState.obfPage * 24, offState.obfCount || offState.obfResults.length);
    st.textContent = '🌍 Open Beauty Facts · 전체 ' + offNumComma(offState.obfCount) + '개 제품 중 ' + from + '–' + to + ' 표시 · 제품을 고르면 등록된 전성분을 파서로 자동 분석합니다.';
  }
  function renderObf() {
    renderObfStatus();
    var box = $('#obf-results');
    if (!box) return;
    var list = offState.obfResults || [];
    box.innerHTML = list.map(function (p, idx) {
      var name = p.product_name || p.product_name_ko || '이름 미상 제품';
      var img = p.image_front_small_url;
      var ing = p.ingredients_text || p.ingredients_text_ko || '';
      return '<article class="obf-card-item" data-obf-idx="' + idx + '">' +
        '<div class="obf-thumb">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(name) + ' 제품 사진" loading="lazy" referrerpolicy="no-referrer">' : '<span class="obf-noimg">사진 없음</span>') + '</div>' +
        '<span class="obf-brand">' + esc(p.brands || '브랜드 미상') + '</span>' +
        '<div class="obf-name">' + esc(name) + '</div>' +
        (p.quantity ? '<div class="obf-qty">' + esc(p.quantity) + '</div>' : '') +
        (ing ? '<div class="obf-ing-preview">' + esc(ing) + '</div>' : '<div class="obf-ing-none">등록된 전성분 정보가 없어요 — 클릭 시 상세 API를 다시 확인합니다</div>') +
        '<button type="button" class="obf-pick" data-obf-pick="' + idx + '">🧴 전성분 파서로 분석 →</button>' +
        '</article>';
    }).join('');
    var more = $('#obf-more');
    if (more) {
      more.innerHTML = (offState.obfPage < offState.obfPageCount)
        ? '<button type="button" class="chip mini" id="obf-more-btn">＋ 더 보기 (' + offState.obfPage + ' / ' + offState.obfPageCount + '페이지)</button>'
        : '';
      var mb = $('#obf-more-btn');
      if (mb) mb.addEventListener('click', function () { obfFetch(offState.obfPage + 1); });
    }
    var clear = $('#obf-clear-btn');
    if (clear) clear.hidden = !offState.obfQuery && offState.obfResults == null;
  }
  function obfFetch(page) {
    var q = offState.obfQuery;
    if (!q) return;
    offState.obfLoading = true; offState.obfError = null;
    renderObf();
    var url = OFF_OBF_ENDPOINT + '?search_terms=' + encodeURIComponent(q) +
      '&search_simple=1&action=process&json=1&page_size=24&page=' + encodeURIComponent(page) +
      '&fields=' + encodeURIComponent(OFF_OBF_FIELDS);
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      offState.obfLoading = false;
      offState.obfCount = Number(data.count || 0);
      offState.obfPageCount = Math.max(1, Number(data.page_count || 1));
      offState.obfPage = Number(data.page || page);
      offState.obfResults = Array.isArray(data.products) ? data.products : [];
      renderObf();
    }).catch(function (err) {
      offState.obfLoading = false;
      offState.obfError = err;
      offState.obfResults = [];
      renderObf();
    });
  }
  function obfSearch() {
    var inp = $('#obf-search');
    var q = inp ? inp.value.trim() : '';
    if (!q) { toast('검색할 브랜드·제품명을 입력해 주세요'); if (inp) inp.focus(); return; }
    offState.obfQuery = q; offState.obfPage = 1; offState.obfResults = null; offState.obfCount = 0; offState.obfPageCount = 1;
    obfFetch(1);
  }
  function obfPick(idx) {
    var p = (offState.obfResults || [])[idx];
    if (!p) return;
    var title = (p.brands ? String(p.brands).trim() + ' · ' : '') + String(p.product_name || p.product_name_ko || '제품');
    var fallback = p.ingredients_text_ko || p.ingredients_text || '';
    function apply(text, note) {
      var ta = $('#cos-parser-text');
      if (!text || !String(text).trim()) {
        toast('이 제품은 전성분 정보가 등록되어 있지 않아요 — 직접 붙여넣어 주세요');
        if (ta) { ta.focus(); ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      if (ta) ta.value = text;
      offState.parsedProduct = '🌍 Open Beauty Facts · ' + title + (note ? ' (' + note + ')' : '');
      runCosParser();
      var card = $('#cos-parser-card');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('전성분을 파서로 불러왔어요');
    }
    if (p.code) {
      var detailUrl = 'https://world.openbeautyfacts.org/api/v2/product/' + encodeURIComponent(p.code) + '.json?fields=' + encodeURIComponent('code,product_name,product_name_ko,ingredients_text,ingredients_text_en,ingredients_text_ko');
      fetch(detailUrl).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
        var pr = (j && j.product) || {};
        if (pr.ingredients_text_ko) return apply(pr.ingredients_text_ko, '한국어 전성분');
        if (pr.ingredients_text_en) return apply(pr.ingredients_text_en, '영문/INCI 전성분');
        if (pr.ingredients_text) return apply(pr.ingredients_text, '원문 전성분');
        apply(fallback, '목록 전성분');
      }).catch(function () { apply(fallback, '목록 전성분'); });
    } else {
      apply(fallback, '목록 전성분');
    }
  }

  // ── 🧴 전성분 복붙 파서 ──
  function splitCosmeticList(text) {
    var src = String(text || '').replace(/\r/g, '\n');
    src = src.replace(/(?:전\s*성분|전체\s*성분|원료\s*성분|INGREDIENTS?|INCI)\s*[:：]?/gi, ' ');
    src = src.replace(/[\u2022\u00B7\u318D\u30FB\u2219\u22C5*]/g, ',');
    src = src.replace(/[;\n|]/g, ',');
    var tokens = [], cur = '', depth = 0;
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (ch === '(' || ch === '[' || ch === '（') depth++;
      if (ch === ')' || ch === ']' || ch === '）') depth = Math.max(0, depth - 1);
      var prev = src[i - 1] || '', next = src[i + 1] || '';
      if (ch === ',' && depth === 0 && !(/\d/.test(prev) && /\d/.test(next))) { tokens.push(cur); cur = ''; continue; }
      cur += ch;
    }
    tokens.push(cur);
    var out = [];
    tokens.forEach(function (t) {
      t = t.replace(/\s+/g, ' ').trim().replace(/^[\-\s]+/, '').replace(/[\s.]+$/, '');
      t = t.replace(/^\d+[).]\s*/, '');
      if (!t || t.length < 2) return;
      if (/^(?:free|from|paraben|sulfate|alcohol|fragrance|dye|phthalate|gluten|oil|silicone)[\s-]*free$/i.test(t)) return;
      if (/^[+\-*/#·.\d\s%]+$/.test(t)) return;
      if (/^(and|or|etc\.?|\&)$/i.test(t)) return;
      if (t.length > 120) t = t.slice(0, 120);
      out.push(t);
    });
    return out;
  }
  function cosmeticLookupKeys(token) {
    var t = String(token || '');
    var keys = [];
    function push(s) {
      var k = normChem(s);
      if (k && k.length >= 1 && keys.indexOf(k) < 0) keys.push(k);
    }
    push(t);
    if (t.indexOf('/') >= 0) t.split('/').forEach(push);
    return keys;
  }
  function lookupOfficialCos(keys) {
    if (!OFF.cosKeyMap) return [];
    for (var i = 0; i < keys.length; i++) {
      var hit = OFF.cosKeyMap[keys[i]];
      if (hit && hit.length) return hit;
    }
    return [];
  }
  function lookupRestrictions(keys) {
    if (!OFF.resByKo) return [];
    var out = [];
    // 1차: 표준명(한/영)·CAS 정확 일치
    keys.forEach(function (k) {
      [OFF.resByKo, OFF.resByEn, OFF.resByCas].forEach(function (m) {
        var hit = m[k];
        if (hit) hit.forEach(function (idx) { if (out.indexOf(idx) < 0) out.push(idx); });
      });
    });
    if (out.length) return out;
    // 2차: 이명(동의어)은 표준명 일치가 없을 때만 사용 (예: 'Salicylic Acid' 이명을 가진 다른 염류 오매칭 방지)
    keys.forEach(function (k) {
      var hit = OFF.resBySyn[k];
      if (hit) hit.forEach(function (idx) { if (out.indexOf(idx) < 0) out.push(idx); });
    });
    return out;
  }
  function analyzeCosToken(token) {
    var keys = cosmeticLookupKeys(token);
    var deepMap = buildDeepKeyMap();
    var deepIds = null;
    for (var i = 0; i < keys.length && !deepIds; i++) { if (deepMap[keys[i]]) deepIds = deepMap[keys[i]]; }
    var deepId = deepIds ? pickDeep(deepIds, true) : null;
    var offIdxs = lookupOfficialCos(keys);
    var resIdxs = lookupRestrictions(keys);
    if (!deepId && !offIdxs.length) {
      var fb = matchParsedIngredient(token);
      if (fb && fb.id) deepId = fb.id;
    }
    var infos = resIdxs.map(resInfo);
    var hasBan = infos.some(function (x) { return x.banRows.length > 0; });
    var hasLimit = infos.some(function (x) { return x.limRows.length > 0; });
    return {
      raw: token, keys: keys, deepId: deepId, offIdxs: offIdxs, resIdxs: resIdxs,
      infos: infos, hasBan: hasBan, hasLimit: hasLimit,
      matched: !!(deepId || offIdxs.length || resIdxs.length)
    };
  }
  function analyzeCosList(tokens) {
    var rows = tokens.map(analyzeCosToken);
    var deepIds = [], dupMap = {};
    rows.forEach(function (r) {
      if (!r.deepId) return;
      if (deepIds.indexOf(r.deepId) < 0) deepIds.push(r.deepId);
      dupMap[r.deepId] = (dupMap[r.deepId] || 0) + 1;
    });
    var dups = Object.keys(dupMap).filter(function (k) { return dupMap[k] > 1; });
    var hits = RULES.filter(function (rule) { return deepIds.indexOf(rule.a) >= 0 && deepIds.indexOf(rule.b) >= 0; });
    hits.sort(function (a, b) { return SEV[a.severity].order - SEV[b.severity].order || a.id.localeCompare(b.id); });
    var banNames = [], limNames = [];
    rows.forEach(function (r) {
      if (r.hasBan && banNames.indexOf(r.raw) < 0) banNames.push(r.raw);
      else if (r.hasLimit && !r.hasBan && limNames.indexOf(r.raw) < 0) limNames.push(r.raw);
    });
    return {
      total: rows.length, rows: rows, deepIds: deepIds, dups: dups, hits: hits,
      deepCount: rows.filter(function (r) { return !!r.deepId; }).length,
      offCount: rows.filter(function (r) { return r.offIdxs.length > 0; }).length,
      restrictCount: rows.filter(function (r) { return r.resIdxs.length > 0; }).length,
      banCount: banNames.length, limitCount: limNames.length,
      unmatched: rows.filter(function (r) { return !r.matched; }).length,
      banNames: banNames, limNames: limNames
    };
  }
  function cosResLineHtml(info) {
    var lines = [];
    if (info.banRows.length) {
      var brief = resCountryBrief(info.banRows);
      var det = resKoreaDetail(info);
      lines.push('<div class="cos-line ban">🚫 <b>배합금지</b> · ' + esc(brief) + (det ? ' — ' + esc(det) : '') + '</div>');
    }
    if (info.limRows.length) {
      var briefL = resCountryBrief(info.limRows);
      var detL = resKoreaDetail(info);
      lines.push('<div class="cos-line limit">⚠️ <b>배합한도</b> · ' + esc(briefL) + (detL ? ' — ' + esc(detL) : '') + '</div>');
    }
    return lines.join('');
  }
  function cosRowHtml(r) {
    var tags = '';
    if (r.deepId) tags += '<span class="cos-tag deep">심층 DB</span>';
    if (r.offIdxs.length) tags += '<span class="cos-tag off">식약처 사전</span>';
    if (r.hasBan) tags += '<span class="cos-tag ban">배합금지</span>';
    else if (r.hasLimit) tags += '<span class="cos-tag limit">배합한도</span>';
    if (!r.matched) tags += '<span class="cos-tag none">미매칭</span>';
    var lines = '';
    if (r.deepId) {
      var ing = ING_BY_ID[r.deepId];
      lines += '<div class="cos-line"><b>🔬 라벨 랩 심층 DB</b>: ' + esc(ing ? ing.name : r.deepId) +
        ' <button type="button" class="btn tiny ghost" data-open-ing="' + esc(r.deepId) + '">심층 분석 보기 →</button></div>';
    }
    if (r.offIdxs.length) {
      var it = OFF.cos.items[r.offIdxs[0]];
      var more = r.offIdxs.length > 1 ? ' <small>외 ' + (r.offIdxs.length - 1) + '건</small>' : '';
      lines += '<div class="cos-line"><b>📚 식약처 사전</b>: ' + esc(it[0]) +
        (it[1] ? ' · ' + esc(it[1]) : '') + (it[2] ? ' · CAS ' + esc(it[2]) : '') + more +
        (it[3] ? '<br><small>기원·정의: ' + esc(it[3]) + '</small>' : '') + '</div>';
    }
    if (r.infos.length) {
      r.infos.forEach(function (info) {
        lines += '<div class="cos-restrict-lines">' + cosResLineHtml(info) + '</div>';
        if (info.rows.length > 1) {
          var lis = info.rows.slice().sort(function (a, b) {
            if (a.c === '한국' && b.c !== '한국') return -1;
            if (b.c === '한국' && a.c !== '한국') return 1;
            return 0;
          }).map(function (rr) {
            var txt = rr.l || rr.p || '';
            return '<li' + (rr.c === '한국' ? ' class="ko"' : '') + '><b>' + esc(rr.c) + '</b> · ' + esc(rr.t) + (txt ? ' — ' + esc(txt) : '') + '</li>';
          }).join('');
          lines += '<details class="cos-detail"><summary>국가별 제한·금지 상세 (' + info.rows.length + '개국)</summary><ul>' + lis + '</ul></details>';
        }
      });
    }
    return '<div class="cos-row' + (r.hasBan ? ' has-ban' : (r.hasLimit ? ' has-limit' : '')) + '">' +
      '<div class="cos-row-head"><span class="cos-row-orig">' + esc(r.raw) + '</span>' + tags + '</div>' +
      (lines ? '<div class="cos-row-lines">' + lines + '</div>' : '') + '</div>';
  }
  function renderCosParserResults() {
    var sumBox = $('#cos-parser-summary'), box = $('#cos-parser-result');
    if (!sumBox || !box) return;
    var res = offState.parsed;
    if (!res) { sumBox.innerHTML = ''; box.innerHTML = ''; return; }
    if (!res.total) {
      sumBox.innerHTML = '';
      box.innerHTML = '<div class="parse-empty">전성분을 찾지 못했어요. 쉼표(,)·줄바꿈·가운뎃점(·)으로 구분된 성분명을 붙여넣어 주세요.</div>';
      return;
    }
    var chips = '<div class="cos-summary-chips">' +
      '<span class="cos-sum-chip total">총 ' + res.total + '개 성분</span>' +
      '<span class="cos-sum-chip deep">🔬 심층 DB ' + res.deepCount + '</span>' +
      '<span class="cos-sum-chip official">📚 식약처 사전 ' + res.offCount + '</span>' +
      (res.banCount ? '<span class="cos-sum-chip ban">🚫 배합금지 ' + res.banCount + '</span>' : '') +
      (res.limitCount ? '<span class="cos-sum-chip limit">⚠️ 배합한도 ' + res.limitCount + '</span>' : '') +
      (res.restrictCount ? '<span class="cos-sum-chip limit">제한·금지 ' + res.restrictCount + '</span>' : '') +
      (res.unmatched ? '<span class="cos-sum-chip none">미매칭 ' + res.unmatched + '</span>' : '') +
      '</div>';
    var productLine = offState.parsedProduct ? '<div class="cos-line" style="margin-bottom:6px"><b>' + esc(offState.parsedProduct) + '</b></div>' : '';
    var warns = '';
    if (res.banNames.length) {
      warns += '<div class="cos-warn-line ban">🚫 배합금지 원료가 포함되어 있어요: ' + esc(res.banNames.join(', ')) + ' — 국가별 규제를 확인하세요.</div>';
    }
    if (res.limNames.length) {
      warns += '<div class="cos-warn-line limit" style="background:var(--warn-bg);border:1px solid var(--warn-line);color:var(--warn);font-weight:700">⚠️ 배합한도 원료 ' + res.limitCount + '종: ' + esc(res.limNames.slice(0, 8).join(', ')) + (res.limNames.length > 8 ? ' 외 ' + (res.limNames.length - 8) + '종' : '') + ' — 제품 유형별 허용 농도를 확인하세요.</div>';
    }
    if (res.hits.length) {
      res.hits.forEach(function (rule) {
        var a = ING_BY_ID[rule.a], b = ING_BY_ID[rule.b];
        warns += '<div class="cos-warn-line ' + esc(rule.severity) + '">' + SEV[rule.severity].emoji + ' ' + esc(rule.title || ((a ? a.name : rule.a) + ' × ' + (b ? b.name : rule.b))) +
          ' — ' + SEV[rule.severity].label + (rule.advice ? ' · ' + esc(rule.advice) : '') + '</div>';
      });
    }
    if (res.dups.length) {
      warns += '<div class="cos-warn-line dup">♻️ 중복 성분: ' + esc(res.dups.map(function (id) { var i = ING_BY_ID[id]; return i ? i.name : id; }).join(', ')) + ' — 같은 성분이 두 번 이상 표기되어 있어요.</div>';
    }
    sumBox.innerHTML = productLine + chips + (warns ? '<div class="cos-warnings">' + warns + '</div>' : '');
    box.innerHTML = '<div class="cos-rows">' + res.rows.map(cosRowHtml).join('') + '</div>' +
      '<p class="official-src-note">공식 출처: 식품의약품안전처 (공공데이터포털 data.go.kr · 식품안전나라) — 공개 데이터 기반 참고용이며 진료·처방을 대체하지 않습니다. 모든 분석은 이 브라우저 안에서만 처리됩니다.</p>';
  }
  function runCosParser() {
    var ta = $('#cos-parser-text');
    var text = ta ? ta.value : '';
    offState.parsedText = text;
    if (!OFF.cos) {
      var box = $('#cos-parser-result'), sumBox = $('#cos-parser-summary');
      if (sumBox) sumBox.innerHTML = '';
      if (box) box.innerHTML = '<div class="parse-empty">공식 사전을 불러오는 중… 잠시 후 자동으로 분석 결과가 표시됩니다.</div>';
      ensureOfficialData();
      return;
    }
    var tokens = splitCosmeticList(text);
    offState.parsed = analyzeCosList(tokens);
    renderCosParserResults();
  }

  // ── 이벤트 바인딩 (v2.0) ──
  var offSearchTimer = null, offHfTimer = null;
  function bindOfficialEvents() {
    var subTabs = $('#official-subtabs');
    if (subTabs) {
      subTabs.addEventListener('click', function (e) {
        var b = e.target.closest('[data-off-tab]');
        if (!b) return;
        OFF_SUB = b.getAttribute('data-off-tab');
        updateOfficialSubtabs();
        onOfficialSubEnter();
      });
    }
    var sec = $('#tab-official');
    if (sec) {
      sec.addEventListener('click', function (e) {
        var oing = e.target.closest('[data-open-ing]');
        if (oing) { openModal(oing.getAttribute('data-open-ing')); return; }
        var pg = e.target.closest('[data-pg-kind]');
        if (pg) {
          var kind = pg.getAttribute('data-pg-kind'), n = Number(pg.getAttribute('data-pg'));
          if (kind === 'cos' && n >= 1) { offState.cosPage = n; renderOfficialCos(); scrollToList('#off-cos-list'); }
          if (kind === 'hf' && n >= 1) { offState.hfPage = n; renderOfficialHf(); scrollToList('#off-hf-list'); }
          if (kind === 'otc' && n >= 1) { offState.otcPage = n; renderOfficialOtc(); scrollToList('#off-otc-list'); }
          return;
        }
        var pick = e.target.closest('[data-obf-pick]');
        if (pick) { obfPick(Number(pick.getAttribute('data-obf-pick'))); return; }
        var otcOpen = e.target.closest('[data-otc-open]');
        if (otcOpen) { openOtcModal(Number(otcOpen.getAttribute('data-otc-open'))); return; }
        var dsldOpen = e.target.closest('[data-dsld-open]');
        if (dsldOpen) { openDsldLabel(dsldOpen.getAttribute('data-dsld-open')); return; }
        var mpAn = e.target.closest('[data-myprod-analyze]');
        if (mpAn) { myProdAnalyze(mpAn.getAttribute('data-myprod-analyze')); return; }
        var mpDel = e.target.closest('[data-myprod-del]');
        if (mpDel) {
          var did = mpDel.getAttribute('data-myprod-del');
          var dp = MY_PRODUCTS.filter(function (x) { return x.id === did; })[0];
          if (!dp) return;
          if (!window.confirm('내 제품 목록에서 “' + dp.name + '”을(를) 삭제할까요?')) return;
          MY_PRODUCTS = MY_PRODUCTS.filter(function (x) { return x.id !== did; });
          saveMyProducts(); renderMyProducts(); toast('내 제품에서 삭제했어요');
          return;
        }
      });
    }
    var cosSearch = $('#off-cos-search');
    if (cosSearch) cosSearch.addEventListener('input', function () {
      clearTimeout(offSearchTimer);
      offSearchTimer = setTimeout(function () { offState.cosQuery = cosSearch.value; offState.cosPage = 1; renderOfficialCos(); }, 140);
    });
    var cosToggle = $('#off-cos-restrict-toggle');
    if (cosToggle) cosToggle.addEventListener('change', function () { offState.cosRestrict = !!cosToggle.checked; offState.cosPage = 1; renderOfficialCos(); });
    var cosReset = $('#off-cos-reset');
    if (cosReset) cosReset.addEventListener('click', resetOfficialCosFilters);

    var hfSearch = $('#off-hf-search');
    if (hfSearch) hfSearch.addEventListener('input', function () {
      clearTimeout(offHfTimer);
      offHfTimer = setTimeout(function () { offState.hfQuery = hfSearch.value; offState.hfPage = 1; renderOfficialHf(); }, 140);
    });

    var runBtn = $('#cos-parser-run');
    if (runBtn) runBtn.addEventListener('click', runCosParser);
    var sampleBtn = $('#cos-parser-sample');
    if (sampleBtn) sampleBtn.addEventListener('click', function () {
      var ta = $('#cos-parser-text');
      if (ta) ta.value = '정제수, 글리세린, 나이아신아마이드, 판테놀, 레티놀, 글라이콜릭애씨드, 살리실릭애씨드, 소듐하이알루로네이트, 1,3-부타디엔, 향료';
      offState.parsedProduct = '';
      runCosParser();
    });
    var clearBtn = $('#cos-parser-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      var ta = $('#cos-parser-text'); if (ta) ta.value = '';
      offState.parsed = null; offState.parsedText = ''; offState.parsedProduct = '';
      renderCosParserResults();
    });

    var obfBtn = $('#obf-search-btn');
    if (obfBtn) obfBtn.addEventListener('click', obfSearch);
    var obfInput = $('#obf-search');
    if (obfInput) obfInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); obfSearch(); } });
    var obfClear = $('#obf-clear-btn');
    if (obfClear) obfClear.addEventListener('click', function () {
      offState.obfQuery = ''; offState.obfResults = null; offState.obfError = null; offState.obfCount = 0; offState.obfLoading = false;
      if (obfInput) obfInput.value = '';
      renderObf();
      if (obfInput) obfInput.focus();
    });

    // v2.1 — 파서: 내 제품에 저장
    var saveToMp = $('#cos-parser-save');
    if (saveToMp) saveToMp.addEventListener('click', saveParserToMyProduct);

    // v2.1 — 📷 사진 OCR (버튼 → 이미지 선택 후에만 tesseract.js lazy-load)
    var ocrPick = $('#ocr-pick-btn');
    var ocrFile = $('#ocr-file');
    if (ocrPick && ocrFile) {
      ocrPick.addEventListener('click', function () { ocrFile.click(); });
      ocrFile.addEventListener('change', function () {
        var f = ocrFile.files && ocrFile.files[0];
        if (f) runOcrFile(f);
        ocrFile.value = '';
      });
    }

    // v2.1 — 💊 e약은요 검색
    var otcTimer = null;
    var otcSearch = $('#off-otc-search');
    if (otcSearch) otcSearch.addEventListener('input', function () {
      clearTimeout(otcTimer);
      otcTimer = setTimeout(function () { offState.otcQuery = otcSearch.value; offState.otcPage = 1; if (OFF.otc) renderOfficialOtc(); }, 140);
    });

    // v2.1 — 🇺🇸 NIH DSLD 검색
    var dsldBtn = $('#dsld-search-btn');
    var dsldInput = $('#dsld-search');
    if (dsldBtn) dsldBtn.addEventListener('click', function () { dsldFetch(dsldInput ? dsldInput.value : '', 0, false); });
    if (dsldInput) dsldInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); dsldFetch(dsldInput.value, 0, false); } });
    var dsldClear = $('#dsld-clear-btn');
    if (dsldClear) dsldClear.addEventListener('click', function () {
      DS.query = ''; DS.items = []; DS.count = 0; DS.error = null; DS.loading = false; DS.lastParams = null; DS.from = 0;
      if (dsldInput) { dsldInput.value = ''; dsldInput.focus(); }
      renderDsld();
    });

    // v2.1 — 📝 내 제품
    var mpAdd = $('#myprod-add'); if (mpAdd) mpAdd.addEventListener('click', addMyProduct);
    var mpFromParser = $('#myprod-from-parser');
    if (mpFromParser) mpFromParser.addEventListener('click', function () {
      var ta = $('#cos-parser-text'); var val = ta ? ta.value.trim() : '';
      var ingEl = $('#myprod-ing');
      if (!val) { toast('파서 입력칸이 비어 있어요. 먼저 전성분을 붙여넣거나 사진으로 읽어 주세요'); if (ta) ta.focus(); return; }
      if (ingEl) ingEl.value = val;
      toast('파서 입력칸의 전성분을 가져왔어요');
    });
    var mpSearch = $('#myprod-search'); if (mpSearch) mpSearch.addEventListener('input', renderMyProducts);
    var mpBackup = $('#myprod-backup'); if (mpBackup) mpBackup.addEventListener('click', myProductsBackup);
    var mpRestore = $('#myprod-restore');
    if (mpRestore) mpRestore.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) myProductsRestore(e.target.files[0]);
      mpRestore.value = '';
    });
  }
  function scrollToList(sel) {
    var el = $(sel);
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }
  function renderOfficialAll() {
    if (!OFF.cos) { renderOfficialLoadState(); return; }
    var ct = $('#offtab-cos-n'); if (ct) ct.textContent = offNumComma(OFF.cos.items.length);
    var ht = $('#offtab-hf-n'); if (ht) ht.textContent = offNumComma(OFF.hf.items.length);
    var ot = $('#offtab-otc-n'); if (ot && OFF.otc) ot.textContent = offNumComma(OFF.otc.items.length);
    renderOfficialLoadState();
    renderOfficialCos();
    renderOfficialHf();
    renderObf();
    renderMyProducts();
    if (OFF.otc) renderOfficialOtc();
    updateOfficialSubtabs();
    onOfficialSubEnter();
  }


  // ═══════════════════════════════════════════════════════════════
  // v2.1 — 💊 국내 의약품(e약은요) · 🇺🇸 NIH DSLD 직구 영양제
  //        · 📷 사진 OCR(브라우저 내 무료) · 📝 내 제품(localStorage)
  // ═══════════════════════════════════════════════════════════════

  // ── 💊 국내 의약품 (e약은요) — 서브탭 처음 열 때 1회 lazy-load ──
  function ensureOtcData() {
    if (OFF.otc) return Promise.resolve();
    if (OFF.otcLoading) return OFF.otcLoading;
    OFF.otcError = null;
    OFF.otcLoading = fetchOfficialJson('data/official-otc-drugs.json').then(function (j) {
      OFF.otc = j;
      OFF.otcHay = (j.items || []).map(function (x) {
        return [x.entp, x.name, x.seq, x.efcy, x.use, x.atpn, x.warn, x.intrc, x.se, x.storage].join(' ').toLowerCase();
      });
      OFF.otcLoading = null;
      renderOtcLoadState();
      var nt = $('#offtab-otc-n'); if (nt) nt.textContent = offNumComma(OFF.otc.items.length);
      renderOfficialOtc();
      renderOfficialLoadState();
      return true;
    }).catch(function (err) {
      OFF.otcError = err; OFF.otcLoading = null;
      renderOtcLoadState();
      return false;
    });
    renderOtcLoadState();
    return OFF.otcLoading;
  }
  function renderOtcLoadState() {
    var ld = $('#otc-loading'), err = $('#otc-error'), cnt = $('#off-otc-count');
    if (ld) ld.hidden = !OFF.otcLoading;
    if (err) {
      if (OFF.otcError && !OFF.otc) {
        err.hidden = false;
        err.innerHTML = '⚠️ 국내 의약품 데이터를 불러오지 못했어요. (' + esc(String(OFF.otcError.message || OFF.otcError)) + ')<br><small>네트워크 연결을 확인하거나 잠시 후 다시 시도해 주세요.</small><br><button type="button" class="btn tiny primary" id="otc-retry">↻ 다시 시도</button>';
        var rb = $('#otc-retry'); if (rb) rb.addEventListener('click', function () { OFF.otcError = null; ensureOtcData(); });
      } else { err.hidden = true; err.innerHTML = ''; }
    }
    if (cnt && !OFF.otc) cnt.textContent = OFF.otcLoading ? '국내 의약품 공식 정보를 불러오는 중…' : '';
  }
  function otcFiltered() {
    if (!OFF.otc) return [];
    var q = (offState.otcQuery || '').trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    var hay = OFF.otcHay, out = [];
    for (var i = 0; i < hay.length; i++) {
      if (!tokens.length) { out.push(i); continue; }
      var h = hay[i], ok = true;
      for (var t = 0; t < tokens.length; t++) { if (h.indexOf(tokens[t]) < 0) { ok = false; break; } }
      if (ok) out.push(i);
    }
    return out;
  }
  function otcCardHtml(i) {
    var x = OFF.otc.items[i];
    return '<article class="off-card otc-card" data-otc-idx="' + i + '">' +
      '<div class="off-card-head"><b class="off-name">' + esc(x.name) + '</b></div>' +
      '<div class="off-meta"><span>🏭 ' + esc(x.entp || '업체명 미기재') + '</span><span>품목기준코드 ' + esc(x.seq) + '</span></div>' +
      (x.efcy ? '<p class="off-origin">💊 ' + esc(x.efcy.length > 110 ? x.efcy.slice(0, 110) + '…' : x.efcy) + '</p>' : '') +
      '<div class="off-badges"><button type="button" class="off-deep-btn" data-otc-open="' + i + '">📄 복용법·주의사항·낱알 사진 보기 →</button></div>' +
      '</article>';
  }
  function renderOfficialOtc() {
    if (!OFF.otc) return;
    var list = otcFiltered();
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / OFF_OTC_PAGE_SIZE));
    if (offState.otcPage > pages) offState.otcPage = pages;
    if (offState.otcPage < 1) offState.otcPage = 1;
    var start = (offState.otcPage - 1) * OFF_OTC_PAGE_SIZE;
    var pageItems = list.slice(start, start + OFF_OTC_PAGE_SIZE);
    var q = (offState.otcQuery || '').trim();
    var cnt = $('#off-otc-count');
    if (cnt) cnt.innerHTML = '국내 의약품(e약은요) <b>' + offNumComma(OFF.otc.items.length) + '건</b> 중 <b>' + offNumComma(total) + '건</b>' +
      (q ? ' · 검색 “' + esc(q) + '”' : '') + ' · ' + offState.otcPage + '/' + pages + '페이지' +
      (OFF.otc.meta && OFF.otc.meta.totalCount ? ' <span class="off-hint">(원천 ' + offNumComma(OFF.otc.meta.totalCount) + '건)</span>' : '');
    var box = $('#off-otc-list');
    if (box) {
      box.innerHTML = pageItems.length ? pageItems.map(otcCardHtml).join('') :
        '<div class="empty-state off-empty">조건에 맞는 의약품이 없어요. 다른 검색어(제품명·업체명·효능)를 입력해 보세요.<br><button type="button" class="chip mini" id="otc-reset2">↺ 검색 초기화</button></div>';
      var r2 = $('#otc-reset2');
      if (r2) r2.addEventListener('click', function () {
        offState.otcQuery = ''; offState.otcPage = 1;
        var si = $('#off-otc-search'); if (si) si.value = '';
        renderOfficialOtc();
      });
    }
    renderPager('#off-otc-pager', offState.otcPage, pages, 'otc');
  }
  function otcTextBlock(title, text) {
    if (!text) return '';
    return '<div class="m-block otc-block"><h4>' + title + '</h4><p>' + esc(text) + '</p></div>';
  }
  function openOtcModal(i) {
    var x = OFF.otc && OFF.otc.items[i];
    if (!x) return;
    var html = '<div class="m-top"><span class="cat-badge major drug">💊 국내 의약품 · 식약처 e약은요</span>' +
      (x.img ? '<span class="mini-badge guide">낱알 사진 있음</span>' : '') + '</div>' +
      '<h3 class="m-name" id="modal-title">' + esc(x.name) + '</h3>' +
      '<div class="m-en">' + esc(x.entp || '업체명 미기재') + ' · 품목기준코드 ' + esc(x.seq) + (x.updateDe ? ' · 최종 변경 ' + esc(x.updateDe) : '') + '</div>' +
      '<div class="otc-photo-row">' +
      (x.img ? '<img class="otc-photo" src="' + esc(x.img) + '" alt="' + esc(x.name) + ' 낱알 사진" loading="lazy" referrerpolicy="no-referrer">' : '<div class="otc-noimg">공식 데이터에 낱알 사진이 없어요</div>') +
      '<p class="otc-photo-note">낱알 사진 출처: 식품의약품안전처 의약품개요정보(e약은요). 사진이 보이지 않으면 공식 원문(data.go.kr 15075057)을 확인하세요.</p></div>' +
      otcTextBlock('💊 효능 · 효과', x.efcy) +
      otcTextBlock('🥄 사용법 · 용법 · 용량', x.use) +
      otcTextBlock('⚠️ 주의사항 경고 (복용 전 꼭 확인)', x.warn) +
      otcTextBlock('⚠️ 주의사항', x.atpn) +
      otcTextBlock('🧬 상호작용 (다른 약·음식과 함께)', x.intrc) +
      otcTextBlock('💥 부작용', x.se) +
      otcTextBlock('🧊 보관법', x.storage) +
      '<div class="m-reviewed">공식 출처: 식품의약품안전처 의약품개요정보(e약은요 · 공공데이터포털 data.go.kr 15075057). 공개 허가사항 개요 기반 참고용이며 진단·처방·복용 변경을 대체하지 않습니다. 복용 전 제품 설명서와 의사·약사 상담을 우선하세요.</div>' +
      '<div class="m-actions"><a class="btn ghost tiny" href="https://www.data.go.kr/data/15075057/fileData.do" target="_blank" rel="noopener noreferrer">↗ 공식 원문 보기 (data.go.kr)</a></div>';
    $('#modal-body').innerHTML = html;
    var modal = $('#modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
  }

  // ── 🇺🇸 NIH DSLD (CC0 · 키 불필요 · CORS *) 실시간 검색 & 라벨 상세 ──
  var DS_BASE = 'https://api.ods.od.nih.gov/dsld/v9';
  var DS_PAGE = 12;
  var DS = { query: '', from: 0, size: DS_PAGE, count: 0, items: [], loading: false, error: null, lastParams: null, lastId: null };

  function renderDsldStatus() {
    var st = $('#dsld-status'); if (!st) return;
    if (DS.loading) { st.className = 'obf-status loading'; st.textContent = '🇺🇸 NIH DSLD에서 “' + DS.query + '” 제품을 찾는 중…'; return; }
    if (DS.error) { st.className = 'obf-status error'; st.textContent = '⚠️ NIH DSLD에 연결하지 못했어요 (' + (DS.error.message || DS.error) + '). 잠시 후 다시 검색해 보세요.'; return; }
    if (!DS.query) { st.className = 'obf-status'; st.textContent = '브랜드·제품명을 영어로 검색해 보세요. 예: NOW Magnesium · Thorne Vitamin D · Life Extension'; return; }
    if (!DS.items.length) { st.className = 'obf-status none'; st.textContent = '“' + DS.query + '” 검색 결과가 없어요. 브랜드·제품명을 영어로 다시 입력해 보세요. 예: NOW Magnesium · Thorne Vitamin D · Life Extension'; return; }
    st.className = 'obf-status';
    st.textContent = '🇺🇸 NIH ODS Dietary Supplement Label Database (DSLD, CC0) · 전체 ' + offNumComma(DS.count) + '개 중 ' + DS.items.length + '개 표시 · 제품을 누르면 라벨 상세와 심층 DB 매칭·상호작용·UL 확인을 보여줍니다.';
  }
  function dsldCardHtml(p, idx) {
    var brand = p.brandName || '';
    var name = p.fullName || '(제품명 없음)';
    var net = (p.netContents || []).map(function (n) { return n.display || ''; }).filter(Boolean).join(' · ');
    return '<article class="obf-card-item dsld-card" data-dsld-idx="' + idx + '" data-dsld-id="' + esc(p._id || p.id || '') + '">' +
      '<span class="obf-brand">' + esc(brand || '브랜드 미상') + '</span>' +
      '<div class="obf-name">' + esc(name) + '</div>' +
      (net ? '<div class="obf-qty">' + esc(net) + '</div>' : '') +
      (p.offMarket ? '<span class="dsld-off">판매 중지(off market) 라벨</span>' : '') +
      (p.entryDate ? '<div class="dsld-date">등록 ' + esc(p.entryDate) + '</div>' : '') +
      '<button type="button" class="obf-pick" data-dsld-open="' + esc(p._id || p.id || '') + '">🇺🇸 라벨 상세 보기 →</button>' +
      '</article>';
  }
  function renderDsld() {
    renderDsldStatus();
    var box = $('#dsld-results'); if (!box) return;
    box.innerHTML = (DS.items || []).map(dsldCardHtml).join('');
    var more = $('#dsld-more');
    if (more) {
      more.innerHTML = (DS.items.length > 0 && DS.items.length < DS.count)
        ? '<button type="button" class="chip mini" id="dsld-more-btn">＋ 더 보기 (' + DS.items.length + ' / ' + offNumComma(DS.count) + ')</button>'
        : '';
      var mb = $('#dsld-more-btn');
      if (mb) mb.addEventListener('click', function () {
        if (DS.loading || !DS.lastParams) return;
        dsldFetchAppend();
      });
    }
    var clear = $('#dsld-clear-btn'); if (clear) clear.hidden = !DS.query && !DS.items.length;
  }
  function dsldRequest(params) {
    var qs = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(DS_BASE + '/search-filter?' + qs, { headers: { 'Accept': 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function dsldRun(params) {
    return dsldRequest(params).then(function (j) {
      var hits = (j && j.hits) || [];
      var cnt = j && j.stats ? Number(j.stats.count || 0) : hits.length;
      return { hits: hits, count: cnt };
    });
  }
  function dsldFetch(query, from, append) {
    query = String(query || '').trim();
    if (!query) { toast('검색할 제품명·브랜드명을 영어로 입력해 주세요'); var inp = $('#dsld-search'); if (inp) inp.focus(); return; }
    if (append) { dsldFetchAppend(); return; }
    DS.query = query; DS.error = null; DS.loading = true; DS.from = 0; DS.items = []; DS.count = 0; DS.lastParams = null;
    renderDsld();
    var tokens = query.split(/\s+/).filter(Boolean);
    var size = DS_PAGE;
    var cands = [];
    if (tokens.length >= 2) {
      cands.push({ label: 'brand+product', params: { q: '*', brand: tokens[0], product_name: tokens.slice(1).join(' '), status: 1, from: 0, size: size } });
      cands.push({ label: 'product', params: { q: '*', product_name: query, status: 1, from: 0, size: size } });
      cands.push({ label: 'brand', params: { q: '*', brand: query, status: 1, from: 0, size: size } });
      cands.push({ label: 'q', params: { q: query, status: 1, sort_by: '_score', sort_order: 'desc', from: 0, size: size } });
    } else {
      cands.push({ label: 'product', params: { q: '*', product_name: query, status: 1, from: 0, size: size } });
      cands.push({ label: 'brand', params: { q: '*', brand: query, status: 1, from: 0, size: size } });
      cands.push({ label: 'q', params: { q: query, status: 1, sort_by: '_score', sort_order: 'desc', from: 0, size: size } });
    }
    function attempt(idx) {
      if (idx >= cands.length) return Promise.resolve({ hits: [], count: 0, params: cands[cands.length - 1].params });
      var c = cands[idx];
      return dsldRun(c.params).then(function (res) {
        res.params = c.params; res.label = c.label;
        if (res.hits.length || idx === cands.length - 1) return res;
        return attempt(idx + 1);
      });
    }
    attempt(0).then(function (res) {
      DS.loading = false; DS.error = null;
      DS.lastParams = res.params;
      DS.items = res.hits.map(function (h) { var src = h._source || {}; src._id = h._id; return src; });
      DS.count = res.count || DS.items.length;
      DS.from = DS.items.length;
      renderDsld();
    }).catch(function (err) {
      DS.loading = false; DS.error = err; renderDsld();
    });
  }
  function dsldFetchAppend() {
    if (!DS.lastParams || DS.loading) return;
    DS.loading = true; DS.error = null;
    renderDsldStatus();
    var more = $('#dsld-more'); if (more) more.innerHTML = '<span class="pager-info">불러오는 중…</span>';
    var p = {};
    Object.keys(DS.lastParams).forEach(function (k) { p[k] = DS.lastParams[k]; });
    p.from = DS.items.length;
    dsldRun(p).then(function (res) {
      DS.loading = false;
      var incoming = res.hits.map(function (h) { var src = h._source || {}; src._id = h._id; return src; });
      var seen = {};
      DS.items.forEach(function (x) { seen[x._id] = 1; });
      incoming.forEach(function (x) { if (!seen[x._id]) { seen[x._id] = 1; DS.items.push(x); } });
      DS.count = res.count || DS.count;
      DS.from = DS.items.length;
      renderDsld();
    }).catch(function (err) {
      DS.loading = false; DS.error = err; renderDsld();
    });
  }
  function dsldUnit(unitRaw) {
    var u = String(unitRaw || '').toLowerCase().trim();
    if (u.indexOf('mcg') === 0 || u === 'ug' || u.indexOf('µg') === 0 || u.indexOf('㎍') === 0) return 'mcg';
    if (u.indexOf('mg') === 0 || u.indexOf('㎎') === 0) return 'mg';
    if (u === 'g' || u.indexOf('gram') === 0) return 'g';
    if (u === 'iu') return 'IU';
    return unitRaw;
  }
  function dsldServingText(label) {
    var ss = (label.servingSizes || [])[0];
    if (!ss) return '';
    var qty = ss.minQuantity === ss.maxQuantity ? String(ss.minQuantity) : (ss.minQuantity + '~' + ss.maxQuantity);
    var per = '';
    if (ss.minDailyServings != null) per = ss.minDailyServings === ss.maxDailyServings ? (' · 1일 ' + ss.minDailyServings + '회') : (' · 1일 ' + ss.minDailyServings + '~' + ss.maxDailyServings + '회');
    return '1회 ' + qty + ' ' + (ss.unit || '') + per;
  }
  function dsldMatchIngredient(row) {
    var names = [];
    if (row.name) names.push(row.name);
    if (row.notes) names.push(String(row.notes).replace(/\(Form:[^)]*\)/i, '').replace(/Note:.*$/i, '').trim());
    for (var i = 0; i < names.length; i++) {
      var ing = matchParsedIngredient(names[i]);
      if (ing) return ing;
    }
    if (row.ingredientGroup) {
      var g = matchParsedIngredient(row.ingredientGroup);
      if (g) return g;
    }
    return null;
  }
  function dsldUlCheck(ing, q) {
    if (!ing || !ing.nutrients || !ing.nutrients.length || !q || q.quantity == null) return null;
    var spec = ing.nutrients[0];
    var nut = NUT_BY_ID[spec.nutrient];
    if (!nut) return null;
    var conv = convertParsedAmount(ing, Number(q.quantity), dsldUnit(q.unit));
    if (conv.value == null || isNaN(conv.value)) return null;
    var value = conv.value;
    var ul = ulFor(nut);
    var target = nut[state.ref] ? nut[state.ref][state.sex] : null;
    return {
      value: value, unit: nut.unit, conv: conv,
      ul: ul, ulPct: ul ? Math.round((value / ul) * 100) : null,
      target: target, rdaPct: target ? Math.round((value / target) * 100) : null,
      over: !!(ul && value > ul), isRef: !!nut.ulIsReference
    };
  }
  function rulesBetween(idSet) {
    var hits = [];
    RULES.forEach(function (r) {
      if (r.a === r.b) return;
      if (idSet[r.a] && idSet[r.b]) hits.push(r);
    });
    hits.sort(function (a, b) { return SEV[a.severity].order - SEV[b.severity].order || a.id.localeCompare(b.id); });
    return hits;
  }
  function openDsldLabel(id) {
    DS.lastId = id;
    var body = $('#modal-body');
    body.innerHTML = '<div class="m-top"><span class="cat-badge major supp">🇺🇸 NIH DSLD 라벨</span></div><h3 class="m-name" id="modal-title">라벨 #' + esc(id) + ' 불러오는 중…</h3><p class="parse-empty">NIH ODS Dietary Supplement Label Database에서 라벨 상세를 받아오고 있어요…</p>';
    var modal = $('#modal'); modal.hidden = false; document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
    fetch(DS_BASE + '/label/' + encodeURIComponent(id), { headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (label) { renderDsldLabelModal(label); })
      .catch(function (err) {
        body.innerHTML = '<div class="m-top"><span class="cat-badge major supp">🇺🇸 NIH DSLD 라벨</span></div><h3 class="m-name" id="modal-title">🇺🇸 NIH DSLD 라벨 #' + esc(id) + '</h3><p class="parse-empty">라벨을 불러오지 못했어요. (' + esc(String(err && err.message ? err.message : err)) + ') 잠시 후 다시 시도해 주세요.</p>';
      });
  }
  function renderDsldLabelModal(label) {
    var rows = label.ingredientRows || [];
    var matchedIds = [];
    var rowInfo = rows.map(function (r) {
      var ing = dsldMatchIngredient(r);
      var qs = (r.quantity || []).map(function (q) {
        var dv = (q.dailyValueTargetGroup || [])[0];
        return { raw: q, qty: q.quantity, unit: q.unit, text: (q.quantity != null ? (fmtAmount(q.quantity) + ' ' + (q.unit || '')) : ''), percent: dv && dv.percent != null ? dv.percent : null, servingQty: q.servingSizeQuantity, servingUnit: q.servingSizeUnit };
      });
      var check = qs.length ? dsldUlCheck(ing, qs[0].raw) : null;
      if (ing && matchedIds.indexOf(ing.id) < 0) matchedIds.push(ing.id);
      return { row: r, ing: ing, qs: qs, check: check };
    });
    // 상호작용: 라벨 성분끼리 + 내 루틴과
    var idSet = {};
    matchedIds.forEach(function (id) { idSet[id] = 1; });
    var routineIds = [];
    state.routine.forEach(function (e) { if (!e.custom && ING_BY_ID[e.id]) { routineIds.push(e.id); idSet[e.id] = 1; } });
    var hits = rulesBetween(idSet);
    var ulLines = [];
    rowInfo.forEach(function (ri) {
      if (!ri.ing) return;
      if (ri.check) {
        var c = ri.check;
        ulLines.push('<li class="' + (c.over ? 'over' : 'ok') + '"><b>1회 ' + esc(fmtAmount(c.value)) + ' ' + esc(c.unit) + '</b>' +
          (c.rdaPct != null ? ' · 권장량의 ' + c.rdaPct + '%' : '') +
          (c.ul ? ' · ' + (c.isRef ? '참고 경고선' : '상한섭취량(UL)') + ' ' + esc(fmtAmount(c.ul)) + ' ' + esc(c.unit) + '의 ' + c.ulPct + '%' + (c.over ? ' ⚠️ 초과!' : '') : ' · UL 미설정') +
          ' <small>(' + esc(ri.ing.name.split(' (')[0]) + ' · ' + (state.ref === 'kr' ? 'KDRIs 2025' : 'NIH ODS') + ' ' + (state.sex === 'f' ? '여성' : '남성') + ' 기준)</small></li>');
      } else if (!ri.ing.nutrients || !ri.ing.nutrients.length) {
        // 영양소 게이지 비추적 성분은 생략
      }
    });
    var rowHtml = rowInfo.map(function (ri) {
      var r = ri.row;
      var name = r.name || (r.notes ? String(r.notes).slice(0, 80) : '(성분명 없음)');
      var qText = ri.qs.map(function (q) { return q.text; }).filter(Boolean).join(' / ') || '<span class="dsld-na">수량 미기재</span>';
      var pct = ri.qs.map(function (q) { return q.percent != null ? (q.percent + '%') : null; }).filter(Boolean).join(' / ');
      var sub = [];
      if (r.notes) sub.push(String(r.notes).slice(0, 90));
      if (r.forms && r.forms.length) sub.push('형태: ' + r.forms.map(function (f) { return f.name; }).filter(Boolean).slice(0, 3).join(', '));
      return '<li class="dsld-ing-row' + (ri.ing ? ' matched' : '') + '">' +
        '<div class="dsld-ing-main"><b>' + esc(name) + '</b>' + (ri.ing ? '<button type="button" class="dsld-deep-btn" data-open-ing="' + esc(ri.ing.id) + '">🔬 ' + esc(ri.ing.name.split(' (')[0]) + ' 심층 보기 →</button>' : '') + '</div>' +
        (sub.length ? '<div class="dsld-ing-sub">' + esc(sub.join(' · ')) + '</div>' : '') +
        '<div class="dsld-ing-amt"><span>1회 섭취량 <b>' + qText + '</b></span>' + (pct ? '<span>%DV <b>' + esc(pct) + '</b></span>' : '') + '</div>' +
        (ri.check ? '<div class="dsld-ul-line' + (ri.check.over ? ' over' : '') + '">' + (ri.check.over ? '⚠️ ' : '📏 ') + '권장량의 ' + ri.check.rdaPct + '%' + (ri.check.ul ? ' · ' + (ri.check.isRef ? '참고선' : 'UL') + '의 ' + ri.check.ulPct + '%' + (ri.check.over ? ' — 상한 초과 주의!' : '') : '') + '</div>' : '') +
        '</li>';
    }).join('');
    var hitsHtml = hits.length ? hits.map(function (r) {
      var a = ING_BY_ID[r.a], b = ING_BY_ID[r.b];
      var aR = routineIds.indexOf(r.a) >= 0, bR = routineIds.indexOf(r.b) >= 0;
      var where = (aR && bR) ? '내 루틴 성분끼리' : ((aR || bR) ? '내 루틴과 라벨 성분' : '이 라벨 성분끼리');
      return '<div class="sim-alert ' + (r.severity === 'critical' ? '' : (r.severity === 'synergy' ? 'good' : 'warn')) + '">' + SEV[r.severity].emoji + ' <b>' + esc((a ? a.name.split(' (')[0] : r.a) + ' × ' + (b ? b.name.split(' (')[0] : r.b)) + '</b> — ' + esc(r.advice || r.title || '') + ' <small>(' + where + ')</small></div>';
    }).join('') : '<div class="sim-alert good">이 라벨 성분과 내 루틴 사이에 확인된 상호작용 규칙은 없어요.</div>';
    var others = (label.otheringredients && label.otheringredients.ingredients) || [];
    var otherHtml = others.length ? others.map(function (o) { return '<span class="m-chip">' + esc(o.name) + '</span>'; }).join('') : '';
    var net = (label.netContents || []).map(function (n) { return n.display || ''; }).filter(Boolean).join(' · ');
    var serving = dsldServingText(label);
    var srcUrl = 'https://dsld.od.nih.gov/label/' + encodeURIComponent(label.id || '');
    var html = '<div class="m-top"><span class="cat-badge major supp">🇺🇸 NIH ODS DSLD · CC0</span>' +
      (label.productType && label.productType.langualCodeDescription ? '<span class="mini-badge guide">' + esc(label.productType.langualCodeDescription) + '</span>' : '') +
      '<span class="mini-badge guide">라벨 #' + esc(label.id || '') + '</span></div>' +
      '<h3 class="m-name" id="modal-title">' + esc(label.brandName || '브랜드 미상') + ' · ' + esc(label.fullName || '제품명 미상') + '</h3>' +
      '<div class="m-en">' + (net ? '내용량 ' + esc(net) + ' · ' : '') + (serving ? esc(serving) : '1회 섭취량 정보 없음') + (label.upcSku ? ' · UPC ' + esc(label.upcSku) : '') + '</div>' +
      '<div class="m-block"><h4>🧾 라벨 성분 · 1회 섭취량 · %DV <small class="form-hint">(' + rowInfo.length + '개 행 · 심층 DB 매칭 ' + matchedIds.length + '종)</small></h4>' +
      '<ul class="dsld-ing-list">' + (rowHtml || '<li class="dsld-na">성분 행 정보가 없어요</li>') + '</ul>' +
      '<p class="dsld-note">%DV는 미국 FDA 일일영양소 기준비율이며, 라벨 원문의 1회 섭취량 기준입니다.</p></div>' +
      '<div class="m-block"><h4>🔎 심층 DB 226종 자동 매칭 · 상한섭취량(UL) 확인</h4>' +
      (ulLines.length ? '<ul class="dsld-ul-list">' + ulLines.join('') + '</ul>' : '<p class="dsld-note">UL 확인이 가능한 영양소 성분이 매칭되지 않았어요.</p>') +
      (matchedIds.length ? '<div class="m-chips">' + matchedIds.map(function (id) { var ing = ING_BY_ID[id]; return '<button type="button" class="supp-link" data-open-ing="' + esc(id) + '">🔬 ' + esc(ing.name) + ' →</button>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="m-block"><h4>🧬 상호작용 주의 (' + hits.length + '건)</h4><div class="sim-inter-list">' + hitsHtml + '</div>' +
      (routineIds.length ? '' : '<p class="dsld-note">내 루틴이 비어 있어 이 라벨 성분끼리만 검사했어요. 내 스케줄에 약·영양제를 담으면 내 루틴과의 상호작용도 함께 확인합니다.</p>') + '</div>' +
      (otherHtml ? '<div class="m-block"><h4>🌿 기타 원료</h4><div class="m-chips">' + otherHtml + '</div></div>' : '') +
      '<div class="m-block"><h4>📎 출처</h4><div class="m-sources"><a href="' + esc(srcUrl) + '" target="_blank" rel="noopener noreferrer">NIH ODS Dietary Supplement Label Database (DSLD) 라벨 #' + esc(label.id || '') + ' ↗</a> <a href="https://dsld.od.nih.gov/" target="_blank" rel="noopener noreferrer">DSLD 소개 ↗</a></div></div>' +
      '<div class="m-reviewed">출처: NIH ODS Dietary Supplement Label Database (DSLD, CC0) — 미국 라벨 원문 기반이며 국내 허가사항과 다를 수 있습니다. 참고용이며 진단·처방·복용 변경을 대체하지 않습니다. 복용 전 의사·약사와 상담하세요.</div>';
    var body = $('#modal-body');
    body.innerHTML = html;
    var modal = $('#modal'); modal.hidden = false; document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-panel').scrollTop = 0;
  }

  // ── 📷 사진으로 전성분 읽기 (tesseract.js · 버튼으로 사진을 고른 뒤에만 CDN에서 lazy-load · 브라우저 내 처리) ──
  var TESS_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var OCR = { scriptPromise: null, busy: false };
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (OCR.scriptPromise) return OCR.scriptPromise;
    OCR.scriptPromise = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = TESS_CDN; sc.async = true;
      sc.onload = function () { if (window.Tesseract) resolve(window.Tesseract); else reject(new Error('Tesseract 객체 없음')); };
      sc.onerror = function () { OCR.scriptPromise = null; reject(new Error('CDN 연결 실패')); };
      document.head.appendChild(sc);
    });
    return OCR.scriptPromise;
  }
  function setOcrStatus(text, kind) {
    var el = $('#ocr-status'); if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ''; el.className = 'ocr-status'; return; }
    el.hidden = false; el.className = 'ocr-status' + (kind ? ' ' + kind : ''); el.textContent = text;
  }
  function formatOcrText(raw) {
    return String(raw || '').replace(/\r/g, '\n')
      .split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); })
      .filter(function (l) { return l.length >= 1; }).join('\n');
  }
  function runOcrFile(file) {
    if (!file) return;
    if (OCR.busy) { toast('사진을 읽는 중이에요. 잠시만 기다려 주세요'); return; }
    OCR.busy = true;
    setOcrStatus('📷 사진 준비 중…', 'loading');
    var btn = $('#ocr-pick-btn'); if (btn) btn.disabled = true;
    var worker = null;
    function finish() { OCR.busy = false; if (btn) btn.disabled = false; }
    loadTesseract().then(function (T) {
      setOcrStatus('로딩 중... 글자 읽기 도구를 준비하는 중이에요 (처음 한 번만 받아요)', 'loading');
      var logger = function (m) {
        if (!m) return;
        if (m.status === 'recognizing text') {
          setOcrStatus('글자 읽는 중 ' + Math.round((m.progress || 0) * 100) + '%', 'loading');
        } else if (m.status && /loading|initializing/i.test(m.status)) {
          setOcrStatus('로딩 중... ' + m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : ''), 'loading');
        }
      };
      return Promise.resolve(T.createWorker('kor+eng', 1, { logger: logger })).then(function (w) {
        worker = w;
        setOcrStatus('글자 읽는 중 0%', 'loading');
        return worker.recognize(file);
      }).then(function (res) {
        if (worker && worker.terminate) { try { worker.terminate(); } catch (e) {} }
        finish();
        var text = formatOcrText(res && res.data ? res.data.text : '');
        if (!text) {
          setOcrStatus('글자를 찾지 못했어요. 글자가 더 선명하게 나오게 다시 찍거나, 아이폰 사진 앱에서 글자를 길게 눌러 복사해 붙여 넣어 주세요.', 'error');
          return;
        }
        var ta = $('#cos-parser-text'); if (ta) ta.value = text;
        offState.parsedProduct = '📷 사진 OCR · ' + (file.name || '사진');
        setOcrStatus('✅ 글자 읽기 완료 — 전성분 입력칸에 채웠어요. 필요 없는 글자는 지운 뒤 다시 분석해 보세요.', 'ok');
        runCosParser();
        var card = $('#cos-parser-card'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast('사진에서 글자를 읽어 전성분 칸에 채웠어요');
      });
    }).catch(function (err) {
      if (worker && worker.terminate) { try { worker.terminate(); } catch (e2) {} }
      finish();
      setOcrStatus('⚠️ 사진 글자 읽기에 실패했어요 (' + String(err && err.message ? err.message : err) + '). 인식률이 낮으면 아이폰 사진 앱에서 글자를 길게 눌러 복사해 붙여 넣어도 돼요.', 'error');
    });
  }

  // ── 📝 내 제품 (localStorage + 백업 파일 · 서버 저장 0) ──
  var MYPROD_KEY = 'label-lab-myproducts-v1';
  var MY_PRODUCTS = [];
  function cleanMyProduct(x) {
    if (!x || typeof x.name !== 'string' || typeof x.ingredients !== 'string') return null;
    if (!x.name.trim() || !x.ingredients.trim()) return null;
    return {
      id: String(x.id || ('mp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
      name: String(x.name).trim().slice(0, 80), brand: String(x.brand || '').trim().slice(0, 60),
      ingredients: String(x.ingredients).trim().slice(0, 6000), memo: String(x.memo || '').trim().slice(0, 200),
      savedAt: String(x.savedAt || new Date().toISOString())
    };
  }
  function loadMyProducts() {
    try {
      var raw = localStorage.getItem(MYPROD_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      MY_PRODUCTS = Array.isArray(arr) ? arr.map(cleanMyProduct).filter(Boolean) : [];
    } catch (e) { MY_PRODUCTS = []; }
    var nt = $('#offtab-myprod-n'); if (nt) nt.textContent = MY_PRODUCTS.length;
  }
  function saveMyProducts() {
    try { localStorage.setItem(MYPROD_KEY, JSON.stringify(MY_PRODUCTS)); } catch (e) { /* 저장 불가 환경 무시 */ }
    var nt = $('#offtab-myprod-n'); if (nt) nt.textContent = MY_PRODUCTS.length;
  }
  function myProdFiltered() {
    var el = $('#myprod-search');
    var q = (el && el.value || '').trim().toLowerCase();
    if (!q) return MY_PRODUCTS;
    return MY_PRODUCTS.filter(function (p) { return [p.name, p.brand, p.memo, p.ingredients].join(' ').toLowerCase().indexOf(q) >= 0; });
  }
  function myProdIssueUrl(p) {
    var title = '[제품 제보] ' + (p.brand ? p.brand + ' · ' : '') + p.name;
    var body = '라벨 랩 "내 제품" 목록에서 제보해요.\n\n- 제품명: ' + p.name + '\n- 브랜드: ' + (p.brand || '') + '\n- 전성분: ' + p.ingredients + (p.memo ? '\n- 메모: ' + p.memo : '') + '\n\n(공개 사전에 반영되면 좋겠어요. 이 내용은 GitHub 이슈에만 올라가며 라벨 랩 서버에는 저장되지 않아요.)';
    return 'https://github.com/smartlabellab/label-lab/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }
  function renderMyProducts() {
    var box = $('#myprod-list'); if (!box) return;
    var list = myProdFiltered();
    var st = $('#myprod-status');
    var nt = $('#offtab-myprod-n'); if (nt) nt.textContent = MY_PRODUCTS.length;
    if (st) st.textContent = MY_PRODUCTS.length ? ('내 제품 ' + MY_PRODUCTS.length + '개 저장됨' + (list.length !== MY_PRODUCTS.length ? ' · 검색 결과 ' + list.length + '개' : '')) : '';
    if (!MY_PRODUCTS.length) {
      box.innerHTML = '<div class="routine-empty">아직 등록한 제품이 없어요. 위에서 제품명·전성분을 입력해 저장하거나, 파서에서 “💾 내 제품에 저장”을 눌러 보세요.</div>';
      return;
    }
    if (!list.length) { box.innerHTML = '<div class="routine-empty">검색어에 맞는 내 제품이 없어요.</div>'; return; }
    box.innerHTML = list.map(function (p) {
      var ingCount = splitCosmeticList(p.ingredients).length;
      return '<article class="myprod-item" data-myprod-id="' + esc(p.id) + '">' +
        '<div class="myprod-item-top"><div><span class="myprod-brand">' + esc(p.brand || '브랜드 미상') + '</span>' +
        '<b class="myprod-name">' + esc(p.name) + '</b></div><span class="myprod-date">' + esc(String(p.savedAt || '').slice(0, 10)) + '</span></div>' +
        (p.memo ? '<p class="myprod-memo">📝 ' + esc(p.memo) + '</p>' : '') +
        '<p class="myprod-ing">🧴 전성분 ' + ingCount + '개 · ' + esc(p.ingredients.length > 120 ? p.ingredients.slice(0, 120) + '…' : p.ingredients) + '</p>' +
        '<div class="myprod-actions">' +
        '<button type="button" class="btn tiny primary" data-myprod-analyze="' + esc(p.id) + '">🔍 다시 분석</button>' +
        '<a class="btn tiny ghost" href="' + esc(myProdIssueUrl(p)) + '" target="_blank" rel="noopener noreferrer">🌐 공개 사전에 제보하기(선택)</a>' +
        '<button type="button" class="btn tiny danger-ghost" data-myprod-del="' + esc(p.id) + '">🗑 삭제</button>' +
        '</div></article>';
    }).join('');
  }
  function addMyProduct() {
    var nameEl = $('#myprod-name'), brandEl = $('#myprod-brand'), ingEl = $('#myprod-ing'), memoEl = $('#myprod-memo');
    var name = (nameEl && nameEl.value || '').trim();
    var ing = (ingEl && ingEl.value || '').trim();
    if (!name) { toast('제품명을 입력해 주세요'); if (nameEl) nameEl.focus(); return; }
    if (!ing) { toast('전성분을 입력해 주세요 (붙여넣기 또는 파서 입력칸 가져오기)'); if (ingEl) ingEl.focus(); return; }
    var p = cleanMyProduct({
      id: 'mp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name, brand: brandEl ? brandEl.value : '', ingredients: ing, memo: memoEl ? memoEl.value : '', savedAt: new Date().toISOString()
    });
    if (!p) return;
    MY_PRODUCTS.unshift(p); saveMyProducts();
    if (nameEl) nameEl.value = ''; if (brandEl) brandEl.value = ''; if (ingEl) ingEl.value = ''; if (memoEl) memoEl.value = '';
    renderMyProducts(); toast('내 제품에 저장했어요 (이 브라우저에만 저장)');
  }
  function myProdAnalyze(id) {
    var p = MY_PRODUCTS.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var ta = $('#cos-parser-text'); if (ta) ta.value = p.ingredients;
    offState.parsedProduct = '📝 내 제품 · ' + (p.brand ? p.brand + ' · ' : '') + p.name;
    runCosParser();
    var card = $('#cos-parser-card'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('“' + p.name + '” 전성분을 파서에 다시 불러왔어요');
  }
  function saveParserToMyProduct() {
    var ta = $('#cos-parser-text'); var text = ta ? ta.value.trim() : '';
    if (!text) { toast('먼저 전성분을 붙여넣거나 사진으로 읽어 주세요'); if (ta) ta.focus(); return; }
    OFF_SUB = 'myprod'; updateOfficialSubtabs(); onOfficialSubEnter();
    var ingEl = $('#myprod-ing'); if (ingEl) ingEl.value = text;
    var nameEl = $('#myprod-name');
    var pane = $('#off-pane-myprod'); if (pane) pane.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (nameEl) nameEl.focus();
    toast('전성분을 내 제품 칸에 채웠어요 — 제품명을 입력하고 저장해 주세요');
  }
  function myProductsBackup() {
    var payload = { app: 'label-lab', kind: 'my-products', version: D.meta.version, exportedAt: new Date().toISOString(), products: MY_PRODUCTS };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var now = new Date();
    var stamp = '' + now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    var a = document.createElement('a');
    a.href = url; a.download = 'label-lab-my-products-' + stamp + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('내 제품 백업 파일을 만들었어요 (다운로드 폴더 확인)');
  }
  function myProductsRestore(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(String(reader.result));
        var arr = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.products) ? obj.products : null);
        if (!arr) throw new Error('bad format');
        var valid = arr.map(cleanMyProduct).filter(Boolean);
        if (!valid.length) throw new Error('empty');
        var keys = {};
        MY_PRODUCTS.forEach(function (p) { keys[(p.name + '|' + p.brand).toLowerCase()] = 1; });
        var added = 0;
        valid.forEach(function (p) {
          var k = (p.name + '|' + p.brand).toLowerCase();
          if (keys[k]) return;
          keys[k] = 1;
          p.id = 'mp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          MY_PRODUCTS.unshift(p); added++;
        });
        saveMyProducts(); renderMyProducts();
        toast('내 제품 불러오기 완료 · ' + added + '개 추가' + (valid.length - added ? ' (' + (valid.length - added) + '개는 이미 있어 건너뜀)' : ''));
      } catch (err) {
        toast('불러오기 실패: 라벨 랩 내 제품 백업 파일이 아니에요');
      }
    };
    reader.readAsText(file);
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
    renderMyProducts();
    syncStatic();
  }

  function init() {
    load();
    buildFactcheckSearchIndex();
    loadMyProducts();
    bindEvents();
    bindOfficialEvents();
    renderAll();
    var h = (location.hash || '').replace('#', '');
    setTab(['schedule', 'interactions', 'nutrition', 'encyclopedia', 'factcheck', 'formulations', 'official'].indexOf(h) >= 0 ? h : 'schedule', false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
