/* =========================
   CONDIA – Free MVP v1 (Design refresh, copy-paste)
   - Layout: centered container (not too wide)
   - Readability: clearer hierarchy, spacing, contrast
   - Mobile: 1-column sliders, no overlap, buttons always visible
   - Logic: unchanged (except: removed EI/TF profile influence)
   ========================= */

var STORAGE_KEY_TASKS = "condia.tasks.v1";
var STORAGE_KEY_LOCALE = "condia.locale.v1";
var STORAGE_KEY_ONBOARD = "condia.onboard.v1";
var STORAGE_KEY_INPUTS = "condia.inputs.v1";

var DICT = {
  ko: {
    common: {
      appName: "CONDIA",
      language: "언어",
      english: "영어",
      korean: "한국어",
    },
    home: {
      title: "무엇을 할지가 아니라, 지금 성공할 일을 고릅니다.",
      subtitle:
        "에너지·기분·저항감을 반영해 지금 착수 확률이 가장 높은 일부터 정렬합니다.",
      onboarding1: "지금 컨디션에서 성공 확률이 높은 일부터 보여줍니다.",
      onboarding2: "부담되면, 15분만 쪼개서 시작해도 됩니다.",
    },
    add: {
      title: "할 일 추가",
      placeholder: "예) 견적서 1차 작성",
      addBtn: "추가",
      must: "해야함(%)",
      resist: "저항(%)",
      energy: "에너지",
      mood: "기분",
      trackLabel: "분류",
      trackMust: "해야하는 일",
      trackResist: "하기싫은 일",
      persistHint: "이전 컨디션이 그대로 적용됩니다. 필요할 때만 조정하세요.",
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
      cancel: "취소",
      confirm: "삭제",
    },
  },
  en: {
    common: {
      appName: "CONDIA",
      language: "Language",
      english: "English",
      korean: "Korean",
    },
    home: {
      title: "Not what to do - what you can succeed at right now.",
      subtitle:
        "We prioritize tasks by your energy, mood, and resistance - so you start where success is most likely.",
      onboarding1:
        "We show tasks with the highest chance of success right now.",
      onboarding2: "If it feels heavy, start with just 15 minutes.",
    },
    add: {
      title: "Add a task",
      placeholder: "e.g., Draft the first estimate",
      addBtn: "Add",
      must: "Must (%)",
      resist: "Resistance (%)",
      energy: "Energy",
      mood: "Mood",
      trackLabel: "Track",
      trackMust: "Must-do",
      trackResist: "Resist",
      persistHint: "Your last condition is applied. Adjust only if needed.",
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
      cancel: "Cancel",
      confirm: "Delete",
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

/* Storage */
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
function loadInputs() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_INPUTS);
    if (!raw) return { mustPct: 50, resistPct: 50, energy: 3, mood: 3 };
    var p = JSON.parse(raw);
    if (!p || typeof p !== "object")
      return { mustPct: 50, resistPct: 50, energy: 3, mood: 3 };
    return {
      mustPct: clamp(Number(p.mustPct), 0, 100),
      resistPct: clamp(Number(p.resistPct), 0, 100),
      energy: clamp(Number(p.energy), 1, 5),
      mood: clamp(Number(p.mood), 1, 5),
    };
  } catch (e) {
    return { mustPct: 50, resistPct: 50, energy: 3, mood: 3 };
  }
}
function saveInputs(p) {
  localStorage.setItem(
    STORAGE_KEY_INPUTS,
    JSON.stringify({
      mustPct: clamp(Number(p.mustPct), 0, 100),
      resistPct: clamp(Number(p.resistPct), 0, 100),
      energy: clamp(Number(p.energy), 1, 5),
      mood: clamp(Number(p.mood), 1, 5),
    })
  );
}

