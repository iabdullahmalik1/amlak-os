/*
  Amlak OS testing lab: collection endpoint.

  What it does
  - doPost: receives batches of tester events from the prototype and appends them to a sheet.
  - doGet:  returns the events to the Testing lab in the admin panel, only with the team key.

  Deploy (about five minutes, from the Google account that should own the data)
  1. script.google.com > New project. Paste this file. Save.
  2. Project Settings > Script properties. Add:
       TEAM_KEY = a long random phrase the product team shares (needed to read results)
       PROJECT  = amlak-os   (must equal window.AMLAK_LAB_PROJECT in config.js)
  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
  4. Copy the /exec URL into public/config.js as window.AMLAK_LAB_URL.
  On the first event the script creates a spreadsheet named "Amlak OS testing lab" in the owner's Drive.

  Data held: tester name, organisation and role as they entered them, the screens they opened, tap positions, task
  times, ratings and written comments. No typed field values. Delete the sheet to delete the data.
*/

var COLS = ["id", "t", "time", "s", "u", "n", "o", "r", "g", "en", "e", "k", "h", "x", "y", "sy", "vw", "vh", "el", "i", "m"];
var NUM = { t: 1, x: 1, y: 1, sy: 1, vw: 1, vh: 1, i: 1 };

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("SHEET_ID");
  var ss;
  if (id) { ss = SpreadsheetApp.openById(id); }
  else { ss = SpreadsheetApp.create("Amlak OS testing lab"); props.setProperty("SHEET_ID", ss.getId()); }
  var sh = ss.getSheetByName("events");
  if (!sh) {
    sh = ss.insertSheet("events");
    sh.appendRow(COLS);
    sh.setFrozenRows(1);
    var first = ss.getSheetByName("Sheet1"); if (first) ss.deleteSheet(first);
  }
  return sh;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var project = PropertiesService.getScriptProperties().getProperty("PROJECT") || "amlak-os";
    if (body.p !== project || !body.ev || !body.ev.length) return out_({ ok: false });
    var rows = body.ev.slice(0, 300).map(function (v) {
      return COLS.map(function (c) {
        if (c === "time") return new Date(v.t).toISOString();
        if (c === "m") return v.m ? JSON.stringify(v.m).slice(0, 2000) : "";
        var x = v[c];
        return x === undefined || x === null ? "" : String(x).slice(0, 500);
      });
    });
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sh = sheet_();
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, COLS.length).setValues(rows);
    } finally { lock.releaseLock(); }
    return out_({ ok: true, n: rows.length });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty("TEAM_KEY");
  if (!key || !e.parameter.key || e.parameter.key !== key) return out_({ ok: false, error: "The team key is not right." });
  var sh = sheet_();
  var n = sh.getLastRow();
  if (n < 2) return out_({ ok: true, events: [] });
  var start = Math.max(2, n - 20000 + 1);
  var vals = sh.getRange(start, 1, n - start + 1, COLS.length).getValues();
  var events = vals.map(function (r) {
    var o = {};
    COLS.forEach(function (c, i) {
      var v = r[i];
      if (v === "" || c === "time") return;
      if (NUM[c]) v = Number(v);
      if (c === "m") { try { v = JSON.parse(v); } catch (x) { return; } }
      o[c] = v;
    });
    return o;
  });
  return out_({ ok: true, events: events });
}
