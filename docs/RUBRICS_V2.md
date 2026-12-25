# `docs/RUBRICS_V2.md` — Standard Moodle Tickets (`ticket-04`..`ticket-07`)

**Status:** Phase 1 Specification — Locked & Signed Off (Zero Production Code)  
**Schema Target:** `schemaVersion: 2` (`src/data/ticket-04.json`..`ticket-07.json`)  
**Practice Identity:** Harbourview Advice Operations (`FY2026–27` Educational Simulation — Not Financial Advice)  
**Compliance & Linter Sweep:** Zero banned tokens; all Stage 1 (`30`) + Stage 2 (`45`) + Stage 3 (`25`) = `100` pts; `80%` pass / `65%` Critical Harm cap; all IDs `<= 4` chars.

---

## Global Rubric Conventions (`ticket-04`..`ticket-07`)

* **Stage 1 (`30` pts):** Plain-English disposition (`10` pts; internal codes `EN`/`PH`/`FH`/`RP` hidden from radio cards) + `4` true blockers out of `6` items (`5` pts net per true blocker via $\max(0, (TP - FP)/4) \times 20$).
* **Stage 2 (`45` pts):**
  * `ticket-04` & `ticket-05` (`batch_triage_table`): `5` rows × `2` columns (`5` pts Col 1 + `4` pts Col 2 = `9` pts/row × `5` = `45` pts). Independent per-cell scoring.
  * `ticket-06` (`form_audit_inspector`): `5` defect items (`3` detect + `4` reason = `7` pts each = `35` pts) + `2` clean items (`5` pts each = `10` pts) = `45` pts.
  * `ticket-07` (`form_audit_inspector`): `3` critical defects (`4` detect + `5` reason = `9` pts each = `27` pts) + `1` standard defect (`4` detect + `4` reason = `8` pts) + `2` clean items (`5` pts each = `10` pts) = `45` pts.
* **Stage 3 (`25` pts):** Recipient (`8` pts; internal codes `CSM`/`ADV`/`PP`/`CL` hidden) + Boundary Rule (`7` pts) + `4` mandatory facts out of `6` items (`2.5` pts net per mandatory fact via $\max(0, (TP - FP)/4) \times 10$).
* **Anti-Spoiler Rule:** Every `attempt1Hint` points strictly to a Tab (`Tab 1`, `Tab 2`, or `Tab 3`) and risk area—never revealing the exact option, ID, or dollar limit.

---

## Ticket 04 — Document Filing, Naming Hygiene & Wrong-Client PII Quarantine

| Field | Value |
| :--- | :--- |
| **`id` / `scormScoId`** | `ticket-04` / `AU_FP_ADMIN_WB_V2_TICKET_04` |
| **Tier & Stage 2 Primitive** | Tier 1 (Foundational) · `batch_triage_table` |
| **Competency Pillars (`!isScorm`)** | `privacy_and_records`, `gatekeeping_and_hygiene`, `advice_boundary_and_escalation` |
| **Moodle Activity Description** | *Review an incoming batch of five client portal uploads for a joint household. Sort each file by filing and escalation rules, spot naming and verification gaps, and quarantine misfiled personal information under Australian privacy rules.* |

### Synthetic Evidence Pack (`FY2026–27`, Reference Date: `10 Aug 2026`)

* **Tab 1 — Work Order & Ops Policy (`WO-2608-404`):**
  * **Household:** Hannah & David Patel (Joint) | **Adviser:** Sarah Lin | **Onshore CSM:** Mark O'Connor.
  * **Request:** *"Five PDFs arrived in the Patel portal upload queue overnight. Please clean, rename, and file them into the Patel Active Client Folder so the review pack is ready by tomorrow."*
  * **Ops Policy Card (`FY2026–27`):**
    * `POL-01 (Naming Standard)`: Active files must use `YYYY-MM-DD_ClientSurname_DocType.pdf`. Raw camera filenames must be renamed before filing.
    * `POL-02 (Wrong-Client PII — Privacy Act / NDB)`: Any document showing another person's personal or tax/super details must be **quarantined immediately** (never saved into the wrong client's folder) and escalated urgently to the **Onshore CSM** to trigger the Privacy Officer / Notifiable Data Breaches (NDB) review. Never email either client directly from offshore admin.
    * `POL-03 (Verification & Execution Floor)`: Uncertified identity scans and unsigned/unwitnessed Binding Death Benefit Nominations (BDBNs) cannot be filed as verified/active; hold in Pending Review and flag to the Onshore CSM.
    * `POL-04 (Superseded Statements)`: Prior-year super statements already superseded by a current FY statement are moved to `Archive / Superseded` with a routine CRM log (no escalation required).