/* Core logic (profile removed; fixed weights) */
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
  if (task.energy <= 2 || task.mood <= 2) return true;
  if (task.resistPct - task.mustPct >= 20) return true;
  return false;
}
function coachLine(task) {
  var isResist = task.track === "resist";
  var low = task.energy <= 2 || task.mood <= 2;

  if (isResist && low)
    return locale === "ko"
      ? "오늘은 완성이 아니라 착수만. 15분만 해도 성공입니다."
      : "Today, aim for starting-not finishing. 15 minutes is a win.";
  if (isResist && !low)
    return locale === "ko"
      ? "저항은 있지만 지금 컨디션이면 15분 착수가 적당합니다."
      : "There’s resistance, but your condition supports a 15-minute start.";
  if (!isResist && low)
    return locale === "ko"
      ? "에너지가 낮으니 가볍게 처리하세요."
      : "Keep it light-your energy is low.";
  return locale === "ko"
    ? "지금 처리하기 좋은 타이밍입니다."
    : "Good timing to get this done.";
}
function reasonLine(task) {
  var parts = [];
  if (task.track === "resist")
    parts.push(
      locale === "ko" ? "저항이 기준보다 큼" : "Resistance exceeds threshold"
    );
  else
    parts.push(
      locale === "ko" ? "저항이 기준 이내" : "Resistance within threshold"
    );

  if (task.resistPct >= 70)
    parts.push(locale === "ko" ? "저항 70%↑" : "Resistance 70%+");
  if (task.energy <= 2)
    parts.push(locale === "ko" ? "에너지 낮음" : "Low energy");
  if (task.mood <= 2) parts.push(locale === "ko" ? "기분 낮음" : "Low mood");
  if (task.resistPct - task.mustPct >= 20)
    parts.push(
      locale === "ko" ? "저항-해야함 격차 큼" : "Large resist-must gap"
    );
  return parts.join(locale === "ko" ? " · " : " · ");
}

