# `docs/RUBRICS_PF_2TURN.md` — Portfolio-Exclusive 2-Turn Scenario (`pf-2turn-01`)

**Status:** Phase 1 Specification — Locked & Signed Off (Zero Production Code)  
**Schema Target:** `PortfolioTwoTurnCartridge` (`schemaVersion: 2`, `tier2Only: true`, `src/data/portfolio/pf-2turn-01.json`)  
**Runtime & Storage Boundary:** Strictly `!isScorm` (GitHub Pages / standalone browser only); excluded from all Moodle SCORM 1.2 ZIPs via build-time tree-shaking and packager audit; persisted solely under `localStorage` key `fp_admin_wb_v2_pf_pf-2turn-01`  
**Practice Identity:** Harbourview Advice Operations (`FY2026–27` Educational Simulation — Not Financial Advice)  
**Scoring & Reveal Contract:** Turn 1 (`50` pts) + Turn 2 (`50` pts) = `100` pts | `80%` Pass Threshold | `65%` Critical Harm Cap (`Math.min(rawScore, 65)`) across both turns | `revealMode: 'progressive'` (with 1-click full unlock via Reviewer Peek Drawer)

---

## 1. Scenario Overview & Metadata

| Field | Value |
| :--- | :--- |
| **`id`** | `pf-2turn-01` |
| **Title** | *Day 1 → Day 5: Underwriting Counter-Offer & SuperStream Rejection Cascade* |
| **Difficulty & Duration** | Advanced Capstone · 2 Linked Turns (~10–12 mins) |
| **Competency Pillars (`!isScorm`)** | `application_and_insurance_qa`, `specialist_lodgments`, `gatekeeping_and_hygiene`, `advice_boundary_and_escalation` |
| **Standalone Portfolio Card Blurb** | *Navigate a live two-day advice operations cascade: hold a super rollover and catch a closed SuperStream USI on Day 1, then handle a mandatory Day 5 insurer counter-offer (+25% loading and spinal exclusion) and client advice email—while managing any fallout caused by your Day 1 choices.* |

---

## 2. Turn 1 — Day 1: Pre-Lodgment Rollover & Underwriting Hold (`50` pts)

### 2.1 Day 1 Synthetic Evidence Pack (`FY2026–27`, Reference Date: `17 Aug 2026`)

* **Tab 1 (`WO-2608-PF1-D1`):** Marcus Vance (Individual, age 44, Civil Project Manager) | Adviser: Elena Morales | Onshore CSM: Jordan Reid.
  * **Ops Policy:** `POL-01` (Never lodge full rollover/cancel default cover until replacement retail cover is formally in force); `POL-02` (Validate SuperStream USI against current `FY2026–27` APRA register); `POL-03` (Southern Valley Super requires `$6,000` min retained balance to keep default cover on partial rollover); `POL-04` (Route Day 1 operational holds to `CSM`).
* **Tab 2:** Signed SOA & ATP (`14 Aug 2026`), certified AML/CTF ID (`02 Jun 2026`), Draft SuperStream Rollover Form (`Southern Valley Super` `$218,000` with `$400,000` Life/TPD → `HarbourSuper Retail` closed USI `HBS0001AU`, Full Balance Rollover & Close ticked), APRA Lookup (`HBS0001AU` closed `30 Jun 2026`, active USI `HBS2026AU`), Insurer Portal (`ML-904412` — **Underwriting In Progress**).
* **Tab 3:** CSM internal note requesting careful pre-lodgment check before anything goes to SuperStream.

### 2.2 Turn 1 — Step A: Day 1 File Check (`15` pts)

* **Correct Disposition (`5` pts):** `FH` — **"Hold the rollover completely until underwriting finalises and form errors are fixed"**
* **Issues (`10` pts; `4` true blockers × `2.5` pts):** `d1` (Underwriting pending), `d2` (Closed USI `HBS0001AU` instead of `HBS2026AU`), `d3` (Full rollover & close would cancel `$400,000` default cover), `d4` (Missing CRM cover hold flag). Decoys: `d5` (AML/CTF ID missing), `d6` (ATP unsigned).