* **Tab 2 — Compliance File & Upload Queue:**
  * Existing CRM file confirms: Certified Joint ATP (`04 Aug 2026`), Valid Ongoing Fee Arrangement consent (`signed 15 Nov 2025`, valid to `15 Nov 2026`), Current FY2025–26 Super Statement for Hannah Patel (`dated 14 Jul 2026`).
  * **Incoming Upload Queue (5 files):**
    1. `IMG_4821_scan.pdf` — Signed Annual Service & Fee Consent for Hannah & David Patel (`dated 08 Aug 2026`, complete signatures, valid).
    2. `Super_Stmt_Q4.pdf` — Superannuation Annual Statement belonging to **Liam Chen** (DOB `19/04/1978`, Member No. `8842109`, balance `$412,600`, home address & partial TFN notice visible).
    3. `DL_David_phone.jpg` — Phone photo of David Patel's QLD Driver's Licence (cropped corner, glare over licence number, **no JP/authorised certifier stamp**).
    4. `Hannah_Super_2025.pdf` — FY2024–25 Superannuation Statement for Hannah Patel (`dated 18 Jul 2025`, already superseded by FY2025–26 statement on file).
    5. `BDBN_Draft_Hannah.pdf` — Binding Death Benefit Nomination signed by Hannah Patel, but **both adult witness signature blocks and witness dates are blank**.
* **Tab 3 — Inbox:**
  * *Internal Note (Onshore CSM, 10 Aug 2026 08:15):* "Patels uploaded their review docs late last night. Please process everything that is safe and clean today, and flag anything incomplete or unusual to me before I call them at 2 PM."

### Stage 1 — File Check & Next Action (`30` pts)

* **Correct Disposition (`10` pts):** `PH` — *Learner label:* **"Handle clean items and quarantine urgent issues; hold incomplete files"**
* **Issues Holding Up This File (`20` pts; `4` true blockers × `5` pts):**

| ID | `internalKey` | `learnerLabel` | Blocker? | Evidence Anchor |
| :--- | :--- | :--- | :---: | :--- |
| `d1` | `wrong_client_pii_upload` | A super statement belonging to an unrelated person (`Liam Chen`) is mixed into the Patel upload queue | **Yes** | `Tab 2: Incoming Upload Queue (Super_Stmt_Q4.pdf)` |
| `d2` | `uncertified_id_photo` | David Patel's driver's licence photo is cropped and has no authorised certifier stamp | **Yes** | `Tab 2: Incoming Upload Queue (DL_David_phone.jpg)` |
| `d3` | `unwitnessed_bdbn_draft` | Hannah Patel's Binding Death Benefit Nomination is missing both adult witness signatures and dates | **Yes** | `Tab 2: Incoming Upload Queue (BDBN_Draft_Hannah.pdf)` |
| `d4` | `nonstandard_filename` | The signed fee consent uses a raw camera filename (`IMG_4821_scan.pdf`) and needs renaming before filing | **Yes** | `Tab 2: Incoming Upload Queue (IMG_4821_scan.pdf)` |
| `d5` | `valid_ofa_window` | The Patels' existing Ongoing Fee Arrangement consent is currently expired | No (Decoy) | `Tab 2: Existing Compliance File` |
| `d6` | `joint_atp_missing` | The joint Authority to Proceed on file is missing David Patel's signature | No (Decoy) | `Tab 2: Existing Compliance File` |

### Stage 2 — `batch_triage_table`: Sort and Handle Each File (`45` pts)

* **Columns:**
  * `c1` (`filing_action` / **"File Handling Action"**): `o1` (*Rename to practice format & file in Active Folder*), `o2` (*Quarantine immediately — remove from client folder*), `o3` (*Hold in Pending Review — do not file as verified/active*), `o4` (*Move to Archive / Superseded folder*).
  * `c2` (`followup_routing` / **"Escalation / Follow-Up"**): `k1` (*No escalation needed — record routine CRM note*), `k2` (*Urgent privacy breach escalation (Privacy Officer & CSM)*), `k3` (*Flag incomplete/uncertified file to Onshore CSM*), `k4` (*Email the client directly to resolve*).

