// دفترچه سرویس ماشین — همگام‌سازی با Google Sheets (Google Apps Script)
// ۱) یک Google Sheet بساز ← Extensions ← Apps Script ← این کد را جایگزین کن
// ۲) مقدار SECRET را به یک رمز دلخواه تغییر بده (همان را در اپ وارد می‌کنی)
// ۳) Deploy ← New deployment ← Web app ← Execute as: Me ← Who has access: Anyone ← Deploy

const SECRET = "rezamehradm94"; // یک رمز تازه بگذار
const CHUNK = 40000; // هر سلول گوگل‌شیت حداکثر ۵۰٬۰۰۰ کاراکتر

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ ok: true, msg: "car logbook sync is running" }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const q = JSON.parse(e.postData.contents);
    if (q.key !== SECRET) return json_({ ok: false, err: "کلید اشتباه است" });
    if (q.act === "get") return json_(get_());
    if (q.act === "put") return json_(put_(q));
    return json_({ ok: false, err: "bad action" });
  } catch (err) {
    return json_({ ok: false, err: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// کل اطلاعات اپ به‌صورت JSON در شیت داخلی _data نگهداری می‌شود
function get_() {
  const sh = sheet_("_data");
  const t = Number(sh.getRange(1, 1).getValue()) || 0;
  const n = sh.getLastRow() - 1;
  if (n < 1) return { ok: true, j: null, t: 0 };
  const j = sh.getRange(2, 1, n, 1).getValues().map(r => r[0]).join("");
  return { ok: true, t: t, j: j };
}

function put_(q) {
  const sh = sheet_("_data");
  const old = Number(sh.getRange(1, 1).getValue()) || 0;
  const stale = q.base !== undefined ? (old && q.base !== old) : (old && q.t && q.t < old);
  if (stale) return { ok: true, stale: true, t: old }; // شیت از دستگاه دیگری تغییر کرده
  const parts = [];
  for (let i = 0; i < q.j.length; i += CHUNK) parts.push([q.j.substr(i, CHUNK)]);
  sh.clear();
  sh.getRange(1, 1).setValue(q.t || Date.now());
  const rg = sh.getRange(2, 1, parts.length, 1);
  rg.setNumberFormat("@");
  rg.setValues(parts);
  try { views_(JSON.parse(q.j)); } catch (e) {}
  return { ok: true, t: q.t };
}

// جدول‌های خوانا (مثل اکسل) برای دیدن و تحلیل: سرویس‌ها، قطعات، بنزین، مدارک
function views_(st) {
  const mk = (name, head, rows, dateCol) => {
    const sh = sheet_(name);
    sh.clear();
    const all = [head].concat(rows);
    sh.getRange(1, dateCol, all.length, 1).setNumberFormat("@");
    sh.getRange(1, 1, all.length, head.length).setValues(all);
    sh.getRange(1, 1, 1, head.length).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
  };
  const S = [], P = [], F = [], D = [];
  (st.cars || []).forEach(c => {
    (c.log || []).forEach(e => {
      const row = [c.name, e.d || "", e.item || "", e.km || 0, e.c || 0, e.w || "", e.n || ""];
      if (e.t === "svc") S.push(row);
      else if (e.t === "part") P.push(row);
      else if (e.t === "fuel") F.push(row.concat([e.l || 0, e.pr || 0]));
    });
    (c.docs || []).forEach(d => D.push([c.name, d.n, d.d || ""]));
  });
  const H = ["ماشین", "تاریخ", "مورد", "کیلومتر", "هزینه (تومان)", "محل", "توضیحات"];
  mk("سرویس‌ها", H, S, 2);
  mk("قطعات", H, P, 2);
  mk("بنزین", H.concat(["لیتر", "قیمت هر لیتر"]), F, 2);
  mk("مدارک", ["ماشین", "مدرک", "تاریخ انقضا"], D, 3);
}