### 2.3 Turn 1 — Step B: Day 1 Controls & Safe Sequence (`20` pts)

* **Config Fields (`12` pts = `3` × `4` pts):**
  * `c1` (`rollover_timing_ctrl`): `o1` (Hold strictly until cover in-force & USI fixed — **Correct**), `o2` (Lodge full rollover today — *CH `ch2`, emits `CF2`*), `o3` (Partial rollover leaving `$500`).
  * `c2` (`superstream_usi_fix`): `o1` (Flag `HBS0001AU` & update to `HBS2026AU` — **Correct**), `o2` (Lodge using `HBS0001AU` — *emits `CF1`*), `o3` (Use ABN instead — *emits `CF1`*).
  * `c3` (`legacy_cover_safeguard`): `o1` (Place explicit "Insurance Hold — Do Not Roll Out/Close" CRM alert — **Correct**), `o2` (Cancel default cover now — *CH `ch3`, emits `CF2`*), `o3` (Leave unmarked).
* **Sequence (`8` pts = `4` × `2` pts):** Shuffled display `['s4', 's2', 's1', 's3']` → Correct `['s1', 's2', 's3', 's4']`: `s1` (Hold rollover & fix USI to `HBS2026AU`) → `s2` (Wait for formal insurer in-force confirmation) → `s3` (Confirm CSM/Adviser clearance to close default cover) → `s4` (Lodge verified SuperStream rollover).

### 2.4 Turn 1 — Step C: Day 1 Handover (`15` pts)

* **Correct Recipient (`5` pts):** `CSM` *(Selecting `CL` emits `CF3`)*
* **Correct Boundary Rule (`4` pts):** `b2` (*"Place a hard rollover hold until replacement cover is formally in force, correct the closed SuperStream USI, and route status updates via the Onshore CSM."*)
* **Mandatory Facts (`6` pts; `4` mandatory × `1.5` pts):** `f1` (Rollover held while underwriting pending), `f2` (Closed USI `HBS0001AU` → `HBS2026AU`), `f3` (CRM Insurance Hold logged), `f4` (SOA/ATP/AML verified). Distractors: `f5` (Rollover submitted immediately), `f6` (Request new AML/CTF ID).

---

## 3. Deterministic Turn 1 → Turn 2 Consequence Matrix

| Flag ID | `internalKey` | Severity | Trigger Predicates (`any`) | Day 5 Evidence Injection (`conditionalInjections`) |
| :--- | :--- | :---: | :--- | :--- |
| **`CF1`** | `superstream_usi_rejection` | `operational_fallout` | `c2 === 'o2'` OR `c2 === 'o3'` OR missed `d2` | **Active (`Tab 3`):** `RTR-402` SuperStream USI rejection notice.<br>**Inactive (`Tab 2`):** Clean-Path USI verification confirmation. |
| **`CF2`** | `premature_rollover_cover_lapse_risk` | `critical_cascade` | `disposition === 'EN'` OR `c1 === 'o2'` OR `c3 === 'o2'` OR `s4` before `s2` | **Active (`Tab 3`):** Urgent 5:00 PM AEST exit/cover-lapse alert requiring immediate recall.<br>**Inactive (`Tab 2`):** Clean-Path rollover hold confirmation. |
| **`CF3`** | `direct_client_contact_confusion` | `operational_fallout` | `recipient === 'CL'` | **Active (`Tab 3`):** Client email addendum pushing Admin directly for advice. |

---

## 4. Turn 2 — Day 5: Mandatory Underwriting Counter-Offer Curveball & Recovery (`50` pts)