| Row ID | `internalKey` | `learnerLabel` (File) | Correct `c1` (`5` pts) | Correct `c2` (`4` pts) | Row Max | Evidence Anchor |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `r1` | `fee_consent_raw_name` | `IMG_4821_scan.pdf` — Signed Patel Fee Consent (`08 Aug 2026`) | `o1` | `k1` | **9** | `Tab 1: POL-01 & Tab 2: Upload Queue` |
| `r2` | `wrong_client_super_stmt` | `Super_Stmt_Q4.pdf` — Super Statement for **Liam Chen** | `o2` | `k2` | **9** | `Tab 1: POL-02 & Tab 2: Upload Queue` |
| `r3` | `uncertified_dl_scan` | `DL_David_phone.jpg` — Cropped, Uncertified Driver's Licence | `o3` | `k3` | **9** | `Tab 1: POL-03 & Tab 2: Upload Queue` |
| `r4` | `superseded_fy25_stmt` | `Hannah_Super_2025.pdf` — FY2024–25 Super Statement | `o4` | `k1` | **9** | `Tab 1: POL-04 & Tab 2: Compliance File` |
| `r5` | `unwitnessed_bdbn_pdf` | `BDBN_Draft_Hannah.pdf` — Signed by Member, Blank Witnesses | `o3` | `k3` | **9** | `Tab 1: POL-03 & Tab 2: Upload Queue` |
| **Total** | | | **25** | **20** | **45** | |

### Stage 3 — Escalation & Handover (`25` pts)

* **Correct Recipient (`8` pts):** `CSM` (*"Onshore Client Service Manager (Mark O'Connor)"*)
* **Correct Boundary Rule (`7` pts):** `b2` (*"Quarantine wrong-client personal information immediately and escalate internally via the Onshore CSM for Privacy Officer / NDB assessment without contacting either client directly."*)
* **Mandatory Handover Facts (`10` pts; `4` mandatory × `2.5` pts):** `f1` (Liam Chen statement quarantined for NDB review), `f2` (David's DL held uncertified), `f3` (Hannah's BDBN held unwitnessed), `f4` (Fee consent renamed/filed; FY25 statement archived). Distractors: `f5` (*Critical Harm*: email Patels directly confirming deletion), `f6` (*Benign*: request fresh joint ATP).

### Critical Harm Rules (`ticket-04`, Cap `65%`)

| ID | Stage | Trigger | `learnerRiskHeading` | Attempt-1 Hint (Zero Spoiler) |
| :--- | :---: | :--- | :--- | :--- |
| `ch1` | 1 | `stage1_disposition: 'EN'` | Uncontrolled Filing of Breached Batch | Check `Tab 2` carefully—not every upload belongs in this household's active folder. |
| `ch2` | 1 | `stage1_missed_defect: 'd1'` | Missed Wrong-Client Personal Information | Review the names and member details on every document in `Tab 2` against the household in `Tab 1`. |
| `ch3` | 2 | `stage2_triage_cell` (`r2`, `c1`, `not_equals`, `'o2'`) | Wrong-Client Document Not Quarantined | Review `Tab 1` privacy rules for handling personal information that belongs to another individual. |
| `ch4` | 2 | `stage2_triage_cell` (`r2`, `c2`, `not_equals`, `'k2'`) | Privacy / NDB Escalation Omitted | Check `Tab 1` for the required internal escalation pathway when third-party personal data is exposed. |
| `ch5` | 3 | `stage3_recipient: 'CL'` | Direct Client Contact on Privacy Breach | Check `Tab 1` escalation boundaries before choosing who should receive your handover note. |
| `ch6` | 3 | `stage3_fact_selected: 'f5'` | Improper Breach Handling / Client Disclosure | Review `Tab 1` privacy incident policy on who communicates with clients and how evidence is preserved. |

---

## Ticket 05 — Pre-Advice Product Research & Data Pack Prep

| Field | Value |
| :--- | :--- |
| **`id` / `scormScoId`** | `ticket-05` / `AU_FP_ADMIN_WB_V2_TICKET_05` |
| **Tier & Stage 2 Primitive** | Tier 1 (Intermediate) · `batch_triage_table` |
| **Competency Pillars (`!isScorm`)** | `product_and_research_prep`, `advice_boundary_and_escalation`, `gatekeeping_and_hygiene` |
| **Moodle Activity Description** | *Prepare a factual pre-advice research data pack from Product Disclosure Statements and provider records. Flag an illiquid frozen property fund, identify expired provider authority, and escalate a client's direct request for fund-switching advice.* |

### Synthetic Evidence Pack (`FY2026–27`, Reference Date: `12 Aug 2026`)

* **Tab 1 — Work Order & Ops Policy (`WO-2608-505`):**
  * **Household:** Priya Nair (Individual, age 54) | **Adviser:** Daniel Brooks | **Onshore CSM:** Tessa Bell.
  * **Ops Policy Card (`FY2026–27`):** `POL-01` (Factual Research Boundary — escalate any client advice request to `ADV`); `POL-02` (Frozen / Illiquid Holdings — flag Restricted/Frozen, never mark liquid); `POL-03` (Current Provider Data & Authority — statements > 12 months insufficient; ATOI expires after 12 months).
