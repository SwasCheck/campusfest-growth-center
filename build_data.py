"""Build the cleaned, compact data model for the CampusFest Growth Center.

Rules applied (from the dataset README):
  * dedupe identical source IDs (import retries)
  * latest full-state registration status per registration (as-of date aware)
  * only person_type == external counts as an external attendee
  * visitor = distinct external person with an admitted + verified check-in
  * no later outcome leaks into an earlier snapshot (everything is dated)
Output: data.json (compact arrays) consumed by the web app.
"""
import json
import pandas as pd

SRC = "/mnt/user-data/uploads/89c39dd1-Attendee_Dataset.xlsx"
A = pd.read_excel(SRC, sheet_name=None)
D0 = pd.Timestamp("2025-01-15")


def day(ts):
    return int((pd.to_datetime(ts).normalize() - D0).days)


ev = A["Event"].iloc[0]
camps = A["Campaigns"].reset_index(drop=True)
cidx = {c: i for i, c in enumerate(camps.campaign_id)}

people = A["People"].drop_duplicates("person_id")
ext = people[people.person_type == "external"].copy()
ext_ids = set(ext.person_id)
pidx = {p: i for i, p in enumerate(ext.person_id)}

# people: [first_seen_day, first_campaign_idx or -1]
P = [[day(r.first_seen_at), cidx.get(r.first_campaign_id, -1)] for r in ext.itertuples()]

# daily marketing
dm = A["Daily Marketing"].drop_duplicates("activity_id")
DM = [[day(r.activity_date), cidx[r.campaign_id], int(r.impressions), int(r.clicks), int(r.reported_reach),
       int(r.landing_page_sessions), int(r.registration_starts), int(r.marketing_spend_inr)]
      for r in dm.itertuples()]

# interactions (identified), aggregated to day x campaign x type counts
ie = A["Interest and Engagement"].drop_duplicates("interaction_id")
ie = ie[ie.person_id.isin(ext_ids)]
types = sorted(ie.event_type.unique())
tidx = {t: i for i, t in enumerate(types)}
agg = ie.assign(d=ie.occurred_at.map(day)).groupby(["d", "campaign_id", "event_type"]).size().reset_index(name="n")
IE = [[int(r.d), cidx.get(r.campaign_id, -1), tidx[r.event_type], int(r.n)] for r in agg.itertuples()]

# registrations: [person_idx, reg_day, campaign_idx]
reg = A["Registrations"].drop_duplicates("registration_id")
reg = reg[reg.person_id.isin(ext_ids)].reset_index(drop=True)
ridx = {r: i for i, r in enumerate(reg.registration_id)}
R = [[pidx[r.person_id], day(r.registered_at), cidx[r.campaign_id]] for r in reg.itertuples()]

# status history: [reg_idx, day, status_code]
rh = A["Registration History"].drop_duplicates("history_id")
rh = rh[rh.registration_id.isin(ridx)]
sts = ["interested", "confirmed", "cancelled", "waitlisted"]
sidx = {s: i for i, s in enumerate(sts)}
RH = [[ridx[r.registration_id], day(r.effective_at), sidx[r.status]]
      for r in rh.sort_values("effective_at").itertuples()]

# check-ins: admitted + verified external; [person_idx, day, hour, campaign_idx or -1]
ck = A["Check-ins"].drop_duplicates("event_id")
ckx = ck[ck.person_id.isin(ext_ids)].copy()
ckx["t"] = pd.to_datetime(ckx.occurred_at)
adm = ckx[(ckx.result == "admitted") & (ckx.verification == "verified")]
C = [[pidx[r.person_id], day(r.t), int(r.t.hour), cidx.get(r.campaign_id, -1)] for r in adm.itertuples()]
other = ckx.groupby(["result", "verification"]).size().to_dict()
CK_OTHER = {f"{k[0]}|{k[1]}": int(v) for k, v in other.items()}
non_ext_adm = int(((ck.result == "admitted") & (~ck.person_id.isin(ext_ids))).sum())

tg = A["Targets"]
T = [{"from": day(r.effective_at), "identified": int(r.identified_external_people_goal),
      "registrations": int(r.registration_goal), "visitors": int(r.unique_external_visitors_goal),
      "budget": int(r.marketing_budget_inr), "label": r.target_version} for r in tg.itertuples()]

out = {
    "event": {"name": ev.event_name, "start_day": day(ev.event_starts_at), "end_day": day(ev.event_ends_at),
              "history_end_day": day(ev.history_end), "d0": "2025-01-15"},
    "campaigns": [{"id": r.campaign_id, "name": r.campaign_name, "channel": r.channel, "owner": r.owner_name,
                   "audience": r.target_audience, "objective": r.objective,
                   "start_day": day(r.planned_start_at)} for r in camps.itertuples()],
    "targets": T, "people": P, "daily": DM, "interactions": IE, "itypes": types,
    "regs": R, "reg_history": RH, "statuses": sts, "checkins": C,
    "quality": {"people_total": int(len(people)), "external": int(len(ext)),
                "non_external_people": int(len(people) - len(ext)),
                "checkin_rows_raw": int(len(A["Check-ins"])), "checkin_rows_dedup": int(len(ck)),
                "checkin_other_external": CK_OTHER, "non_external_admissions": non_ext_adm,
                "daily_rows_raw": int(len(A["Daily Marketing"])), "daily_rows_dedup": int(len(dm)),
                "negative_spend_rows": int((dm.marketing_spend_inr < 0).sum())},
}
json.dump(out, open("/home/claude/work/data.json", "w"), separators=(",", ":"))
print("ok", {k: (len(v) if isinstance(v, list) else "") for k, v in out.items()})
print(out["quality"])