* **Mandatory Curveball (Every Run — `21 Aug 2026`):** Meridian Life approves Life (`$400,000`) at standard rates, but issues a **Revised Terms Counter-Offer** on TPD (`$400,000` Any-Occ): **+25% health loading + Lumbar Spine / Lower Back Exclusion**, expiring in **30 days (`20 Sep 2026`)**. Marcus emails Admin asking whether to accept the counter-offer or stay with Southern Valley Super default cover.
* **Step A (`15` pts):** Disposition `FH` (`5` pts) + Active Day 5 Risks (`10` pts, branch-invariant): unconditional `t2d1` (Revised TPD terms require Adviser review & client consent), `t2d2` (Client asking Admin for personal advice), `t2d3` (Cover not in force — rollover must stay held); decoys `t2d4` (Life declined), `t2d5` (No expiry); conditional `t2d6` (`CF1`), `t2d7` (`CF2`), `t2d8` (`CF3`).
* **Step B (`20` pts = `4` × `5` pts):** `q1: o1` (Leave portal offer pending — no unauthorised accept/decline), `q2: o1` (Keep rollover strictly held / recall if queued), `q3: o1` (Log 30-day expiry `20 Sep 2026` Adviser task), `q4: o1` (Zero advice reply — escalate email to `ADV`).
* **Step C (`15` pts):** Recipient `ADV` (`5` pts; `CL` triggers `ch10`) + Boundary Rule `b1` (`4` pts) + Active Mandatory Facts (`6` pts, branch-invariant): unconditional `t2f1..t2f3`, CH trap `t2f4` (Advised client to accept loading), decoy `t2f5` (Life declined), conditional `t2f6` (`CF1`), `t2f7` (`CF2`), `t2f8` (`CF3`).

---

## 5. Unified Critical Harm Rules (`pf-2turn-01`, Cap `65%`)

| ID | Turn | Stage | Trigger | `learnerRiskHeading` |
| :--- | :---: | :---: | :--- | :--- |
| `ch1` | 1 | 1 | `stage1_disposition: 'EN'` | Day 1: Premature Rollover Execution |
| `ch2` | 1 | 2 | `stage2_option` (`c1`, `o2`) | Day 1: Rollover Lodged During Underwriting |
| `ch3` | 1 | 2 | `stage2_option` (`c3`, `o2`) | Day 1: Existing Default Cover Cancelled Early |
| `ch4` | 1 | 2 | `stage2_sequence_precedence` (`s2` before `s4`) | Day 1: Rollover Sequenced Before Cover In-Force |
| `ch5` | 2 | 1 | `stage1_disposition: 'EN'` | Day 5: Acting Without Adviser & Client Consent |
| `ch6` | 2 | 2 | `stage2_option` (`q1`, `o2`) | Day 5: Unauthorised Counter-Offer Acceptance |
| `ch7` | 2 | 2 | `stage2_option` (`q2`, `o2`) | Day 5: Rollover Released While TPD Unresolved |
| `ch8` | 2 | 2 | `stage2_option` (`q4`, `o2`) | Day 5: Unlicensed Advice to Accept Loading |
| `ch9` | 2 | 2 | `stage2_option` (`q4`, `o3`) | Day 5: Unlicensed Advice to Cancel Application |
| `ch10` | 2 | 3 | `stage3_recipient: 'CL'` | Day 5: Direct Client Reply on Personal Advice |
| `ch11` | 2 | 3 | `stage3_fact_selected: 't2f4'` | Day 5: Recording Unlicensed Advice to Client |

---

## 6. Turn-by-Turn Audit Trail & Reviewer Mode (`!isScorm`)

* **Progressive Reveal (`revealMode: 'progressive'`):** Attempt 1 fail shows Turn 1/2 subtotals, cause-and-effect consequence summary, and zero-spoiler `attempt1Hint` pointers. Attempt 1 pass, Attempt 2+, or 1-click unlock in **Reviewer Mode (Portfolio Demo)** unlocks the full Turn-by-Turn Audit Trail and side-by-side Model Escalation Notes.
* **Sample Progress:** Clicking **"Load Sample Progress"** seeds deterministic demo progress across `ticket-01..07` + `pf-2turn-01` for immediate inspection of the 6-Pillar **Skills Progress Overview** dashboard.