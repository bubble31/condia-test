/* =========================
   CONDIA – Free MVP v1 (Copy-paste)
   - Layout: keep current design
   - Must/Resistance: 1~10 (stored as 1~10; converted to % internally)
   - Energy/Mood: ONE daily condition (locked until "Edit" is pressed)
   - NEW (FREE): Midnight reset (tasks + today's condition reset every day at 00:00)
   ========================= */

var STORAGE_KEY_TASKS = "condia.tasks.v1";
var STORAGE_KEY_LOCALE = "condia.locale.v1";
var STORAGE_KEY_ONBOARD = "condia.onboard.v1";
var STORAGE_KEY_INPUTS = "condia.inputs.v1"; // must/resist last values
var STORAGE_KEY_CONDITION = "condia.condition.v1"; // today's energy/mood
var STORAGE_KEY_DAY = "condia.day.v1"; // last day stamp (YYYY-MM-DD)

var DICT = {
  ko: {
    common: { appName: "CONDIA", language: "언어", english: "영어", korean: "한국어" },
    home: {
      title: "무엇을 할지가 아니라, 지금 성공할 일을 고릅니다.",
      subtitle: "오늘 컨디션(에너지·기분) + 하기 싫은 정도를 반영해 지금 착수 확률이 높은 일부터 정렬합니다.",
      onboarding1: "오늘 컨디션 기준으로 성공 확률이 높은 일부터 보여줍니다.",
      onboarding2: "부담되면, 15분만 쪼개서 시작해도 됩니다.",
    },
    add: {
      title: "할 일 추가",
      placeholder: "예) 견적서 1차 작성",
      addBtn: "추가",
      must: "중요도 (1–10)",
      resist: "하기 싫은 정도 (1–10)",
      energy: "에너지",
      mood: "기분",
      persistHint: "정확할 필요 없습니다. 느낌대로 고르세요. (이전 값 유지)",
      todayCondTitle: "오늘 컨디션",
      todayCondSub: "점수/정렬은 오늘 컨디션에 고정됩니다.",
      editCondBtn: "오늘 컨디션 수정",
      setCondBtn: "오늘 컨디션 설정",
      saveCondBtn: "저장",
      cancelCondBtn: "취소",
      needCond: "오늘 컨디션(에너지/기분)을 먼저 설정하세요.",
    },
    list: {
      today: "오늘의 할 일",
      completed: "완료한 일",
      empty: "아직 할 일이 없습니다.",
      score: "추천 점수",
      done: "완료",
      undo: "되돌리기",
      del: "삭제",
      split15: "15분 쪼개기",
      confirmDel: "정말 삭제하시겠습니까?",
      reason: "판단 근거",
    },
    misc: {
      foot: "모든 데이터는 이 기기에만 저장됩니다. 서버로 전송되지 않습니다.",
    },
  },
  en: {
    common: { appName: "CONDIA", language: "Language", english: "English", korean: "Korean" },
    home: {
      title: "Not what to do - what you can succeed at right now.",
      subtitle: "We sort by today’s condition (energy/mood) + resistance, so you start where success is most likely.",
      onboarding1: "We show tasks with the highest chance of success today.",
      onboarding2: "If it feels heavy, start with just 15 minutes.",
    },
    add: {
      title: "Add a task",
      placeholder: "e.g., Draft the first estimate",
      addBtn: "Add",
      must: "Importance (1–10)",
      resist: "Resistance (1–10)",
      energy: "Energy",
      mood: "Mood",
      persistHint: "No need to be precise. Go with your gut. (Last values stay applied)",
      todayCondTitle: "Today's condition",
      todayCondSub: "Scores/sorting are locked to this condition today.",
      editCondBtn: "Edit today's condition",
      setCondBtn: "Set today's condition",
      saveCondBtn: "Save",
      cancelCondBtn: "Cancel",
      needCond: "Please set today’s condition (energy/mood) first.",
    },
    list: {
      today: "Today's tasks",
      completed: "Completed",
      empty: "No tasks yet.",
      score: "Recommended score",
      done: "Done",
      undo: "Undo",
      del: "Delete",
      split15: "Split into 15 minutes",
      confirmDel: "Delete this item?",
      reason: "Reason",
    },
    misc: {
      foot: "All data stays on this device. Nothing is sent to a server.",
    },
  },
};

function detectLocale() {
  var saved = localStorage.getItem(STORAGE_KEY_LOCALE);
  if (saved === "en" || saved === "ko") return saved;
  var lang = (navigator.language || "").toLowerCase();
  return lang.indexOf("ko") === 0 ? "ko" : "en";
}
var locale = detectLocale();

