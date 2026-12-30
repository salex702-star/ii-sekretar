(function () {
  "use strict";

  var data = window.APP_DATA || { deadlines: [], mails: [], reference: [], plan: [] };
  var content = document.getElementById("content");
  var tabsEl = document.getElementById("tabs");
  var currentTab = "deadlines";

  document.getElementById("school").textContent = data.school || "";
  document.getElementById("updated").textContent = data.updated || "";

  var MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseDmy(str) {
    var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(str || "");
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }

  function daysInfo(dateStr) {
    var end = parseDmy(dateStr);
    if (!end) return null;
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var diff = Math.round((end - today) / 86400000);
    if (diff < 0) return { text: "срок прошёл", cls: "past" };
    if (diff === 0) return { text: "сегодня", cls: "today" };
    if (diff === 1) return { text: "завтра", cls: "soon" };
    if (diff <= 4) return { text: "через " + diff + " дн.", cls: "soon" };
    return { text: "через " + diff + " дн.", cls: "later" };
  }

  function tagClass(tag) {
    var t = String(tag || "").toLowerCase();
    if (t.indexOf("сроч") !== -1) return "urgent";
    if (t.indexOf("гиа") !== -1) return "gia";
    if (t.indexOf("учен") !== -1) return "pupil";
    return "info";
  }

  function initials(name) {
    var words = String(name || "").split(/\s+/).filter(function (w) {
      return /^[А-ЯA-Z]/.test(w);
    });
    return words.slice(0, 2).map(function (w) { return w[0]; }).join("") || "?";
  }

  function renderDeadlines() {
    var list = (data.deadlines || []).slice().sort(function (a, b) {
      var da = parseDmy(a.date), db = parseDmy(b.date);
      return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
    });
    if (!list.length) return '<div class="empty">Сроков нет</div>';
    return list.map(function (d) {
      var dt = parseDmy(d.date) || new Date();
      var info = daysInfo(d.date);
      return '' +
        '<div class="card deadline">' +
          '<div class="dl-side">' +
            '<div class="dl-day">' + String(dt.getDate()).padStart(2, "0") + '</div>' +
            '<div class="dl-mon">' + MONTHS[dt.getMonth()] + '</div>' +
          '</div>' +
          '<div class="dl-body">' +
            '<div class="dl-head">' +
              (d.tag ? '<span class="tag ' + tagClass(d.tag) + '">' + esc(d.tag) + '</span>' : '') +
              (info ? '<span class="days ' + info.cls + '">' + info.text + '</span>' : '') +
            '</div>' +
            '<h3>' + esc(d.title) + '</h3>' +
            '<p>' + esc(d.note) + '</p>' +
            (d.src ? '<div class="src">' + esc(d.src) + '</div>' : '') +
          '</div>' +
        '</div>';
    }).join("");
  }

  function renderMails() {
    var list = data.mails || [];
    if (!list.length) return '<div class="empty">Писем нет</div>';
    return list.map(function (m) {
      return '' +
        '<div class="card mail">' +
          '<div class="mail-top">' +
            '<div class="avatar">' + esc(initials(m.from)) + '</div>' +
            '<div>' +
              '<div class="mail-from">' + esc(m.from) + '</div>' +
              '<div class="mail-date">' + esc(m.date) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mail-subject">' + esc(m.subject) + '</div>' +
          '<div class="mail-summary">' + esc(m.summary) + '</div>' +
        '</div>';
    }).join("");
  }

  function renderRef() {
    var groups = data.reference || [];
    if (!groups.length) return '<div class="empty">Справочник пуст</div>';
    return groups.map(function (g) {
      return '' +
        '<div class="card">' +
          '<div class="group-title">' + esc(g.group) + '</div>' +
          (g.items || []).map(function (it) {
            var value = esc(it.value);
            if (it.href) {
              value = '<a class="ref-value" href="' + esc(it.href) + '" target="_blank" rel="noopener">' + value + '</a>';
            } else {
              value = '<span class="ref-value">' + value + '</span>';
            }
            return '<div class="ref-row">' +
              '<div class="ref-label">' + esc(it.label) + '</div>' +
              value +
            '</div>';
          }).join("") +
        '</div>';
    }).join("");
  }

  var PLAN_KEY = "dsh_secretary_plan_v1";

  function loadChecks() {
    try {
      return JSON.parse(localStorage.getItem(PLAN_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveChecks(arr) {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(arr)); } catch (e) {}
  }

  function renderPlan() {
    var list = data.plan || [];
    if (!list.length) return '<div class="empty">Задач нет</div>';
    var checks = loadChecks();
    return list.map(function (p, i) {
      var done = !!checks[i];
      return '' +
        '<div class="card plan-item' + (done ? " done" : "") + '">' +
          '<input type="checkbox" data-plan="' + i + '"' + (done ? " checked" : "") + '>' +
          '<span class="plan-text">' + esc(p.text) + '</span>' +
        '</div>';
    }).join("");
  }

  function render() {
    if (currentTab === "deadlines") content.innerHTML = renderDeadlines();
    else if (currentTab === "mails") content.innerHTML = renderMails();
    else if (currentTab === "ref") content.innerHTML = renderRef();
    else if (currentTab === "plan") content.innerHTML = renderPlan();

    if (currentTab === "plan") {
      content.querySelectorAll("input[type=checkbox]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          var checks = loadChecks();
          checks[Number(cb.getAttribute("data-plan"))] = cb.checked;
          saveChecks(checks);
          renderPlan();
        });
      });
    }
  }

  tabsEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".tab");
    if (!btn) return;
    currentTab = btn.getAttribute("data-tab");
    tabsEl.querySelectorAll(".tab").forEach(function (b) {
      b.classList.toggle("active", b === btn);
    });
    render();
  });

  render();
})();