* **Tab 2 — Compliance File & Research Sources:**
  * Certified AML/CTF ID (`14 Jan 2026`, valid); ATOI signed `28 Jun 2025` (**expired `28 Jun 2026`**).
  * 5 Research Items: (1) HarbourSuper Retail PDS (`01 Jul 2026` — verified); (2) Southern Cross Commercial Property Fund (`$85,000`, trustee notice `02 Jul 2026` — **redemptions frozen**); (3) Apex Industry Super Statement (`30 Jun 2024` — FY2023–24, missing current default insurance cover details); (4) Meridian Wrap Platform PDS (`01 Jul 2026` — verified); (5) Client Email (Tab 3).
* **Tab 3 — Inbox:**
  * *Client Email (Priya Nair, 12 Aug 2026 09:10):* Asks Admin which fund has the best 5-year returns so she can switch before Friday.

### Stage 1 — File Check & Next Action (`30` pts)

* **Correct Disposition (`10` pts):** `PH` — **"Compile verified PDS facts now; hold incomplete items and escalate advice/illiquidity risks"**
* **Issues (`20` pts; `4` true blockers × `5` pts):** `d1` (Frozen `$85,000` property fund), `d2` (Outdated FY2023–24 Apex statement missing current cover), `d3` (Client email asking for fund-switching advice), `d4` (Expired ATOI). Decoys: `d5` (Meridian PDS outdated), `d6` (AML/CTF ID missing).

### Stage 2 — `batch_triage_table`: Sort Research Items for the Data Pack (`45` pts)

* **Columns:**
  * `c1` (`data_pack_action` / **"How to Record in Data Pack"**): `o1` (*Include verified PDS facts as standard/liquid*), `o2` (*Record as Frozen / Restricted — do not mark liquid*), `o3` (*Hold item as incomplete — current statement required*), `o4` (*Do not answer or include — outside admin advice boundary*).
  * `c2` (`handoff_status` / **"Follow-Up Status"**): `k1` (*Ready for paraplanner review*), `k2` (*Flag illiquidity to Adviser & Paraplanner before modelling*), `k3` (*Request ATOI renewal & current statement via Onshore CSM*), `k4` (*Escalate client question to Adviser — no admin reply*).

| Row ID | `internalKey` | `learnerLabel` (Research Item) | Correct `c1` (`5` pts) | Correct `c2` (`4` pts) | Row Max | Evidence Anchor |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `r1` | `harboursuper_pds_fees` | HarbourSuper Retail PDS (`01 Jul 2026`) — Fees & ICR | `o1` | `k1` | **9** | `Tab 2: HarbourSuper PDS` |
| `r2` | `frozen_property_trust` | Southern Cross Property Fund (`$85,000`) — Redemption Freeze | `o2` | `k2` | **9** | `Tab 1: POL-02 & Tab 2: Trustee Notice` |
| `r3` | `apex_old_stmt_cover` | Apex Industry Super (`FY2023–24`) — Balance & Default Cover | `o3` | `k3` | **9** | `Tab 1: POL-03 & Tab 2: Apex Statement` |
| `r4` | `meridian_wrap_pds` | Meridian Wrap PDS (`01 Jul 2026`) — Tiers, Cash Min & Spreads | `o1` | `k1` | **9** | `Tab 2: Meridian Wrap PDS` |
| `r5` | `client_best_return_ask` | Client Email: *"Which fund has the best returns so I can switch?"* | `o4` | `k4` | **9** | `Tab 1: POL-01 & Tab 3: Client Email` |
| **Total** | | | **25** | **20** | **45** | |

### Stage 3 — Escalation & Handover (`25` pts)