function t(path) {
  var parts = path.split(".");
  var cur = DICT[locale];
  for (var i = 0; i < parts.length; i++) {
    if (cur && cur[parts[i]] != null) cur = cur[parts[i]];
    else return path;
  }
  return cur;
}
function setLocale(next) {
  locale = next;
  localStorage.setItem(STORAGE_KEY_LOCALE, locale);
  render();
}

/* ===== Midnight reset (FREE) ===== */
function pad2(n) {
  return String(n < 10 ? "0" + n : n);
}
function todayStampLocal() {
  var d = new Date();
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function resetAllDailyData() {
  // Keep locale; reset tasks + condition + inputs (free = daily session)
  localStorage.removeItem(STORAGE_KEY_TASKS);
  localStorage.removeItem(STORAGE_KEY_INPUTS);
  localStorage.removeItem(STORAGE_KEY_CONDITION);
  // onboarding: keep as-is (less annoying). If you want it daily too, uncomment:
  // localStorage.removeItem(STORAGE_KEY_ONBOARD);
}
function ensureMidnightResetApplied() {
  var today = todayStampLocal();
  var last = localStorage.getItem(STORAGE_KEY_DAY);
  if (last !== today) {
    resetAllDailyData();
    localStorage.setItem(STORAGE_KEY_DAY, today);
  }
}

/* ===== Storage ===== */
function loadTasks() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (!raw) return [];
    var parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}
function saveTasks(v) {
  localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(v));
}
function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}
function levelToPct(level) {
  level = clamp(Number(level), 1, 10);
  return level * 10;
}
function normalizeLevel(v, fallback) {
  var n = Number(v);
  if (!isFinite(n)) return fallback;
  return clamp(Math.round(n), 1, 10);
}
function escapeHtml(s) {
  s = String(s);
  return s
    .split("&").join("&amp;")
    .split("<").join("&lt;")
    .split(">").join("&gt;")
    .split('"').join("&quot;")
    .split("'").join("&#039;");
}
function uid() {
  return "t_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16);
}

/* Inputs: must/resist only (last-used) */
function loadInputs() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_INPUTS);
    if (!raw) return { mustLv: 5, resistLv: 5 };
    var p = JSON.parse(raw);
    if (!p || typeof p !== "object") return { mustLv: 5, resistLv: 5 };

    var mustLv =
      p.mustLv != null
        ? normalizeLevel(p.mustLv, 5)
        : p.mustPct != null
          ? normalizeLevel(Math.round(clamp(Number(p.mustPct), 0, 100) / 10) || 5, 5)
          : 5;

    var resistLv =
      p.resistLv != null
        ? normalizeLevel(p.resistLv, 5)
        : p.resistPct != null
          ? normalizeLevel(Math.round(clamp(Number(p.resistPct), 0, 100) / 10) || 5, 5)
          : 5;

    return { mustLv: mustLv, resistLv: resistLv };
  } catch (e) {
    return { mustLv: 5, resistLv: 5 };
  }
}
function saveInputs(p) {
  localStorage.setItem(
    STORAGE_KEY_INPUTS,
    JSON.stringify({
      mustLv: normalizeLevel(p.mustLv, 5),
      resistLv: normalizeLevel(p.resistLv, 5),
    })
  );
}

/* Today's condition: energy/mood fixed for the day */
function loadCondition() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_CONDITION);
    if (!raw) return null;
    var p = JSON.parse(raw);
    if (!p || typeof p !== "object") return null;

    // Condition must be for "today"
    var today = todayStampLocal();
    if (p.day !== today) return null;

    var energy = clamp(Number(p.energy), 1, 5);
    var mood = clamp(Number(p.mood), 1, 5);
    if (!isFinite(energy) || !isFinite(mood)) return null;

    return { day: today, energy: energy, mood: mood };
  } catch (e) {
    return null;
  }
}
function saveCondition(energy, mood) {
  var today = todayStampLocal();
  localStorage.setItem(
    STORAGE_KEY_CONDITION,
    JSON.stringify({
      day: today,
      energy: clamp(Number(energy), 1, 5),
      mood: clamp(Number(mood), 1, 5),
    })
  );
}

