/* Hadaf 360 — push server for goal notifications (Google Apps Script, free).
 * 1) Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone → copy the URL into app.json "extra.pushUrl".
 * 2) Run setup() once: checks live matches every 2 minutes and sends Expo pushes to fans of the scoring team.
 * Storage: Script Properties ("u:<token>" → {favs, lang}, "sc" → last scores). */
var ESPN = 'https://site.web.api.espn.com/apis/site/v2/sports/soccer/';
var LEAGUES = ['uefa.champions', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'ksa.1', 'afc.champions', 'afc.cup', 'afc.asian.cup', 'caf.champions', 'caf.confed', 'caf.nations'];
var GOAL = { ar: 'هدف!', fr: 'BUT !', en: 'GOAL!' };

/** app → server: register a device and its favourite teams */
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (!b.token || !/^ExponentPushToken\[/.test(b.token)) { return out({ ok: false }); }
    var props = PropertiesService.getScriptProperties();
    if (b.favs && b.favs.length) { props.setProperty('u:' + b.token, JSON.stringify({ favs: b.favs.slice(0, 30), lang: b.lang || 'ar', t: Date.now() })); }
    else { props.deleteProperty('u:' + b.token); }
    return out({ ok: true });
  } catch (err) { return out({ ok: false }); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function setup() { stop(); ScriptApp.newTrigger('poll').timeBased().everyMinutes(1).create(); poll(); }
function stop() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'poll') { ScriptApp.deleteTrigger(t); } }); }

function poll() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(3000)) { return; }
  try {
    var props = PropertiesService.getScriptProperties(), all = props.getProperties();
    var users = []; Object.keys(all).forEach(function (k) { if (k.indexOf('u:') === 0) { try { var u = JSON.parse(all[k]); u.token = k.slice(2); users.push(u); } catch (e) { /* skip */ } } });
    if (!users.length) { return; }
    var wanted = {}; users.forEach(function (u) { u.favs.forEach(function (f) { wanted[f] = 1; }); });
    var prev = JSON.parse(all.sc || '{}'), next = {}, msgs = [];
    var dd = Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyyMMdd');
    var now = Date.now(), skip = JSON.parse(all.skip || '{}');
    LEAGUES.forEach(function (lg) {
      if (skip[lg] && skip[lg] > now) { return; }   // quota saver: no live match expected in this league right now
      var j = getJ(ESPN + lg + '/scoreboard?dates=' + dd); if (!j) { return; }
      var evs = j.events || [], soon = Infinity, live = false;
      evs.forEach(function (ev) { var s = (((ev.competitions || [])[0] || {}).status || {}).type || {}; if (s.state === 'in') { live = true; } else if (s.state === 'pre') { soon = Math.min(soon, +new Date(ev.date)); } });
      skip[lg] = live ? 0 : Math.min(soon === Infinity ? now + 3600000 : soon - 300000, now + 3600000);
      (j.events || []).forEach(function (ev) {
        var c = ev.competitions && ev.competitions[0]; if (!c) { return; }
        var h = null, a = null; (c.competitors || []).forEach(function (x) { if (x.homeAway === 'home') { h = x; } else { a = x; } });
        if (!h || !a) { return; }
        var hn = h.team.shortDisplayName || h.team.displayName, an = a.team.shortDisplayName || a.team.displayName;
        if (!wanted[hn] && !wanted[an]) { return; }
        var st = ((c.status || {}).type || {}).state; if (st === 'pre') { return; }
        var hs = +score(h.score), as = +score(a.score), p = prev[ev.id];
        next[ev.id] = [hs, as];
        if (!p) { return; }
        var min = (c.status && c.status.displayClock) || '';
        if (hs > p[0]) { msgs = msgs.concat(build(users, hn, an, hn, hs, as, min, lg, ev.id)); }
        if (as > p[1]) { msgs = msgs.concat(build(users, hn, an, an, hs, as, min, lg, ev.id)); }
      });
    });
    props.setProperty('sc', JSON.stringify(next)); props.setProperty('skip', JSON.stringify(skip));
    for (var i = 0; i < msgs.length; i += 100) {
      UrlFetchApp.fetch('https://exp.host/--/api/v2/push/send', { method: 'post', contentType: 'application/json', payload: JSON.stringify(msgs.slice(i, i + 100)), muteHttpExceptions: true });
    }
  } finally { lock.releaseLock(); }
}
function build(users, hn, an, who, hs, as, min, lg, id) {
  return users.filter(function (u) { return u.favs.indexOf(hn) >= 0 || u.favs.indexOf(an) >= 0; }).map(function (u) {
    return { to: u.token, sound: 'default', channelId: 'goals', priority: 'high', title: '⚽ ' + (GOAL[u.lang] || GOAL.ar) + ' ' + who, body: hn + ' ' + hs + ' - ' + as + ' ' + an + (min ? ' · ' + min : ''), data: { lg: lg, id: id } };
  });
}
function score(x) { if (x && typeof x === 'object') { return x.displayValue != null ? x.displayValue : x.value; } return x || 0; }
function getJ(url) { try { var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); return r.getResponseCode() < 400 ? JSON.parse(r.getContentText()) : null; } catch (e) { return null; } }
