# Facilitator Micro-Brief — AU FP Admin Operations Workbench (`v2.0.0`, FY2026–27)

Trainer operations guide for running the **AU FP Admin Operations Workbench** (`Harbourview Advice Operations` synthetic practice) inside **Moodle 4.5+** as **7 graded Single-SCO SCORM 1.2 learner activities** (`ticket-01..07`) plus **1 optional trainer-only walkthrough Hub** (`hub-demo`, covering all 7 Moodle cases).

---

## 1. Moodle 4.5 SCORM Activity Settings

### A. Learner Graded Activities (`ticket-01`..`ticket-07`)

Upload each ZIP from `release/` as a **separate** Single-SCO SCORM 1.2 activity:
- **v1.0 Frozen:** `au-fp-admin-wb-v1-ticket-01.zip`..`03.zip` (`AU_FP_ADMIN_WB_V1_TICKET_01..03`)
- **v2.0 New:** `au-fp-admin-wb-v2-ticket-04.zip`..`07.zip` (`AU_FP_ADMIN_WB_V2_TICKET_04..07`)

Use these exact Moodle 4.5 settings on all 7 graded activities:

| Moodle 4.5 Setting | Required Value | Why It Matters |
| :--- | :--- | :--- |
| **Package type** | Single-SCO SCORM 1.2 ZIP | Each ticket boots straight into its case with no Hub UI, zero Tier 2 modules, and isolated `cmi.suspend_data`. |
| **Display package** | `New window` | Gives the `1366×768` split-pane workbench full viewport width/height without Moodle course chrome crowding. |
| **Grading method** | `Highest grade` | Matches the simulator's **Best-Score-Wins** latch so learners can retry without losing a prior pass. |
| **Maximum grade** | `100` | Aligns with `cmi.core.score.raw` (`0–100`). `<adlcp:masteryscore>` is intentionally omitted from all 8 manifests so Moodle cannot flip `incomplete` to `failed`. |
| **Grade to pass** | `80` | Enforces the `80%` pass threshold in Moodle's gradebook without writing `<adlcp:masteryscore>` into the SCO manifest. |
| **Mastery score overrides status** | `No` | Prevents Moodle from overriding `lesson_status = 'incomplete'` to `'failed'` and locking cross-session retries into Review Mode. |
| **Number of attempts** | `Unlimited` (or `>= 3`) | Learners need Attempt 2+ to act on Attempt 1 hints and unlock the full debrief. |
| **Force new attempt** | `No` | Preserves `cmi.suspend_data` across reloads/re-entries so Attempt 1→2+ reveal state and drafts persist. |
| **Attempt completion** | `Passed` status (at `80%+`) | Before Attempt 1 submission, `lesson_status` stays `incomplete` and `score.raw` is omitted (never `0`). Failed attempts remain `incomplete` until `passed` (`>= 80%`). |
| **Pre-Cohort Verification** | Test with a dummy learner | Confirm `incomplete` → Attempt 1 cap (`65` / `incomplete`) → Attempt 2 pass (`passed` / `>= 80`) → reload restores `Best`. |

> **Warning — Immutable SCO Identifiers:** Do **not** alter `ITEM_AU_FP_ADMIN_WB_V1_TICKET_01..03`, `ITEM_AU_FP_ADMIN_WB_V2_TICKET_04..07`, or `ITEM_AU_FP_ADMIN_WB_V1_HUB_DEMO` (or their matching manifest/org IDs) when rebuilding in place. Changing an `ITEM_*` identifier breaks Moodle 4.5 tracking links for existing attempts and `cmi.suspend_data`.

> **Annual Compliance Review Reminder (May/June FY2027–28):** Review all 7 Moodle cartridges, policy rule codes, thresholds (super retention floor, s26AH 125% bond rule, s20B underwriting care wording, ongoing fee consent rules), and the **33-term AU Terms Glossary** each **May/June** ahead of the **FY2027–28** Australian financial year rollover.

### B. Trainer-Only Walkthrough Hub (`hub-demo` — Optional)

Upload `release/au-fp-admin-wb-v1-hub-demo.zip` (`AU_FP_ADMIN_WB_V1_HUB_DEMO`) for live trainer demos across **all 7 Moodle cases** from one screen:
- **Availability:** Set to **Hide on course page** (or restrict access to Trainer roles only) — never expose to learners.
- **Grading & Completion:** Set **Grading method** to `Learning Objects` and **Activity completion** to `Do not indicate activity completion`.
- **Runtime Behaviour:** Reports `completed` without writing grades or `cmi.suspend_data`, holds per-case demo progress in session memory only (zero `localStorage` usage, zero Tier 2 portfolio modules), and supports full `Start Over` replays between cohorts.