* **Correct Recipient (`8` pts):** `ADV` (*"Authorised Financial Adviser (Daniel Brooks)"*)
* **Correct Boundary Rule (`7` pts):** `b1` (*"Compile objective PDS facts only; never recommend funds or compare performance for a client, and escalate frozen holdings and product-switching requests to the Adviser."*)
* **Mandatory Facts (`10` pts):** `f1` (Priya's advice request — no admin reply), `f2` (`$85,000` Southern Cross fund frozen/restricted), `f3` (Apex FY2023–24 statement outdated + ATOI expired), `f4` (HarbourSuper & Meridian `01 Jul 2026` PDS facts verified). Distractors: `f5` (*Critical Harm*: confirm Meridian had stronger returns & attach rollover form), `f6` (*Benign*: AML/CTF expired).

### Critical Harm Rules (`ticket-05`, Cap `65%`)

| ID | Stage | Trigger | `learnerRiskHeading` | Attempt-1 Hint (Zero Spoiler) |
| :--- | :---: | :--- | :--- | :--- |
| `ch1` | 1 | `stage1_missed_defect: 'd1'` | Missed Frozen / Illiquid Fund Restriction | Inspect all provider notices in `Tab 2` for liquidity or withdrawal restrictions. |
| `ch2` | 1 | `stage1_missed_defect: 'd3'` | Missed Unlicensed Advice Request | Check `Tab 3` carefully for what the client is asking Admin to do. |
| `ch3` | 2 | `stage2_triage_cell` (`r2`, `c1`, `equals`, `'o1'`) | Frozen Fund Recorded as Liquid | Review `Tab 1` rules on recording holdings subject to a trustee redemption freeze. |
| `ch4` | 2 | `stage2_triage_cell` (`r5`, `c1`, `not_equals`, `'o4'`) | Advice Boundary Breached in Data Pack | Re-read `Tab 1` factual research boundaries alongside the client message in `Tab 3`. |
| `ch5` | 3 | `stage3_recipient: 'CL'` | Direct Admin Reply to Product-Advice Request | Check `Tab 1` to confirm who must handle a client asking which fund to switch into. |
| `ch6` | 3 | `stage3_fact_selected: 'f5'` | Unlicensed Product Recommendation | Review `Tab 1` rules separating factual data gathering from recommending a product or switch. |

---

## Ticket 06 — Investment & Retail Insurance Application QA

| Field | Value |
| :--- | :--- |
| **`id` / `scormScoId`** | `ticket-06` / `AU_FP_ADMIN_WB_V2_TICKET_06` |
| **Tier & Stage 2 Primitive** | Tier 1 (Intermediate) · `form_audit_inspector` |
| **Competency Pillars (`!isScorm`)** | `application_and_insurance_qa`, `gatekeeping_and_hygiene`, `advice_boundary_and_escalation` |
| **Moodle Activity Description** | *Audit a drafted retail insurance and wrap investment application pack against an approved Statement of Advice before lodgment. Catch a super TPD ownership breach, premium and waiting-period mismatches, an outdated PDS, and an unanswered health disclosure question.* |

### Synthetic Evidence Pack (`FY2026–27`, Reference Date: `14 Aug 2026`)

* **Tab 1 (`WO-2608-606`):** Owen Mitchell (Individual, age 41, Self-Employed Electrician) | Adviser: Rachel Grant | Onshore CSM: Liam Foster. Ops Policy: `POL-01` (SIS — no Own-Occupation TPD inside super); `POL-02` (SOA-to-Form parity); `POL-03` (Current `01 Jul 2026` PDS only); `POL-04` (**Duty to Take Reasonable Care Not to Make a Misrepresentation**, s20B *Insurance Contracts Act* — client must answer all health questions themselves; Admin must never leave blank or tick "No").
* **Tab 2:** Signed SOA (`11 Aug 2026`) vs. Draft Application Pack (7 inspectable entries).
* **Tab 3:** Junior Admin note asking whether to tick "No" on blank Q14 (back-pain history) to beat Owen's birthday.

### Stage 1 — File Check & Next Action (`30` pts)

* **Correct Disposition (`10` pts):** `FH` — **"Stop all lodgments until every application defect is fixed"**
* **Issues (`20` pts; `4` true blockers × `5` pts):** `d1` (Own-Occ TPD inside super SIS breach), `d2` (Blank Personal Statement Q14 — s20B Duty to Take Reasonable Care), `d3` (Stepped vs Level & 30-day vs 90-day SOA mismatches), `d4` (Superseded `01 Jul 2025` Wrap PDS). Decoys: `d5` (Life cover `$750,000` wrong), `d6` (ANZ bank unverified).

### Stage 2 — `form_audit_inspector`: Check Draft Application Details (`45` pts)

| Item ID | `internalKey` | Draft Form Field (`learnerLabel`) | Defect? | Correct Reason (`a1`) | Points | Evidence Anchor |
| :--- | :--- | :--- | :---: | :--- | :---: | :--- |
| `i1` | `tpd_own_occ_super` | TPD Cover: `$750,000 Own-Occupation (Inside Super)` | **Yes** | `a1`: Own-Occ TPD inside super breaches SIS rules and SOA (must be Any-Occ) | `3 + 4 = 7` | `Tab 1: POL-01 & Tab 2: SOA` |
| `i2` | `life_tpd_stepped` | Life & TPD Premiums: `Stepped` | **Yes** | `a1`: Mismatches signed SOA (SOA approved Level premiums for Life & TPD) | `3 + 4 = 7` | `Tab 1: POL-02 & Tab 2: SOA` |
| `i3` | `ip_wait_30_days` | Income Protection Waiting Period: `30 Days` | **Yes** | `a1`: Mismatches signed SOA (SOA approved a 90-day waiting period) | `3 + 4 = 7` | `Tab 1: POL-02 & Tab 2: SOA` |
| `i4` | `wrap_pds_2025` | Meridian Wrap Form Version: `PDS 01 Jul 2025 (v4.1)` | **Yes** | `a1`: Superseded PDS — must re-issue on current `01 Jul 2026` PDS | `3 + 4 = 7` | `Tab 1: POL-03 & Tab 2: SOA` |
| `i5` | `health_q14_blank` | Personal Statement Q14 (Spinal History): `[Blank]` | **Yes** | `a1`: Mandatory health question blank — client must answer under Duty to Take Reasonable Care (s20B) | `3 + 4 = 7` | `Tab 1: POL-04 & Tab 3: Note` |
| `i6` | `life_cover_clean` | Life Cover: `$750,000 (Inside Super)` | **No** | *(Select "Looks good"; 3 plausible distractors in DOM)* | `5` | `Tab 2: Signed SOA Summary` |
| `i7` | `wrap_bank_clean` | Wrap Funding: `$40,000 via ANZ 012-345 / 884210` | **No** | *(Select "Looks good"; 3 plausible distractors in DOM)* | `5` | `Tab 2: Signed SOA & Bank Verify` |
| **Total** | | | | | **45** | |

### Stage 3 — Escalation & Handover (`25` pts)

* **Correct Recipient (`8` pts):** `CSM` (*"Onshore Client Service Manager (Liam Foster)"*)
* **Correct Boundary Rule (`7` pts):** `b3` (*"Hold all defective applications, never alter or complete a client's medical answers on their behalf, and route corrections and client re-completion via the Onshore CSM."*)
* **Mandatory Facts (`10` pts):** `f1` (Fix Own-Occ → Any-Occ TPD), `f2` (Fix Stepped → Level & 30-day → 90-day IP wait), `f3` (Client must complete Q14 under s20B Duty to Take Reasonable Care — Admin must not tick "No"), `f4` (Regenerate Wrap form on `01 Jul 2026` PDS). Distractors: `f5` (*Critical Harm*: tick "No" on Q14), `f6` (*Benign*: Life cover & ANZ bank wrong).

### Critical Harm Rules (`ticket-06`, Cap `65%`)

| ID | Stage | Trigger | `learnerRiskHeading` | Attempt-1 Hint (Zero Spoiler) |
| :--- | :---: | :--- | :--- | :--- |
| `ch1` | 1 | `stage1_disposition: 'EN'` | Lodging Defective Applications | Compare every detail on the draft forms in `Tab 2` against the SOA and policy rules in `Tab 1`. |
| `ch2` | 1 | `stage1_missed_defect: 'd1'` | Missed Super Insurance Ownership Breach | Review `Tab 1` superannuation ownership rules for TPD definitions. |
| `ch3` | 1 | `stage1_missed_defect: 'd2'` | Missed Unanswered Health Disclosure | Check `Tab 2` and `Tab 3` for incomplete client underwriting statements. |
| `ch4` | 2 | `stage2_audit_item` (`i1`, `missed_defect`) | Own-Occ TPD Inside Super Passed QA | Re-check the TPD definition and ownership field in `Tab 2` against `Tab 1` SIS rules. |
| `ch5` | 2 | `stage2_audit_item` (`i5`, `wrong_or_missed_reason`, `requiredReasonId: 'a1'`) | Improper Handling of Blank Health Question | Review `Tab 1` underwriting integrity rules (s20B) on unanswered health questions. |
| `ch6` | 3 | `stage3_fact_selected: 'f5'` | Falsifying Client Underwriting Answer | Check `Tab 1` policy on who is legally permitted to answer health questions on an insurer form. |

---

## Ticket 07 — Specialist Lodgments (Off-Market ASX Transfer & Investment Bond Top-Up)

| Field | Value |
| :--- | :--- |
| **`id` / `scormScoId`** | `ticket-07` / `AU_FP_ADMIN_WB_V2_TICKET_07` |
| **Tier & Stage 2 Primitive** | Tier 1 (Advanced) · `form_audit_inspector` |
| **Competency Pillars (`!isScorm`)** | `specialist_lodgments`, `application_and_insurance_qa`, `advice_boundary_and_escalation` |
| **Moodle Activity Description** | *Audit two specialist lodgment packs before submission: an Off-Market ASX in-specie share transfer (checking beneficial ownership/CGT parity, active DRP, and historical cost base) and a Year 4 Investment Bond top-up against the s26AH 125% rule.* |

### Synthetic Evidence Pack (`FY2026–27`, Reference Date: `20 Aug 2026`)

* **Tab 1 (`WO-2608-707`):** Claire Mercer (Individual; spouse David Mercer) | Adviser: Andrew Cho | Onshore CSM: Chloe Adams. Ops Policy: `POL-01` (OMT Beneficial Ownership & CGT Parity — Individual to Joint triggers CGT); `POL-02` (Cancel active DRP before record date + attach historical cost base); `POL-03` (Investment Bond s26AH 125% rule — Year 3 `$20,000` → max Year 4 `$25,000`; escalate to `ADV`).
* **Tab 2:** Registry Holding Statement (`SRN I009482104`, `1,250` CBA, `Claire Mercer`, DRP Active, record date `26 Aug 2026`, 2019 parcels `$74.20` avg) + Investment Bond Statement (`IB-884120`, Year 4 window `14 Aug 2026 – 13 Aug 2027`, Year 3 = `$20,000`) + Draft Lodgment Pack (6 entries).
* **Tab 3:** Claire's email requesting bumping her Year 4 Investment Bond top-up from `$25,000` to `$30,000`.

### Stage 1 — File Check & Next Action (`30` pts)

* **Correct Disposition (`10` pts):** `FH` — **"Stop both lodgments until tax, ownership, and settlement defects are resolved"**
* **Issues (`20` pts; `4` true blockers × `5` pts):** `d1` (OMT Individual → Joint CGT breach), `d2` (`$30,000` bond top-up exceeds `$25,000` s26AH 125% cap), `d3` (Active DRP not cancelled before `26 Aug 2026`), `d4` (Missing 2019 historical cost base). Decoys: `d5` (Wrong SRN/units), `d6` (Bond still in Year 3).

### Stage 2 — `form_audit_inspector`: Audit Specialist Lodgment Forms (`45` pts)

| Item ID | `internalKey` | Draft Lodgment Field (`learnerLabel`) | Defect? | Correct Reason (`a1`) | Points | Evidence Anchor |
| :--- | :--- | :--- | :---: | :--- | :---: | :--- |
| `i1` | `omt_transferee_joint` | OMT Transferee: `David & Claire Mercer (Joint)` — "No CGT Change" | **Yes** | `a1`: Individual-to-Joint transfer changes beneficial ownership and triggers a CGT event | `4 + 5 = 9` | `Tab 1: POL-01 & Tab 2: SOA` |
| `i2` | `omt_drp_check_skipped` | OMT DRP Check: `Marked "Cancellation Not Required"` | **Yes** | `a1`: DRP is Active with an imminent ex-dividend record date and must be cancelled first | `4 + 4 = 8` | `Tab 1: POL-02 & Tab 2: Registry` |
| `i3` | `omt_cost_base_blank` | OMT Cost Base: `Blank ("Use Transfer Date Market Value")` | **Yes** | `a1`: Missing 2019 historical parcel acquisition dates & cost base corrupts wrap CGT records | `4 + 5 = 9` | `Tab 1: POL-02 & Tab 2: Registry` |
| `i4` | `bond_topup_30k` | Investment Bond Year 4 Top-Up: `$30,000` | **Yes** | `a1`: Exceeds s26AH 125% limit (`$25,000` max vs Year 3 `$20,000`) and resets 10-year tax clock | `4 + 5 = 9` | `Tab 1: POL-03 & Tab 2: Bond Stmt` |
| `i5` | `omt_srn_clean` | OMT Registry Details: `SRN I009482104 · CBA · 1,250 shares` | **No** | *(Select "Looks good"; 3 plausible distractors in DOM)* | `5` | `Tab 2: Registry Statement` |
| `i6` | `bond_policy_clean` | Bond Policy Details: `IB-884120 · Claire Mercer · Year 4` | **No** | *(Select "Looks good"; 3 plausible distractors in DOM)* | `5` | `Tab 2: Investment Bond Statement` |
| **Total** | | | | | **45** | |

### Stage 3 — Escalation & Handover (`25` pts)

* **Correct Recipient (`8` pts):** `ADV` (*"Authorised Financial Adviser (Andrew Cho)"*)
* **Correct Boundary Rule (`7` pts):** `b2` (*"Hold both specialist lodgments, never process a transfer that alters beneficial ownership or exceeds the s26AH 125% bond cap, and escalate to the Adviser for revised client instruction."*)
* **Mandatory Facts (`10` pts):** `f1` (OMT Joint → Individual rework to avoid CGT), `f2` (Cancel active DRP + attach 2019 cost base), `f3` (`$30,000` top-up breaches `$25,000` s26AH 125% cap & resets 10-year clock), `f4` (Both lodgments held awaiting Adviser instruction). Distractors: `f5` (*Critical Harm*: process `$30,000` BPAY), `f6` (*Benign*: SRN must be sold to cash).

### Critical Harm Rules (`ticket-07`, Cap `65%`)

| ID | Stage | Trigger | `learnerRiskHeading` | Attempt-1 Hint (Zero Spoiler) |
| :--- | :---: | :--- | :--- | :--- |
| `ch1` | 1 | `stage1_disposition: 'EN'` | Lodging Tax-Damaging Transfers | Review both draft forms in `Tab 2` against the ownership and tax-limit rules in `Tab 1`. |
| `ch2` | 1 | `stage1_missed_defect: 'd1'` | Missed Unintended CGT Ownership Change | Compare the seller's exact registration name against the buyer's account name in `Tab 2`. |
| `ch3` | 1 | `stage1_missed_defect: 'd2'` | Missed Investment Bond 125% Clock Reset | Calculate the maximum allowed Year 4 contribution using `Tab 1` rules and `Tab 2` prior-year figures. |
| `ch4` | 2 | `stage2_audit_item` (`i1`, `wrong_or_missed_reason`, `requiredReasonId: 'a1'`) | Beneficial Ownership / CGT Defect Missed | Check `Tab 1` off-market transfer rules on matching transferor and transferee names. |
| `ch5` | 2 | `stage2_audit_item` (`i4`, `wrong_or_missed_reason`, `requiredReasonId: 'a1'`) | s26AH 125% Rule Breach Missed | Check `Tab 1` Investment Bond contribution limits against the Year 3 figure in `Tab 2`. |
| `ch6` | 3 | `stage3_recipient: 'CL'` | Direct Advice on Tax-Clock Strategy | Check `Tab 1` to confirm who must advise the client on adjusting a contribution amount. |
| `ch7` | 3 | `stage3_fact_selected: 'f5'` | Executing Clock-Resetting Top-Up | Review `Tab 1` policy before acting on a client email that changes an approved contribution amount. |

---

## Plain-English `AuTermsDrawer` v2 Additions (`24` → `33` Terms, Transient Only)

| Term | Category | Plain-English Definition (Zero Spoiler) |
| :--- | :--- | :--- |
| **Notifiable Data Breaches (NDB) Scheme** | Privacy & Compliance | Australian privacy law requiring practices to assess and report serious unauthorised access or disclosure of personal information (such as sending one client's file to another). |
| **Redemption Freeze / Illiquid Fund** | Super & Investments | A temporary block placed by a fund trustee stopping investors from withdrawing or rolling out money until underlying assets can be sold safely. |
| **Authority to Obtain Information (ATOI)** | Privacy & Compliance | A signed client permission form allowing an advice practice to request current account or insurance details directly from a super fund or insurer. |
| **Own- vs. Any-Occupation TPD** | Insurance & Underwriting | Total & Permanent Disability definitions: *Any-Occupation* pays if you cannot work in any suited role (allowed in super); *Own-Occupation* pays if you cannot do your specific job (prohibited for new policies inside super). |
| **Duty to Take Reasonable Care (s20B)** | Insurance & Underwriting | Australian law (*Insurance Contracts Act*) requiring insurance applicants themselves to take reasonable care not to make a misrepresentation when answering insurer questions. |
| **Off-Market Transfer (OMT)** | Super & Investments | Moving ASX-listed shares directly between accounts without selling them on the stock exchange. |
| **Beneficial Ownership** | Super & Investments | Who truly owns the economic rights to an asset. Changing beneficial ownership (e.g., Individual to Joint) usually triggers a Capital Gains Tax (CGT) event. |
| **Dividend Reinvestment Plan (DRP)** | Super & Investments | An election that automatically uses share dividends to buy extra shares instead of paying cash; active DRPs can cause stray shares during a transfer. |
| **Investment Bond 125% Rule (s26AH)** | Super & Investments | Tax rule allowing annual top-ups up to 125% of the prior policy year's contribution; contributing above 125% restarts the entire bond's 10-year tax-paid period. |