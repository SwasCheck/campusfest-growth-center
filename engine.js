/* CampusFest Growth Center: analytics engine (pure functions, no DOM).
   All figures are computed from the cleaned source data D plus the user's saved adjustments. */
const Engine = (function () {
  function make(D) {
    const NC = D.campaigns.length;
    const T_IDX = {}; D.itypes.forEach((t, i) => (T_IDX[t] = i));
    const END = D.event.history_end_day, EV0 = D.event.start_day, EV1 = D.event.end_day;
    const regCampOfPerson = new Array(D.people.length).fill(-1);
    D.regs.forEach(r => { regCampOfPerson[r[0]] = r[2]; });
    const firstVisit = new Array(D.people.length).fill(-1);
    D.checkins.forEach(c => { if (firstVisit[c[0]] < 0 || c[1] < firstVisit[c[0]]) firstVisit[c[0]] = c[1]; });
    const dateOf = d => { const t = new Date(Date.UTC(2025, 0, 15 + d)); return t.getUTCDate() + " " + t.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }); };

    function targetsAt(asOf, ov) {
      let t = D.targets[0];
      D.targets.forEach(x => { if (x.from <= asOf) t = x; });
      const o = ov || {};
      return { identified: o.identified || t.identified, registrations: o.registrations || t.registrations,
        visitors: o.visitors || t.visitors, budget: o.budget || t.budget, label: t.label + (Object.keys(o).length ? " (+overrides)" : "") };
    }

    // adj: [{type:'spend'|'identified'|'registrations'|'visitors', camp:idx, day, amount}]
    function metrics(asOf, adj) {
      adj = adj || [];
      const per = D.campaigns.map((c, i) => ({ id: c.id, name: c.name, channel: c.channel, owner: c.owner, idx: i,
        spend: 0, impressions: 0, clicks: 0, sessions: 0, regStarts: 0, identified: 0, regs: 0, confirmed: 0,
        cancelled: 0, waitlisted: 0, interested: 0, visitors: 0, optOuts: 0 }));
      D.daily.forEach(r => { if (r[0] <= asOf) { const p = per[r[1]]; p.impressions += r[2]; p.clicks += r[3]; p.sessions += r[5]; p.regStarts += r[6]; p.spend += r[7]; } });
      let walkIdent = 0;
      D.people.forEach(p => { if (p[0] <= asOf) { if (p[1] >= 0) per[p[1]].identified++; else walkIdent++; } });
      const regOk = new Array(D.regs.length).fill(false);
      D.regs.forEach((r, i) => { if (r[1] <= asOf) { regOk[i] = true; per[r[2]].regs++; } });
      const st = new Array(D.regs.length).fill(-1);
      D.reg_history.forEach(h => { if (h[1] <= asOf && regOk[h[0]]) st[h[0]] = h[2]; });
      D.regs.forEach((r, i) => { if (regOk[i]) { const s = st[i]; const p = per[r[2]]; if (s === 1) p.confirmed++; else if (s === 2) p.cancelled++; else if (s === 3) p.waitlisted++; else p.interested++; } });
      let walkVis = 0, vis = 0;
      for (let i = 0; i < firstVisit.length; i++) { if (firstVisit[i] >= 0 && firstVisit[i] <= asOf) { vis++; const c = regCampOfPerson[i]; if (c >= 0) per[c].visitors++; else walkVis++; } }
      const oi = T_IDX["opted_out"];
      D.interactions.forEach(x => { if (x[0] <= asOf && x[2] === oi && x[1] >= 0) per[x[1]].optOuts += x[3]; });
      adj.forEach(a => { if (a.day <= asOf) { const p = per[a.camp]; if (!p) return; if (a.type === "spend") p.spend += a.amount; else if (a.type === "identified") p.identified += a.amount; else if (a.type === "registrations") { p.regs += a.amount; p.confirmed += a.amount; } else if (a.type === "visitors") { p.visitors += a.amount; vis += a.amount; } } });
      per.forEach(p => {
        p.cpi = p.identified ? p.spend / p.identified : null; p.cpr = p.regs ? p.spend / p.regs : null;
        p.cpv = p.visitors ? p.spend / p.visitors : null; p.regRate = p.identified ? p.regs / p.identified : null;
        p.showRate = p.regs && asOf >= EV0 ? p.visitors / p.regs : null; p.cancelRate = p.regs ? p.cancelled / p.regs : null;
        p.waitRate = p.regs ? p.waitlisted / p.regs : null; p.optOutRate = p.identified ? p.optOuts / p.identified : null;
      });
      const sum = k => per.reduce((s, p) => s + p[k], 0);
      const tot = { spend: sum("spend"), impressions: sum("impressions"), clicks: sum("clicks"), sessions: sum("sessions"), regStarts: sum("regStarts"),
        identified: sum("identified") + walkIdent, identifiedCampaign: sum("identified"), walkInIdentified: walkIdent, regs: sum("regs"), confirmed: sum("confirmed"),
        cancelled: sum("cancelled"), waitlisted: sum("waitlisted"), visitors: vis, walkInVisitors: walkVis, campaignVisitors: sum("visitors") };
      tot.cpv = tot.campaignVisitors ? tot.spend / tot.campaignVisitors : null;
      tot.cpr = tot.regs ? tot.spend / tot.regs : null;
      tot.showRate = tot.regs && asOf >= EV0 ? tot.campaignVisitors / tot.regs : null;
      return { asOf, date: dateOf(asOf), per, tot };
    }

    // cumulative daily series 0..asOf of identified / regs / visitors / spend
    function series(asOf, adj) {
      const n = asOf + 1, z = () => new Array(n).fill(0);
      const ident = z(), regs = z(), vis = z(), spend = z();
      D.people.forEach(p => { if (p[0] <= asOf) ident[p[0]]++; });
      D.regs.forEach(r => { if (r[1] <= asOf) regs[r[1]]++; });
      firstVisit.forEach(d => { if (d >= 0 && d <= asOf) vis[d]++; });
      D.daily.forEach(r => { if (r[0] <= asOf) spend[r[0]] += r[7]; });
      (adj || []).forEach(a => { if (a.day <= asOf) { if (a.type === "spend") spend[a.day] += a.amount; if (a.type === "identified") ident[a.day] += a.amount; if (a.type === "registrations") regs[a.day] += a.amount; if (a.type === "visitors") vis[a.day] += a.amount; } });
      const cum = a => { let s = 0; return a.map(v => (s += v)); };
      return { ident: cum(ident), regs: cum(regs), vis: cum(vis), spend: cum(spend) };
    }

    // windowed comparison of recent vs previous window for diagnosing movement
    function window(asOf, len, adj) {
      const a = metrics(asOf, adj), b = metrics(Math.max(asOf - len, -1), adj), c = metrics(Math.max(asOf - 2 * len, -1), adj);
      return a.per.map((p, i) => {
        const cur = { spend: p.spend - b.per[i].spend, regs: p.regs - b.per[i].regs, identified: p.identified - b.per[i].identified, clicks: p.clicks - b.per[i].clicks };
        const prev = { spend: b.per[i].spend - c.per[i].spend, regs: b.per[i].regs - c.per[i].regs, identified: b.per[i].identified - c.per[i].identified, clicks: b.per[i].clicks - c.per[i].clicks };
        return { name: p.name, idx: i, cur, prev, cprCur: cur.regs ? cur.spend / cur.regs : null, cprPrev: prev.regs ? prev.spend / prev.regs : null };
      });
    }

    const median = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

    // verdict + biggest leak per campaign (rules are explicit; thresholds from settings)
    function diagnose(m, st) {
      const post = m.asOf >= EV0;
      const medReg = median(m.per.map(p => p.regRate)), medShow = median(m.per.map(p => p.showRate)), medCancel = median(m.per.map(p => p.cancelRate));
      const blended = median(m.per.map(p => (post ? p.cpv : p.cpr)));
      return m.per.map(p => {
        const unit = post ? p.cpv : p.cpr;
        const ratio = unit && blended ? unit / blended : null;
        const leaks = [];
        if (medReg && p.regRate != null) leaks.push({ stage: "identified to registered", gap: (medReg - p.regRate) / medReg });
        if (post && medShow && p.showRate != null) leaks.push({ stage: "registered to verified visitor", gap: (medShow - p.showRate) / medShow });
        if (medCancel && p.cancelRate != null && medCancel > 0) leaks.push({ stage: "cancellations after registering", gap: (p.cancelRate - medCancel) / medCancel * 0.5 });
        leaks.sort((a, b) => b.gap - a.gap);
        const leak = leaks.length && leaks[0].gap > 0.08 ? leaks[0] : null;
        let verdict = "Hold", why = "Close to the median channel cost; no stand-out leak.";
        if (ratio == null) { verdict = "No data"; why = "Not enough activity yet."; }
        else if (ratio <= st.scaleRatio && !(post && p.showRate != null && p.showRate < st.showFloor)) { verdict = "Scale"; why = "Cost per " + (post ? "visitor" : "registration") + " is " + Math.round((1 - ratio) * 100) + "% below the median channel."; }
        else if (post && p.showRate != null && p.showRate < st.showFloor) { verdict = "Fix"; why = "Only " + Math.round(p.showRate * 100) + "% of registrants show up (floor " + Math.round(st.showFloor * 100) + "%)" + (ratio >= st.cutRatio ? " and cost per visitor is " + ratio.toFixed(1) + "x the median channel: cap spend until the leak is fixed." : "; fix the post-registration leak before adding spend."); }
        else if (ratio >= st.cutRatio) { verdict = "Cut"; why = "Cost per " + (post ? "visitor" : "registration") + " is " + ratio.toFixed(1) + "x the median channel."; }
        return Object.assign({ verdict, why, ratio, leak }, { name: p.name, idx: p.idx });
      });
    }

    // Planner: visitors = V0 * (S/S0)^e * (show_new/show0); walk-ins constant (+uplift).
    function baselineSeason() { return metrics(END, []); }
    function plan(spendArr, opts) {
      const b = baselineSeason(); const e = opts.elasticity == null ? 0.7 : opts.elasticity;
      const out = b.per.map((p, i) => {
        const S = spendArr[i]; const ratio = p.spend ? S / p.spend : 1;
        let V = p.visitors * Math.pow(Math.max(ratio, 0), e);
        const sn = opts.showTarget && opts.showTarget[i];
        if (sn && p.showRate) V *= sn / p.showRate;
        return { name: p.name, spend: S, baseSpend: p.spend, baseVisitors: p.visitors, visitors: V, cpv: V ? S / V : null };
      });
      const walk = b.tot.walkInVisitors * (1 + (opts.walkInUplift || 0));
      const spend = spendArr.reduce((s, x) => s + x, 0) + (opts.reminderCost || 0);
      const visitors = out.reduce((s, x) => s + x.visitors, 0) + walk;
      return { rows: out, walkIns: walk, spend, visitors, baseVisitors: b.tot.visitors, baseSpend: b.tot.spend };
    }

    // gate capacity: peak distinct check-in events per hour observed
    function gate() {
      const h = {}; let events = 0;
      D.checkins.forEach(c => { const k = c[1] + "_" + c[2]; h[k] = (h[k] || 0) + 1; events++; });
      let peak = 0, pk = ""; Object.keys(h).forEach(k => { if (h[k] > peak) { peak = h[k]; pk = k; } });
      const visitors = firstVisit.filter(d => d >= 0).length;
      return { peakPerHour: peak, peakKey: pk, events, visitors, eventsPerVisitor: events / visitors };
    }

    return { metrics, series, window, diagnose, plan, targetsAt, baselineSeason, gate, dateOf, END, EV0, EV1, NC };
  }
  return { make };
})();
if (typeof module !== "undefined") module.exports = Engine;