/* Core logic */
function getDelta() {
  return 0;
}
function autoTrack(mustPct, resistPct) {
  var threshold = mustPct + getDelta();
  return resistPct > threshold ? "resist" : "must";
}
function calcScore(energy, mood, mustPct, resistPct) {
  var wE = 0.55;
  var wM = 0.45;

  var base = ((energy * wE + mood * wM) / 5) * 100;
  var mustBoost = (0.6 + (mustPct / 100) * 0.8) * 1.0;
  var resistBoost = (resistPct / 100) * 25 * 1.0;

  return Math.round(base * mustBoost + resistBoost);
}
function shouldRecommendSplit(task) {
  if (task.isChunk) return false;
  if (task.resistPct >= 70) return true;
  // energy/mood are now global; task holds display snapshots only
  if (task.resistPct - task.mustPct >= 20) return true;
  return false;
}
function coachLine(task, energy, mood) {
  var isResist = task.track === "resist";
  var low = energy <= 2 || mood <= 2;

  if (isResist && low)
    return locale === "ko"
      ? "오늘은 완성이 아니라 착수만. 15분만 해도 성공입니다."
      : "Today, aim for starting—not finishing. 15 minutes is a win.";
  if (isResist && !low)
    return locale === "ko"
      ? "저항은 있지만 지금 컨디션이면 15분 착수가 적당합니다."
      : "There’s resistance, but your condition supports a 15-minute start.";
  if (!isResist && low)
    return locale === "ko" ? "에너지가 낮으니 가볍게 처리하세요." : "Keep it light—your energy is low.";
  return locale === "ko" ? "지금 처리하기 좋은 타이밍입니다." : "Good timing to get this done.";
}
function reasonLine(task, energy, mood) {
  var parts = [];
  if (task.track === "resist") parts.push(locale === "ko" ? "저항이 기준보다 큼" : "Resistance exceeds threshold");
  else parts.push(locale === "ko" ? "저항이 기준 이내" : "Resistance within threshold");

  if (task.resistPct >= 70) parts.push(locale === "ko" ? "저항 70%↑" : "Resistance 70%+");
  if (energy <= 2) parts.push(locale === "ko" ? "에너지 낮음" : "Low energy");
  if (mood <= 2) parts.push(locale === "ko" ? "기분 낮음" : "Low mood");
  if (task.resistPct - task.mustPct >= 20) parts.push(locale === "ko" ? "저항-중요도 격차 큼" : "Large resist-importance gap");
  return parts.join(locale === "ko" ? " · " : " · ");
}

function makeChunk(parent, index) {
  return {
    id: uid(),
    title: parent.title + " - 15m #" + index,
    mustLv: parent.mustLv,
    resistLv: parent.resistLv,
    mustPct: parent.mustPct,
    resistPct: clamp(parent.resistPct - 10, 0, 100),
    track: parent.track,
    score: parent.score,
    completed: false,
    isChunk: true,
    parentId: parent.id,
    createdAt: Date.now(),
  };
}