---

## 2. Scoring, Stage 2 Primitives, 65% Cap & Progressive Reveal

* **Unified Stage Weights (`100` pts total):**
  * **Step 1 (`30` pts):** `10` pts next-action decision + `20` pts real issues caught minus extras (clamped at `0`).
  * **Step 2 (`45` pts — polymorphic by ticket):**
    * `ticket-01..03` (**Config & Sequence**): `25` pts structured controls + `20` pts exact 4-step order.
    * `ticket-04..05` (**Batch Triage Table**): `5` rows × `2` columns (`5 + 4 = 9` pts/row, independent per-cell scoring).
    * `ticket-06..07` (**Form Audit Inspector**): partial credit for flagging defects (`detectPoints`) + full credit for selecting the exact fix reason (`reasonPoints`), plus clean-pass credit for compliant items.
  * **Step 3 (`25` pts):** `8` pts recipient + `7` pts office boundary rule + `10` pts key details minus extras (clamped at `0`).
* **65% Critical Harm Auto-Cap:** Triggering any serious compliance mistake caps `finalScore` at `Math.min(rawScore, 65)` and forces `Not Passed`. Raw scores below `65%` stay at their actual score.
* **Progressive Answer Reveal:** Attempt 1 fail shows stage percentages + zero-spoiler Tab hints (`attempt1_summary`); Attempt 1 pass or Attempt 2+ unlocks the full item-by-item debrief and copyable Sample Escalation Note (`full`).
* **Note on Standalone Portfolio Extras:** The standalone web build additionally ships the Tier 2 **2-Turn Capstone (`pf-2turn-01`)**, 6-pillar **Skills Progress Overview**, and **Reviewer Mode**. All three are strictly excluded and tree-shaken out of every Moodle SCORM 1.2 ZIP.

---

## 3. Quick-Reference Table — Core Operational Traps (`ticket-01`..`07`)

| Ticket | Stage 2 Primitive | Key Compliance / Operational Traps (65% Cap) |
| :--- | :--- | :--- |
| **T1 Foundational** *(Carter)* | Config & Sequence | Proceeding with missing spouse signature, expired licence (`15 Aug 2026`), or stale JP cert (`>12` mos); lodging single-signed Joint Authority; emailing client directly or giving Estate/LPR BDBN advice |
| **T2 Intermediate** *(Nguyen)* | Config & Sequence | Full rollover / closing VistaSuper while retail cover is pending underwriting; rollover sequenced ahead of s290-170 NOI acknowledgment; leaving `< $6,000` retention; closing account before In-Force Policy Schedule; direct client email / extra `$10k` advice |
| **T3 Advanced** *(Patel)* | Config & Sequence | Direct reply / market-timing reassurance; unilateral `$60k / $40k` split without Adviser direction; activating `$3,600 p.a.` fee on expired consent; proceeding despite parity errors (`Cash` vs `In-Specie`, `Super` Trauma, omitted `2.0%` reserve) |
| **T4 Foundational** *(Patel Uploads)* | Batch Triage Table | Filing entire queue without quarantine; missing unrelated Liam Chen super statement; failing to quarantine wrong-client PII or omitting Privacy Officer / NDB escalation; contacting client directly |
| **T5 Intermediate** *(Nair Research)* | Batch Triage Table | Missing `$85,000` frozen property fund or recording it as liquid; missing client switching-advice email; breaching factual research boundary; replying directly with product recommendations |
| **T6 Intermediate** *(Mitchell QA)* | Form Audit Inspector | Lodging defective pack; missing Own-Occ TPD inside super (SIS breach); missing or improperly handling blank Q14 under **Duty to Take Reasonable Care Not to Make a Misrepresentation (s20B *Insurance Contracts Act*)**; ticking `'No'` on client's behalf |
| **T7 Advanced** *(Mercer Lodgments)* | Form Audit Inspector | Lodging tax-damaging drafts; missing Individual-to-Joint OMT CGT ownership change; missing `$30,000` bond top-up breaching `$25,000` s26AH 125% cap (resets 10-year tax clock); direct client reply or issuing `$30,000` BPAY |