/* Helpers */
function escapeHtml(s) {
  s = String(s);
  return s
    .split("&")
    .join("&amp;")
    .split("<")
    .join("&lt;")
    .split(">")
    .join("&gt;")
    .split('"')
    .join("&quot;")
    .split("'")
    .join("&#039;");
}
function uid() {
  return (
    "t_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16)
  );
}
function makeChunk(parent, index) {
  return {
    id: uid(),
    title: parent.title + " - 15m #" + index,
    energy: parent.energy,
    mood: parent.mood,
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

/* =========================
      Delete Confirm Modal (NEW) - 디자인만 추가, 레이아웃/로직 유지
      ========================= */
function ensureDeleteModal() {
  var exist = document.getElementById("condiaDeleteModal");
  if (exist) return exist;

  var el = document.createElement("div");
  el.id = "condiaDeleteModal";
  el.style.display = "none";
  el.innerHTML =
    "" +
    '<div class="cModalOverlay" id="cModalOverlay">' +
    '  <div class="cModalPanel" role="dialog" aria-modal="true">' +
    '    <div class="cModalTitle" id="cModalTitle"></div>' +
    '    <div class="cModalDesc" id="cModalDesc"></div>' +
    '    <div class="cModalBtns">' +
    '      <button class="btn btnGhost" id="cModalCancel"></button>' +
    '      <button class="btn btnDel" id="cModalConfirm"></button>' +
    "    </div>" +
    "  </div>" +
    "</div>";

  document.body.appendChild(el);

  // overlay click -> cancel
  var overlay = el.querySelector("#cModalOverlay");
  overlay.onclick = function (e) {
    if (e.target === overlay) hideDeleteModal();
  };

  return el;
}

var _pendingDeleteId = null;

function showDeleteModal(taskId) {
  _pendingDeleteId = taskId;

  var modal = ensureDeleteModal();
  modal.style.display = "block";

  var titleEl = modal.querySelector("#cModalTitle");
  var descEl = modal.querySelector("#cModalDesc");
  var cancelBtn = modal.querySelector("#cModalCancel");
  var confirmBtn = modal.querySelector("#cModalConfirm");

  // 기존 문구 그대로 사용 (confirmDel)
  titleEl.textContent = String(t("list.confirmDel"));
  descEl.textContent =
    locale === "ko"
      ? "삭제하면 되돌릴 수 없습니다."
      : "This action cannot be undone.";

  cancelBtn.textContent = String(t("list.cancel"));
  confirmBtn.textContent = String(t("list.confirm"));

  cancelBtn.onclick = function () {
    hideDeleteModal();
  };

  confirmBtn.onclick = function () {
    if (!_pendingDeleteId) {
      hideDeleteModal();
      return;
    }
    var id = _pendingDeleteId;
    _pendingDeleteId = null;

    var tasksNow = loadTasks();
    saveTasks(
      tasksNow.filter(function (x) {
        return x.id !== id;
      })
    );
    hideDeleteModal();
    render();
  };
}

function hideDeleteModal() {
  var modal = document.getElementById("condiaDeleteModal");
  if (modal) modal.style.display = "none";
  _pendingDeleteId = null;
}

/* Render */
function render() {
  try {
    document.documentElement.style.background = "#0b1020";
    document.body.style.background = "#0b1020";
    document.body.style.margin = "0";
    document.body.style.color = "#e9ecf1";
    document.body.style.display = "block";
  } catch (e) {}

  var tasks = loadTasks();
  var lastInputs = loadInputs();

  tasks = tasks.map(function (x) {
    var mustPct = clamp(Number(x.mustPct != null ? x.mustPct : 50), 0, 100);
    var resistPct = clamp(
      Number(x.resistPct != null ? x.resistPct : 50),
      0,
      100
    );
    var energy = clamp(Number(x.energy != null ? x.energy : 3), 1, 5);
    var mood = clamp(Number(x.mood != null ? x.mood : 3), 1, 5);

    var track = autoTrack(mustPct, resistPct);
    var score = calcScore(energy, mood, mustPct, resistPct);

    var out = {};
    for (var k in x) out[k] = x[k];
    out.mustPct = mustPct;
    out.resistPct = resistPct;
    out.energy = energy;
    out.mood = mood;
    out.track = track;
    out.score = score;
    return out;
  });

  var active = tasks
    .filter(function (x) {
      return !x.completed;
    })
    .sort(function (a, b) {
      return b.score - a.score;
    });

  var done = tasks
    .filter(function (x) {
      return x.completed;
    })
    .sort(function (a, b) {
      return (b.completedAt || 0) - (a.completedAt || 0);
    });

  var showOnboard = !localStorage.getItem(STORAGE_KEY_ONBOARD);

  var app = document.getElementById("app");
  if (!app) return;

  // build final HTML ONCE
  var html = "";
  html += '<div class="root">';
  html += "<style>";
  html +=
    ":root{--bg:#0b1020;--panel:rgba(255,255,255,0.05);--panel2:rgba(255,255,255,0.07);--stroke:rgba(255,255,255,0.10);--stroke2:rgba(255,255,255,0.14);--text:#e9ecf1;--muted:rgba(233,236,241,0.78);--muted2:rgba(233,236,241,0.62);}";
  html +=
    "html,body{background:var(--bg)!important;color:var(--text)!important;}";
  html +=
    '.root{min-height:100vh;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,"Noto Sans KR",Arial,sans-serif;}';
  html += ".wrap{max-width:760px;margin:0 auto;padding:18px 16px 28px;}";
  html +=
    ".topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0 14px;border-bottom:1px solid var(--stroke);}";
  html += ".brand{font-weight:900;letter-spacing:0.4px;}";
  html +=
    ".lang{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;}";
  html +=
    ".chip{padding:4px 8px;border-radius:999px;background:rgba(120,160,255,0.16);border:1px solid rgba(120,160,255,0.32);font-size:12px;}";
  html +=
    ".btn{appearance:none;border:1px solid var(--stroke2);background:rgba(255,255,255,0.08);color:var(--text);padding:9px 12px;border-radius:12px;cursor:pointer;font-weight:800;line-height:1;}";
  html +=
    ".btnPrimary{background:rgba(91,140,255,0.26);border-color:rgba(91,140,255,0.46);}";

  html += ".hero{padding:16px 0 10px;}";
  html +=
    ".h1{font-size:28px;font-weight:950;line-height:1.12;letter-spacing:-0.3px;}";
  html +=
    ".sub{margin-top:10px;font-size:14px;line-height:1.55;color:var(--muted);max-width:60ch;}";

  html +=
    ".panel{margin:14px 0 0;padding:14px;border-radius:16px;background:var(--panel);border:1px solid var(--stroke);}";
  html += ".panelTitle{font-weight:900;}";
  html += ".panelHint{margin-top:4px;font-size:12px;color:var(--muted2);}";

  html += ".formRow{margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;}";
  html +=
    ".input{flex:1;min-width:220px;padding:11px 12px;border-radius:12px;border:1px solid var(--stroke2);background:rgba(0,0,0,0.18);color:var(--text);outline:none;}";
  html +=
    ".grid2{margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;}";

  html +=
    ".rangeRow{display:grid;grid-template-columns:100px 1fr 54px;gap:12px;align-items:center;}";
  html += ".lbl{font-size:13px;color:var(--muted);}";
  html += ".val{text-align:right;font-size:13px;color:var(--muted);}";
  html +=
    "input[type=range]{width:100%;margin:0;display:block;accent-color:#7aa0ff;}";

  html +=
    ".sectionBar{margin:16px 0 10px;display:flex;align-items:center;justify-content:space-between;}";
  html += ".sectionTitle{font-size:18px;font-weight:950;}";
  html += ".sectionMeta{font-size:12px;color:var(--muted2);}";

  html += ".listArea{margin-top:0;}";
  html +=
    ".card{margin:10px 0;padding:14px;border-radius:18px;border:1px solid var(--stroke);background:var(--panel2);}";
  html +=
    ".cardTop{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;}";
  html += ".title{font-size:16px;font-weight:950;word-break:break-word;}";
  html += ".score{font-weight:950;opacity:0.95;}";
  html +=
    ".metaLine{margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;}";
  html += ".meta{font-size:12px;color:var(--muted);}";

  html +=
    ".badge{font-size:12px;padding:3px 8px;border-radius:999px;border:1px solid var(--stroke2);}";
  html +=
    ".badgeMust{background:rgba(120,255,160,0.14);border-color:rgba(120,255,160,0.28);}";
  html +=
    ".badgeResist{background:rgba(255,120,120,0.14);border-color:rgba(255,120,120,0.28);}";

  html +=
    ".coach{margin-top:10px;font-size:13px;line-height:1.45;color:rgba(233,236,241,0.92);}";
  html +=
    ".reason{margin-top:8px;font-size:12px;line-height:1.45;color:var(--muted);}";

  html +=
    ".btnRow{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-start;}";
  html +=
    ".btnDone{background:rgba(120,255,160,0.18);border-color:rgba(120,255,160,0.30);}";
  html +=
    ".btnDel{background:rgba(255,120,120,0.16);border-color:rgba(255,120,120,0.30);}";
  html += ".btnGhost{background:rgba(255,255,255,0.06);}";

  html +=
    ".onboard{margin-top:12px;padding:12px 14px;border-radius:16px;background:rgba(91,140,255,0.10);border:1px solid rgba(91,140,255,0.28);}";

  html +=
    ".foot{margin-top:18px;font-size:12px;color:var(--muted2);text-align:left;}";

  /* ===== Modal styles (NEW) - 기존 테마 그대로 ===== */
  html +=
    ".cModalOverlay{position:fixed;inset:0;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;}";
  html +=
    ".cModalPanel{width:min(420px, calc(100vw - 28px));border-radius:16px;border:1px solid var(--stroke2);background:rgba(12,16,32,0.96);backdrop-filter: blur(10px);padding:14px;}";
  html += ".cModalTitle{font-weight:950;font-size:14px;letter-spacing:-0.2px;}";
  html +=
    ".cModalDesc{margin-top:6px;font-size:12px;color:var(--muted);line-height:1.45;}";
  html +=
    ".cModalBtns{margin-top:12px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;}";

  html += "@media (max-width:560px){";
  html += "  .wrap{padding:16px 14px 24px;}";
  html += "  .h1{font-size:24px;}";
  html += "  .grid2{grid-template-columns:1fr;}";
  html += "  .rangeRow{grid-template-columns:92px 1fr 46px;gap:10px;}";
  html += "  .btn{padding:10px 12px;border-radius:14px;}";
  html += "}";
  html += "</style>";

  html += '<div class="wrap">';

  html += '<div class="topbar">';
  html += '  <div class="brand">' + escapeHtml(t("common.appName")) + "</div>";
  html += '  <div class="lang">';
  html +=
    '    <span class="sectionMeta">' +
    escapeHtml(t("common.language")) +
    "</span>";
  html +=
    '    <button id="btnEn" class="btn btnGhost">' +
    escapeHtml(t("common.english")) +
    "</button>";
  html +=
    '    <button id="btnKo" class="btn btnGhost">' +
    escapeHtml(t("common.korean")) +
    "</button>";
  html += '    <span class="chip">' + escapeHtml(locale) + "</span>";
  html += "  </div>";
  html += "</div>";

  html += '<div class="hero">';
  html += '  <div class="h1">' + escapeHtml(t("home.title")) + "</div>";
  html += '  <div class="sub">' + escapeHtml(t("home.subtitle")) + "</div>";
  html += "</div>";

  if (showOnboard) {
    html += '<div class="onboard">';
    html +=
      '  <div style="font-weight:900;">' +
      escapeHtml(t("home.onboarding1")) +
      "</div>";
    html +=
      '  <div class="panelHint" style="margin-top:4px;color:rgba(233,236,241,0.82)">' +
      escapeHtml(t("home.onboarding2")) +
      "</div>";
    html += "</div>";
  }

  // Add panel
  html += '<div class="panel">';
  html += '  <div class="panelTitle">' + escapeHtml(t("add.title")) + "</div>";
  html += '  <div class="formRow">';
  html +=
    '    <input id="title" class="input" placeholder="' +
    escapeHtml(t("add.placeholder")) +
    '" />';
  html +=
    '    <button id="addTask" class="btn btnPrimary">' +
    escapeHtml(t("add.addBtn")) +
    "</button>";
  html += "  </div>";

  html += '  <div class="grid2">';
  html +=
    '    <div class="rangeRow"><div class="lbl">' +
    escapeHtml(t("add.must")) +
    '</div><input id="mustPct" type="range" min="0" max="100" value="' +
    lastInputs.mustPct +
    '"/><div id="mustVal" class="val">' +
    lastInputs.mustPct +
    "%</div></div>";
  html +=
    '    <div class="rangeRow"><div class="lbl">' +
    escapeHtml(t("add.resist")) +
    '</div><input id="resistPct" type="range" min="0" max="100" value="' +
    lastInputs.resistPct +
    '"/><div id="resistVal" class="val">' +
    lastInputs.resistPct +
    "%</div></div>";
  html +=
    '    <div class="rangeRow"><div class="lbl">' +
    escapeHtml(t("add.energy")) +
    ' (1~5)</div><input id="energy" type="range" min="1" max="5" value="' +
    lastInputs.energy +
    '"/><div id="energyVal" class="val">' +
    lastInputs.energy +
    "</div></div>";
  html +=
    '    <div class="rangeRow"><div class="lbl">' +
    escapeHtml(t("add.mood")) +
    ' (1~5)</div><input id="mood" type="range" min="1" max="5" value="' +
    lastInputs.mood +
    '"/><div id="moodVal" class="val">' +
    lastInputs.mood +
    "</div></div>";
  html += "  </div>";

  html +=
    '  <div class="panelHint" style="margin-top:10px;">' +
    escapeHtml(t("add.persistHint")) +
    "</div>";
  html +=
    '  <div id="hint" class="panelHint" style="margin-top:10px;color:rgba(233,236,241,0.86)"></div>';
  html += "</div>";

  // Section header
  html += '<div class="sectionBar">';
  html +=
    '  <div class="sectionTitle">' + escapeHtml(t("list.today")) + "</div>";
  html +=
    '  <div class="sectionMeta">' + escapeHtml(t("list.score")) + "</div>";
  html += "</div>";

  // list area
  html += '<div class="listArea" id="listArea">';

  if (active.length === 0) {
    html +=
      '<div class="panelHint" style="padding:10px 0;">' +
      escapeHtml(t("list.empty")) +
      "</div>";
  } else {
    for (var i = 0; i < active.length; i++) {
      var x = active[i];
      var badge =
        x.track === "resist"
          ? '<span class="badge badgeResist">' +
            escapeHtml(t("add.trackResist")) +
            "</span>"
          : '<span class="badge badgeMust">' +
            escapeHtml(t("add.trackMust")) +
            "</span>";

      html += '<div class="card">';
      html += '  <div class="cardTop">';
      html += '    <div style="min-width:0;">';
      html += '      <div class="title">' + escapeHtml(x.title) + "</div>";
      html +=
        '      <div class="metaLine">' +
        badge +
        '<span class="meta">E' +
        x.energy +
        " · M" +
        x.mood +
        " · must " +
        x.mustPct +
        "% · resist " +
        x.resistPct +
        "%</span></div>";
      html += '      <div class="coach">' + escapeHtml(coachLine(x)) + "</div>";
      html +=
        '      <div class="reason"><span style="font-weight:900;opacity:0.9;">' +
        escapeHtml(t("list.reason")) +
        ":</span> " +
        escapeHtml(reasonLine(x)) +
        "</div>";
      html += "    </div>";
      html += '    <div class="score">' + x.score + "</div>";
      html += "  </div>";

      html += '  <div class="btnRow">';
      if (shouldRecommendSplit(x)) {
        html +=
          '<button data-split="' +
          x.id +
          '" class="btn btnGhost">' +
          escapeHtml(t("list.split15")) +
          "</button>";
      }
      html +=
        '    <button data-done="' +
        x.id +
        '" class="btn btnDone">' +
        escapeHtml(t("list.done")) +
        "</button>";
      html +=
        '    <button data-del="' +
        x.id +
        '" class="btn btnDel">' +
        escapeHtml(t("list.del")) +
        "</button>";
      html += "  </div>";
      html += "</div>";
    }
  }

  html += "</div>"; // listArea end

  // Done section
  if (done.length) {
    html += '<div class="sectionBar" style="margin-top:18px;">';
    html +=
      '  <div class="sectionTitle">' +
      escapeHtml(t("list.completed")) +
      "</div>";
    html += '  <div class="sectionMeta"></div>';
    html += "</div>";

    for (var j = 0; j < done.length; j++) {
      var d = done[j];
      html += '<div class="card" style="opacity:0.92;">';
      html += '  <div class="cardTop" style="align-items:center;">';
      html +=
        '    <div class="title" style="font-weight:900;">' +
        escapeHtml(d.title) +
        "</div>";
      html += '    <div class="btnRow" style="margin-top:0;">';
      html +=
        '      <button data-undo="' +
        d.id +
        '" class="btn btnGhost">' +
        escapeHtml(t("list.undo")) +
        "</button>";
      html +=
        '      <button data-del="' +
        d.id +
        '" class="btn btnDel">' +
        escapeHtml(t("list.del")) +
        "</button>";
      html += "    </div>";
      html += "  </div>";
      html += "</div>";
    }
  }

  // Foot inside wrap
  html += '<div class="foot">';
  html +=
    locale === "ko"
      ? "모든 데이터는 이 기기에만 저장됩니다. 서버로 전송되지 않습니다."
      : "All data stays on this device. Nothing is sent to a server.";
  html += "</div>";

  html += "</div>"; // wrap
  html += "</div>"; // root

  app.innerHTML = html;

  if (showOnboard) localStorage.setItem(STORAGE_KEY_ONBOARD, "seen");

  /* Bindings */
  var btnEn = document.getElementById("btnEn");
  var btnKo = document.getElementById("btnKo");
  if (btnEn)
    btnEn.onclick = function () {
      setLocale("en");
    };
  if (btnKo)
    btnKo.onclick = function () {
      setLocale("ko");
    };

  var titleEl = document.getElementById("title");
  var mustEl = document.getElementById("mustPct");
  var resistEl = document.getElementById("resistPct");
  var energyEl = document.getElementById("energy");
  var moodEl = document.getElementById("mood");

  var mustVal = document.getElementById("mustVal");
  var resistVal = document.getElementById("resistVal");
  var energyVal = document.getElementById("energyVal");
  var moodVal = document.getElementById("moodVal");

  var hintEl = document.getElementById("hint");
  var addBtn = document.getElementById("addTask");

  function hintText() {
    var mustPct = clamp(Number(mustEl ? mustEl.value : 50), 0, 100);
    var resistPct = clamp(Number(resistEl ? resistEl.value : 50), 0, 100);
    var threshold = mustPct + getDelta();
    var isResist = resistPct > threshold;

    if (locale === "ko") {
      return isResist
        ? "자동 분류: 하기싫은일 (저항 " +
            resistPct +
            "% > 기준 " +
            threshold +
            "% = 해야함 " +
            mustPct +
            "%)"
        : "자동 분류: 해야하는일 (저항 " +
            resistPct +
            "% ≤ 기준 " +
            threshold +
            "% = 해야함 " +
            mustPct +
            "%)";
    }
    return isResist
      ? "Auto: Resist (resistance " +
          resistPct +
          "% > threshold " +
          threshold +
          "% = must " +
          mustPct +
          "%)"
      : "Auto: Must-do (resistance " +
          resistPct +
          "% ≤ threshold " +
          threshold +
          "% = must " +
          mustPct +
          "%)";
  }

  function persistNow() {
    saveInputs({
      mustPct: mustEl ? mustEl.value : 50,
      resistPct: resistEl ? resistEl.value : 50,
      energy: energyEl ? energyEl.value : 3,
      mood: moodEl ? moodEl.value : 3,
    });
  }
  function syncAllLabelsAndHint() {
    if (mustEl && mustVal) mustVal.textContent = String(mustEl.value) + "%";
    if (resistEl && resistVal)
      resistVal.textContent = String(resistEl.value) + "%";
    if (energyEl && energyVal) energyVal.textContent = String(energyEl.value);
    if (moodEl && moodVal) moodVal.textContent = String(moodEl.value);
    if (hintEl) hintEl.textContent = hintText();
  }

  if (mustEl)
    mustEl.oninput = function () {
      persistNow();
      syncAllLabelsAndHint();
    };
  if (resistEl)
    resistEl.oninput = function () {
      persistNow();
      syncAllLabelsAndHint();
    };
  if (energyEl)
    energyEl.oninput = function () {
      persistNow();
      syncAllLabelsAndHint();
    };
  if (moodEl)
    moodEl.oninput = function () {
      persistNow();
      syncAllLabelsAndHint();
    };

  syncAllLabelsAndHint();

  if (addBtn) {
    addBtn.onclick = function () {
      var title = (titleEl ? titleEl.value : "").trim();
      if (!title) return;

      var mustPct = clamp(Number(mustEl ? mustEl.value : 50), 0, 100);
      var resistPct = clamp(Number(resistEl ? resistEl.value : 50), 0, 100);
      var energy = clamp(Number(energyEl ? energyEl.value : 3), 1, 5);
      var mood = clamp(Number(moodEl ? moodEl.value : 3), 1, 5);

      persistNow();

      var track = autoTrack(mustPct, resistPct);
      var score = calcScore(energy, mood, mustPct, resistPct);

      var next = loadTasks();
      next.unshift({
        id: uid(),
        title: title,
        mustPct: mustPct,
        resistPct: resistPct,
        energy: energy,
        mood: mood,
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

  // ===== Delete handler: confirm() -> modal (ONLY change) =====
  var delBtns = document.querySelectorAll("[data-del]");
  for (var d2 = 0; d2 < delBtns.length; d2++) {
    delBtns[d2].onclick = function () {
      var id = this.getAttribute("data-del");
      var tasksNow = loadTasks();
      var target = null;
      for (var i2 = 0; i2 < tasksNow.length; i2++) {
        if (tasksNow[i2].id === id) {
          target = tasksNow[i2];
          break;
        }
      }

      // completed는 기존 로직 유지: 확인 없이 즉시 삭제
      if (target && target.completed) {
        saveTasks(
          tasksNow.filter(function (x) {
            return x.id !== id;
          })
        );
        render();
        return;
      }

      // active는 모달로 확인
      showDeleteModal(id);
    };
  }

  var splitBtns = document.querySelectorAll("[data-split]");
  for (var s2 = 0; s2 < splitBtns.length; s2++) {
    splitBtns[s2].onclick = function () {
      var id = this.getAttribute("data-split");
      var tasksNow = loadTasks();
      var parent = null;
      for (var i3 = 0; i3 < tasksNow.length; i3++) {
        if (tasksNow[i3].id === id) {
          parent = tasksNow[i3];
          break;
        }
      }
      if (!parent) return;
      if (parent.isChunk) return;

      var chunks = [
        makeChunk(parent, 1),
        makeChunk(parent, 2),
        makeChunk(parent, 3),
      ];
      var next = tasksNow.filter(function (x) {
        return x.id !== id;
      });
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
  render();
})();