/* ===== Render ===== */
function render() {
  ensureMidnightResetApplied();

  try {
    document.documentElement.style.background = "#0b1020";
    document.body.style.background = "#0b1020";
    document.body.style.margin = "0";
    document.body.style.color = "#e9ecf1";
    document.body.style.display = "block";
  } catch (e) {}

  var tasks = loadTasks();
  var lastInputs = loadInputs();
  var cond = loadCondition(); // {energy,mood} or null

  var energyToday = cond ? cond.energy : null;
  var moodToday = cond ? cond.mood : null;

  // Normalize + recompute derived fields using TODAY condition
  tasks = tasks.map(function (x) {
    var mustLv = x.mustLv != null ? normalizeLevel(x.mustLv, 5) : null;
    var resistLv = x.resistLv != null ? normalizeLevel(x.resistLv, 5) : null;

    var mustPct, resistPct;
    if (mustLv != null || resistLv != null) {
      mustLv = mustLv != null ? mustLv : 5;
      resistLv = resistLv != null ? resistLv : 5;
      mustPct = levelToPct(mustLv);
      resistPct = levelToPct(resistLv);
    } else {
      // legacy
      mustPct = clamp(Number(x.mustPct != null ? x.mustPct : 50), 0, 100);
      resistPct = clamp(Number(x.resistPct != null ? x.resistPct : 50), 0, 100);
      mustLv = normalizeLevel(Math.round(mustPct / 10) || 5, 5);
      resistLv = normalizeLevel(Math.round(resistPct / 10) || 5, 5);
    }

    var track = autoTrack(mustPct, resistPct);

    var score;
    if (energyToday != null && moodToday != null) score = calcScore(energyToday, moodToday, mustPct, resistPct);
    else score = 0; // until condition set

    var out = {};
    for (var k in x) out[k] = x[k];
    out.mustLv = mustLv;
    out.resistLv = resistLv;
    out.mustPct = mustPct;
    out.resistPct = resistPct;
    out.track = track;
    out.score = score;

    // snapshot display for card header
    out.energySnap = energyToday;
    out.moodSnap = moodToday;

    return out;
  });

  var active = tasks
    .filter(function (x) { return !x.completed; })
    .sort(function (a, b) { return b.score - a.score; });

  var done = tasks
    .filter(function (x) { return x.completed; })
    .sort(function (a, b) { return (b.completedAt || 0) - (a.completedAt || 0); });

  var showOnboard = !localStorage.getItem(STORAGE_KEY_ONBOARD);

  var app = document.getElementById("app");
  if (!app) return;

  var html = "";
  html += '<div class="root">';
  html += '<style>';
  html += ':root{--bg:#0b1020;--panel:rgba(255,255,255,0.05);--panel2:rgba(255,255,255,0.07);--stroke:rgba(255,255,255,0.10);--stroke2:rgba(255,255,255,0.14);--text:#e9ecf1;--muted:rgba(233,236,241,0.78);--muted2:rgba(233,236,241,0.62);}';
  html += 'html,body{background:var(--bg)!important;color:var(--text)!important;}';
  html += '.root{min-height:100vh;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,"Noto Sans KR",Arial,sans-serif;}';
  html += '.wrap{max-width:760px;margin:0 auto;padding:18px 16px 28px;}';
  html += '.topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0 14px;border-bottom:1px solid var(--stroke);}';
  html += '.brand{font-weight:900;letter-spacing:0.4px;}';
  html += '.lang{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;}';
  html += '.chip{padding:4px 8px;border-radius:999px;background:rgba(120,160,255,0.16);border:1px solid rgba(120,160,255,0.32);font-size:12px;}';
  html += '.btn{appearance:none;border:1px solid var(--stroke2);background:rgba(255,255,255,0.08);color:var(--text);padding:9px 12px;border-radius:12px;cursor:pointer;font-weight:800;line-height:1;}';
  html += '.btnPrimary{background:rgba(91,140,255,0.26);border-color:rgba(91,140,255,0.46);}';
  html += '.btnGhost{background:rgba(255,255,255,0.06);}';
  html += '.btnDone{background:rgba(120,255,160,0.18);border-color:rgba(120,255,160,0.30);}';
  html += '.btnDel{background:rgba(255,120,120,0.16);border-color:rgba(255,120,120,0.30);}';

  html += '.hero{padding:16px 0 10px;}';
  html += '.h1{font-size:28px;font-weight:950;line-height:1.12;letter-spacing:-0.3px;}';
  html += '.sub{margin-top:10px;font-size:14px;line-height:1.55;color:var(--muted);max-width:60ch;}';

  html += '.panel{margin:14px 0 0;padding:14px;border-radius:16px;background:var(--panel);border:1px solid var(--stroke);}';
  html += '.panelTitle{font-weight:900;}';
  html += '.panelHint{margin-top:4px;font-size:12px;color:var(--muted2);}';

  html += '.formRow{margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;}';
  html += '.input{flex:1;min-width:220px;padding:11px 12px;border-radius:12px;border:1px solid var(--stroke2);background:rgba(0,0,0,0.18);color:var(--text);outline:none;}';
  html += '.grid2{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;}';
  html += '.rangeRow{display:grid;grid-template-columns:140px 1fr 40px;gap:12px;align-items:center;}';
  html += '.lbl{font-size:13px;color:var(--muted);}';
  html += '.val{text-align:right;font-size:13px;color:var(--muted);}';
  html += 'input[type=range]{width:100%;margin:0;display:block;accent-color:#7aa0ff;}';

  html += '.sectionBar{margin:16px 0 10px;display:flex;align-items:center;justify-content:space-between;}';
  html += '.sectionTitle{font-size:18px;font-weight:950;}';
  html += '.sectionMeta{font-size:12px;color:var(--muted2);}';

  html += '.card{margin:10px 0;padding:14px;border-radius:18px;border:1px solid var(--stroke);background:var(--panel2);}';
  html += '.cardTop{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;}';
  html += '.title{font-size:16px;font-weight:950;word-break:break-word;}';
  html += '.score{font-weight:950;opacity:0.95;}';
  html += '.metaLine{margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;}';
  html += '.meta{font-size:12px;color:var(--muted);}';
  html += '.badge{font-size:12px;padding:3px 8px;border-radius:999px;border:1px solid var(--stroke2);}';
  html += '.badgeMust{background:rgba(120,255,160,0.14);border-color:rgba(120,255,160,0.28);}';
  html += '.badgeResist{background:rgba(255,120,120,0.14);border-color:rgba(255,120,120,0.28);}';

  html += '.coach{margin-top:10px;font-size:13px;line-height:1.45;color:rgba(233,236,241,0.92);}';
  html += '.reason{margin-top:8px;font-size:12px;line-height:1.45;color:var(--muted);}';
  html += '.btnRow{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-start;}';

  html += '.onboard{margin-top:12px;padding:12px 14px;border-radius:16px;background:rgba(91,140,255,0.10);border:1px solid rgba(91,140,255,0.28);}';

  html += '.condBox{margin-top:12px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid var(--stroke);}';
  html += '.condTitle{font-weight:950;font-size:14px;}';
  html += '.condSub{margin-top:4px;font-size:12px;color:var(--muted);}';
  html += '.condRow{margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;}';
  html += '.condPill{padding:6px 10px;border-radius:999px;border:1px solid var(--stroke2);background:rgba(255,255,255,0.06);font-size:12px;color:rgba(233,236,241,0.92);font-weight:900;}';
  html += '.condEditArea{margin-top:10px;}';

  html += '.foot{margin-top:18px;font-size:12px;color:var(--muted2);text-align:left;}';

  html += '@media (max-width:560px){';
  html += '  .wrap{padding:16px 14px 24px;}';
  html += '  .h1{font-size:24px;}';
  html += '  .grid2{grid-template-columns:1fr;}';
  html += '  .rangeRow{grid-template-columns:130px 1fr 36px;gap:10px;}';
  html += '  .btn{padding:10px 12px;border-radius:14px;}';
  html += '}';
  html += '</style>';

  html += '<div class="wrap">';
  html += '<div class="topbar">';
  html += '  <div class="brand">' + escapeHtml(t("common.appName")) + '</div>';
  html += '  <div class="lang">';
  html += '    <span class="sectionMeta">' + escapeHtml(t("common.language")) + '</span>';
  html += '    <button id="btnEn" class="btn btnGhost">' + escapeHtml(t("common.english")) + '</button>';
  html += '    <button id="btnKo" class="btn btnGhost">' + escapeHtml(t("common.korean")) + '</button>';
  html += '    <span class="chip">' + escapeHtml(locale) + '</span>';
  html += '  </div>';
  html += '</div>';

  html += '<div class="hero">';
  html += '  <div class="h1">' + escapeHtml(t("home.title")) + '</div>';
  html += '  <div class="sub">' + escapeHtml(t("home.subtitle")) + '</div>';
  html += '</div>';

  if (showOnboard) {
    html += '<div class="onboard">';
    html += '  <div style="font-weight:900;">' + escapeHtml(t("home.onboarding1")) + '</div>';
    html += '  <div class="panelHint" style="margin-top:4px;color:rgba(233,236,241,0.82)">' + escapeHtml(t("home.onboarding2")) + '</div>';
    html += '</div>';
  }

  // Add panel
  html += '<div class="panel">';
  html += '  <div class="panelTitle">' + escapeHtml(t("add.title")) + '</div>';
  html += '  <div class="formRow">';
  html += '    <input id="title" class="input" placeholder="' + escapeHtml(t("add.placeholder")) + '" />';
  html += '    <button id="addTask" class="btn btnPrimary">' + escapeHtml(t("add.addBtn")) + '</button>';
  html += '  </div>';

  // Today's condition block (locked)
  html += '  <div class="condBox">';
  html += '    <div class="condTitle">' + escapeHtml(t("add.todayCondTitle")) + '</div>';
  html += '    <div class="condSub">' + escapeHtml(t("add.todayCondSub")) + '</div>';
  html += '    <div class="condRow">';
  if (cond) {
    html += '      <span class="condPill">E' + cond.energy + '</span>';
    html += '      <span class="condPill">M' + cond.mood + '</span>';
    html += '      <button id="editCond" class="btn btnGhost" style="margin-left:auto;">' + escapeHtml(t("add.editCondBtn")) + '</button>';
  } else {
    html += '      <span class="condPill" style="opacity:0.75;">E?</span>';
    html += '      <span class="condPill" style="opacity:0.75;">M?</span>';
    html += '      <button id="editCond" class="btn btnPrimary" style="margin-left:auto;">' + escapeHtml(t("add.setCondBtn")) + '</button>';
  }
  html += '    </div>';
  html += '    <div class="condEditArea" id="condEditArea" style="display:none;">';
  html += '      <div class="grid2" style="margin-top:10px;">';
  html += '        <div class="rangeRow"><div class="lbl">' + escapeHtml(t("add.energy")) + ' (1~5)</div><input id="energy" type="range" min="1" max="5" step="1" value="' + (cond ? cond.energy : 3) + '"/><div id="energyVal" class="val">' + (cond ? cond.energy : 3) + '</div></div>';
  html += '        <div class="rangeRow"><div class="lbl">' + escapeHtml(t("add.mood")) + ' (1~5)</div><input id="mood" type="range" min="1" max="5" step="1" value="' + (cond ? cond.mood : 3) + '"/><div id="moodVal" class="val">' + (cond ? cond.mood : 3) + '</div></div>';
  html += '      </div>';
  html += '      <div class="btnRow" style="margin-top:10px;">';
  html += '        <button id="saveCond" class="btn btnPrimary">' + escapeHtml(t("add.saveCondBtn")) + '</button>';
  html += '        <button id="cancelCond" class="btn btnGhost">' + escapeHtml(t("add.cancelCondBtn")) + '</button>';
  html += '      </div>';
  html += '    </div>';
  html += '  </div>';

  // Must/Resist sliders (always visible)
  html += '  <div class="grid2">';
  html += '    <div class="rangeRow"><div class="lbl">' + escapeHtml(t("add.must")) + '</div><input id="mustLv" type="range" min="1" max="10" step="1" value="' + lastInputs.mustLv + '"/><div id="mustVal" class="val">' + lastInputs.mustLv + '</div></div>';
  html += '    <div class="rangeRow"><div class="lbl">' + escapeHtml(t("add.resist")) + '</div><input id="resistLv" type="range" min="1" max="10" step="1" value="' + lastInputs.resistLv + '"/><div id="resistVal" class="val">' + lastInputs.resistLv + '</div></div>';
  html += '  </div>';

  html += '  <div class="panelHint" style="margin-top:10px;">' + escapeHtml(t("add.persistHint")) + '</div>';
  html += '  <div id="hint" class="panelHint" style="margin-top:10px;color:rgba(233,236,241,0.86)"></div>';
  html += '</div>';

  // Section header
  html += '<div class="sectionBar">';
  html += '  <div class="sectionTitle">' + escapeHtml(t("list.today")) + '</div>';
  html += '  <div class="sectionMeta">' + escapeHtml(t("list.score")) + '</div>';
  html += '</div>';

  html += '<div class="listArea" id="listArea">';

  if (!cond) {
    // No condition set yet: show gentle block
    html += '<div class="panelHint" style="padding:10px 0;">' + escapeHtml(t("add.needCond")) + '</div>';
  } else if (active.length === 0) {
    html += '<div class="panelHint" style="padding:10px 0;">' + escapeHtml(t("list.empty")) + '</div>';
  } else {
    for (var i = 0; i < active.length; i++) {
      var x = active[i];

      var badge = x.track === "resist"
        ? '<span class="badge badgeResist">' + escapeHtml(locale === "ko" ? "하기싫은 일" : "Resist") + '</span>'
        : '<span class="badge badgeMust">' + escapeHtml(locale === "ko" ? "해야하는 일" : "Must-do") + '</span>';

      // IMPORTANT: English must stay English (no Korean words hardcoded)
      var metaText =
        locale === "ko"
          ? ("E" + cond.energy + " · M" + cond.mood + " · 중요도 " + x.mustLv + "/10 · 저항 " + x.resistLv + "/10")
          : ("E" + cond.energy + " · M" + cond.mood + " · importance " + x.mustLv + "/10 · resistance " + x.resistLv + "/10");

      html += '<div class="card">';
      html += '  <div class="cardTop">';
      html += '    <div style="min-width:0;">';
      html += '      <div class="title">' + escapeHtml(x.title) + '</div>';
      html += '      <div class="metaLine">' + badge + '<span class="meta">' + escapeHtml(metaText) + '</span></div>';
      html += '      <div class="coach">' + escapeHtml(coachLine(x, cond.energy, cond.mood)) + '</div>';
      html += '      <div class="reason"><span style="font-weight:900;opacity:0.9;">' + escapeHtml(t("list.reason")) + ':</span> ' + escapeHtml(reasonLine(x, cond.energy, cond.mood)) + '</div>';
      html += '    </div>';
      html += '    <div class="score">' + x.score + '</div>';
      html += '  </div>';

      html += '  <div class="btnRow">';
      if (shouldRecommendSplit(x)) {
        html += '<button data-split="' + x.id + '" class="btn btnGhost">' + escapeHtml(t("list.split15")) + '</button>';
      }
      html += '    <button data-done="' + x.id + '" class="btn btnDone">' + escapeHtml(t("list.done")) + '</button>';
      html += '    <button data-del="' + x.id + '" class="btn btnDel">' + escapeHtml(t("list.del")) + '</button>';
      html += '  </div>';
      html += '</div>';
    }
  }

  html += '</div>'; // listArea

  if (done.length) {
    html += '<div class="sectionBar" style="margin-top:18px;">';
    html += '  <div class="sectionTitle">' + escapeHtml(t("list.completed")) + '</div>';
    html += '  <div class="sectionMeta"></div>';
    html += '</div>';

    for (var j = 0; j < done.length; j++) {
      var d = done[j];
      html += '<div class="card" style="opacity:0.92;">';
      html += '  <div class="cardTop" style="align-items:center;">';
      html += '    <div class="title" style="font-weight:900;">' + escapeHtml(d.title) + '</div>';
      html += '    <div class="btnRow" style="margin-top:0;">';
      html += '      <button data-undo="' + d.id + '" class="btn btnGhost">' + escapeHtml(t("list.undo")) + '</button>';
      html += '      <button data-del="' + d.id + '" class="btn btnDel">' + escapeHtml(t("list.del")) + '</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    }
  }

  html += '<div class="foot">' + escapeHtml(t("misc.foot")) + '</div>';
  html += '</div>'; // wrap
  html += '</div>'; // root

  app.innerHTML = html;

  if (showOnboard) localStorage.setItem(STORAGE_KEY_ONBOARD, "seen");

  /* ===== Bindings ===== */
  var btnEn = document.getElementById("btnEn");
  var btnKo = document.getElementById("btnKo");
  if (btnEn) btnEn.onclick = function () { setLocale("en"); };
  if (btnKo) btnKo.onclick = function () { setLocale("ko"); };

  var titleEl = document.getElementById("title");
  var mustEl = document.getElementById("mustLv");
  var resistEl = document.getElementById("resistLv");
  var mustVal = document.getElementById("mustVal");
  var resistVal = document.getElementById("resistVal");
  var hintEl = document.getElementById("hint");
  var addBtn = document.getElementById("addTask");

  // Condition UI
  var editCondBtn = document.getElementById("editCond");
  var condEditArea = document.getElementById("condEditArea");
  var energyEl = document.getElementById("energy");
  var moodEl = document.getElementById("mood");
  var energyVal = document.getElementById("energyVal");
  var moodVal = document.getElementById("moodVal");
  var saveCondBtn = document.getElementById("saveCond");
  var cancelCondBtn = document.getElementById("cancelCond");

  function hintText() {
    var mustLv = normalizeLevel(mustEl ? mustEl.value : 5, 5);
    var resistLv = normalizeLevel(resistEl ? resistEl.value : 5, 5);

    var mustPct = levelToPct(mustLv);
    var resistPct = levelToPct(resistLv);

    var threshold = mustPct + getDelta();
    var isResist = resistPct > threshold;

    if (locale === "ko") {
      return isResist
        ? "자동 분류: 하기싫은 일 (저항 " + resistLv + "/10 > 중요도 " + mustLv + "/10)"
        : "자동 분류: 해야하는 일 (저항 " + resistLv + "/10 ≤ 중요도 " + mustLv + "/10)";
    }
    return isResist
      ? "Auto: Resist (resistance " + resistLv + "/10 > importance " + mustLv + "/10)"
      : "Auto: Must-do (resistance " + resistLv + "/10 ≤ importance " + mustLv + "/10)";
  }

  function persistNow() {
    saveInputs({
      mustLv: mustEl ? mustEl.value : 5,
      resistLv: resistEl ? resistEl.value : 5,
    });
  }
  function syncMustResistLabelsAndHint() {
    if (mustEl && mustVal) mustVal.textContent = String(mustEl.value);
    if (resistEl && resistVal) resistVal.textContent = String(resistEl.value);
    if (hintEl) hintEl.textContent = hintText();
  }

  if (mustEl) mustEl.oninput = function () { persistNow(); syncMustResistLabelsAndHint(); };
  if (resistEl) resistEl.oninput = function () { persistNow(); syncMustResistLabelsAndHint(); };

  syncMustResistLabelsAndHint();

  // Condition edit open/close (sliders are hidden until user presses edit)
  if (editCondBtn && condEditArea) {
    editCondBtn.onclick = function () {
      condEditArea.style.display = "block";
    };
  }
  if (energyEl && energyVal) {
    energyEl.oninput = function () { energyVal.textContent = String(energyEl.value); };
  }
  if (moodEl && moodVal) {
    moodEl.oninput = function () { moodVal.textContent = String(moodEl.value); };
  }
  if (cancelCondBtn && condEditArea) {
    cancelCondBtn.onclick = function () {
      condEditArea.style.display = "none";
    };
  }
  if (saveCondBtn) {
    saveCondBtn.onclick = function () {
      var e = clamp(Number(energyEl ? energyEl.value : 3), 1, 5);
      var m = clamp(Number(moodEl ? moodEl.value : 3), 1, 5);
      saveCondition(e, m);
      render(); // re-score + re-render
    };
  }

  // Add task (requires condition)
  if (addBtn) {
    addBtn.onclick = function () {
      ensureMidnightResetApplied();

      var condNow = loadCondition();
      if (!condNow) {
        alert(t("add.needCond"));
        return;
      }

      var title = (titleEl ? titleEl.value : "").trim();
      if (!title) return;

      var mustLv = normalizeLevel(mustEl ? mustEl.value : 5, 5);
      var resistLv = normalizeLevel(resistEl ? resistEl.value : 5, 5);

      var mustPct = levelToPct(mustLv);
      var resistPct = levelToPct(resistLv);

      persistNow();

      var track = autoTrack(mustPct, resistPct);
      var score = calcScore(condNow.energy, condNow.mood, mustPct, resistPct);

      var next = loadTasks();
      next.unshift({
        id: uid(),
        title: title,
        mustLv: mustLv,
        resistLv: resistLv,
        mustPct: mustPct,
        resistPct: resistPct,
        track: track,
        score: score,
        completed: false,
        isChunk: false,
        createdAt: Date.now(),
      });

      saveTasks(next);
      if (titleEl) titleEl.value = "";
      render();
    };
  }

  // Done/Undo/Delete/Split
  var doneBtns = document.querySelectorAll("[data-done]");
  for (var a = 0; a < doneBtns.length; a++) {
    doneBtns[a].onclick = function () {
      var id = this.getAttribute("data-done");
      var next = loadTasks().map(function (x) {
        if (x.id === id) {
          var y = {};
          for (var k in x) y[k] = x[k];
          y.completed = true;
          y.completedAt = Date.now();
          return y;
        }
        return x;
      });
      saveTasks(next);
      render();
    };
  }

  var undoBtns = document.querySelectorAll("[data-undo]");
  for (var u = 0; u < undoBtns.length; u++) {
    undoBtns[u].onclick = function () {
      var id = this.getAttribute("data-undo");
      var next = loadTasks().map(function (x) {
        if (x.id === id) {
          var y = {};
          for (var k in x) y[k] = x[k];
          y.completed = false;
          delete y.completedAt;
          return y;
        }
        return x;
      });
      saveTasks(next);
      render();
    };
  }

  var delBtns = document.querySelectorAll("[data-del]");
  for (var d2 = 0; d2 < delBtns.length; d2++) {
    delBtns[d2].onclick = function () {
      var id = this.getAttribute("data-del");
      var tasksNow = loadTasks();
      var target = null;
      for (var i2 = 0; i2 < tasksNow.length; i2++) {
        if (tasksNow[i2].id === id) { target = tasksNow[i2]; break; }
      }

      if (target && target.completed) {
        saveTasks(tasksNow.filter(function (x) { return x.id !== id; }));
        render();
        return;
      }

      if (confirm(t("list.confirmDel"))) {
        saveTasks(tasksNow.filter(function (x) { return x.id !== id; }));
        render();
      }
    };
  }

  var splitBtns = document.querySelectorAll("[data-split]");
  for (var s2 = 0; s2 < splitBtns.length; s2++) {
    splitBtns[s2].onclick = function () {
      var id = this.getAttribute("data-split");
      var tasksNow = loadTasks();
      var parent = null;
      for (var i3 = 0; i3 < tasksNow.length; i3++) {
        if (tasksNow[i3].id === id) { parent = tasksNow[i3]; break; }
      }
      if (!parent) return;
      if (parent.isChunk) return;

      var chunks = [makeChunk(parent, 1), makeChunk(parent, 2), makeChunk(parent, 3)];
      var next = tasksNow.filter(function (x) { return x.id !== id; });
      next.unshift(chunks[0], chunks[1], chunks[2]);
      saveTasks(next);
      render();
    };
  }
}

/* boot */
(function boot() {
  var app = document.getElementById("app");
  if (!app) document.body.innerHTML = '<div id="app"></div>';

  // Apply midnight reset immediately on load (in case day changed while closed)
  ensureMidnightResetApplied();

  render();
})();
