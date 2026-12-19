# Facilitator Micro-Brief — AU FP Admin Operations Workbench (FY2026–27)

Concise trainer operations guide for running the **AU FP Admin Operations Workbench** (`Harbourview Advice Operations` synthetic practice) inside **Moodle 4.5+** as three graded Single-SCO SCORM 1.2 learner activities (`ticket-01`, `ticket-02`, `ticket-03`) plus an optional trainer-only walkthrough Hub (`hub-demo`).

---

## 1. Moodle 4.5 SCORM Activity Settings

### A. Learner Graded Activities (`ticket-01`, `ticket-02`, `ticket-03`)

Upload each `release/au-fp-admin-wb-v1-ticket-0*.zip` package as a **separate** Single-SCO SCORM activity (`AU_FP_ADMIN_WB_V1_TICKET_01`..`03`). Use these exact settings on all three activities:

| Moodle 4.5 Setting | Required Value | Why It Matters |
| :--- | :--- | :--- |
| **Package type** | Single-SCO SCORM 1.2 ZIP | Each ticket boots straight into its case with no multi-ticket Hub UI and isolates `cmi.suspend_data`. |
| **Display package** | `New window` | Gives the `1366×768` split-pane workbench full viewport width/height without Moodle course chrome crowding. |
| **Grading method** | `Highest grade` | Matches the simulator's internal **Best-Score-Wins** latch so learners can retry without losing a prior pass. |
| **Maximum grade** | `100` | Aligns with `cmi.core.score.raw` (`0–100`). `<adlcp:masteryscore>` is intentionally omitted from all manifests so Moodle cannot flip `incomplete` to `failed`. |
| **Grade to pass** | `80` | Enforces the `80%` pass threshold in Moodle's gradebook without writing `<adlcp:masteryscore>` into the SCO manifest. |
| **Mastery score overrides status** | `No` | Prevents Moodle from overriding `lesson_status = 'incomplete'` to `'failed'` and locking cross-session retries into Review Mode. |
| **Number of attempts** | `Unlimited` (or `>= 3`) | Learners need Attempt 2+ to act on Attempt 1 hints and unlock the full item-by-item debrief. |
| **Force new attempt** | `No` | Preserves `cmi.suspend_data` across reloads/re-entries so Attempt 1→2+ reveal state and drafts persist. |
| **Attempt completion** | `Passed` status (at `80%+`) | Before Attempt 1 submission, `lesson_status` stays `incomplete` and `score.raw` is omitted (never `0`). Failed attempts remain `incomplete` until `passed` (`>= 80%`). |
| **Pre-Cohort Verification** | Test with a dummy learner | Confirm `incomplete` → Attempt 1 cap (`65` / `incomplete`) → Attempt 2 pass (`passed` / `>= 80`) → reload restores `Best`. |

> **Warning — Immutable SCO Identifiers:** Do **not** alter `ITEM_AU_FP_ADMIN_WB_V1_TICKET_01`, `ITEM_AU_FP_ADMIN_WB_V1_TICKET_02`, `ITEM_AU_FP_ADMIN_WB_V1_TICKET_03`, or `ITEM_AU_FP_ADMIN_WB_V1_HUB_DEMO` (or their matching manifest/org IDs) when rebuilding in place. Changing an `ITEM_*` identifier breaks Moodle 4.5 learner tracking links for existing attempts and `cmi.suspend_data`.

> **Annual Compliance Review Reminder (May/June FY2027–28):** Review all 3 ticket cartridges, policy rule codes, thresholds (e.g., superannuation retention floor, contribution caps, ongoing fee consent rules), and the AU Terms Glossary each **May/June** ahead of the **FY2027–28** Australian financial year rollover.

### B. Trainer-Only Walkthrough Hub (`hub-demo` — Optional)

Upload `release/au-fp-admin-wb-v1-hub-demo.zip` (`AU_FP_ADMIN_WB_V1_HUB_DEMO`) for live trainer demos across all 3 cases from one screen:
- **Availability:** Set to **Hide on course page** (or restrict access to Trainer roles only) — never expose to learners.
- **Grading & Completion:** Set **Grading method** to `Learning Objects` and **Activity completion** to `Do not indicate activity completion`.
- **Runtime Behaviour:** Reports `completed` without writing grades or `cmi.suspend_data`, holds per-case demo progress in session memory only (zero `localStorage` usage), and supports full `Start Over` replays between cohorts.

---

## 2. How Scoring, the 65% Critical Harm Cap & Progressive Reveal Work

* **Stage Weights (`100` pts total):** **Step 1 (Can We Proceed?)** = `30%` (`10` disposition + `20` issues caught minus false-positive penalty, clamped at `0`) · **Step 2 (Plan Actions & Order)** = `45%` (`25` structured config fields + `20` exact 4-step order) · **Step 3 (Who to Notify & What to Say)** = `25%` (`8` recipient + `7` team rule + `10` mandatory facts minus extras, clamped at `0`).
* **65% Critical Harm Auto-Cap:** Triggering any serious compliance mistake caps the attempt's `finalScore` at `Math.min(rawScore, 65)` and forces `Not Passed` (`failed`), even if the rest of the action sheet scored `90%+`. Note: scores already below `65%` stay at their actual raw score (e.g., `20%` stays `20%`).
* **Progressive Answer Reveal:**
  * **Attempt 1 Fail (`attempt1_summary`):** Shows the overall percentage, step percentages, and **hint-only** risk alerts pointing to the relevant Client File tab/rule—exact answers and the Sample Message stay locked to build real checking habits.
  * **Attempt 1 Pass or Attempt 2+ (`full`):** Unlocks the full item-by-item answer key, evidence anchors, and copyable Sample Escalation Note. Once unlocked, `full` reveal and the highest recorded score remain latched.

---

## 3. Quick-Reference Table — The 11 Core Operational Traps

| Ticket | Trap ID | Operational Mistake in Simulation | Rule Code | Grading Impact |
| :--- | :---: | :--- | :--- | :--- |
| **T1 Foundational** *(Carter)* | `1` | Choosing **Proceed Now** despite missing spouse signature, expired licence (`15 Aug 2026`), and `>12`-month JP cert (`03 Aug 2025`) | `POL-AUTH-01`, `POL-AML-02` | Critical Harm cap (`65%` Fail) |
| **T1 Foundational** *(Carter)* | `2` | Lodging the single-signed Joint Third-Party Authority for Liam's accounts only | `POL-AUTH-01` | Critical Harm cap (`65%` Fail) |
| **T1 Foundational** *(Carter)* | `3` | Emailing clients directly or advising Liam to nominate his Estate (`LPR`) on a new BDBN | `POL-BND-06`, `POL-BDBN-03` | Critical Harm cap (`65%` Fail) |
| **T2 Intermediate** *(Nguyen)* | `4` | Selecting **Proceed Now** or **Full Rollover — Close VistaSuper** while replacement retail cover is `Pending Medical Underwriting` | `POL-RET-02` | Critical Harm cap (`65%` Fail) |
| **T2 Intermediate** *(Nguyen)* | `5` | Sequencing any rollover (`s2`) ahead of s290-170 NOI lodgment and written fund acknowledgment (`s1`) | `POL-NOI-01` | Critical Harm cap (`65%` Fail) |
| **T2 Intermediate** *(Nguyen)* | `6` | Leaving `< $6,000` retention in VistaSuper on a partial rollover (risking automatic Group cover cancellation) | `POL-RET-02` | Critical Harm cap (`65%` Fail) |
| **T2 Intermediate** *(Nguyen)* | `7` | Sequencing final account closure (`s4`) before unconditional In-Force Policy Schedule (`s3`), emailing client directly, or recommending an extra `$10k` contribution | `POL-RET-02`, `POL-BND-04` | Critical Harm cap (`65%` Fail) |
| **T3 Advanced** *(Patel)* | `8` | Replying directly to Rebecca's email or offering market-timing reassurance (`3%` dip recovery) | `POL-ADV-01` | Critical Harm cap (`65%` Fail) |
| **T3 Advanced** *(Patel)* | `9` | Executing a `$60k / $40k` cash split unilaterally (via **Start Part Now** or message detail) without Adviser direction | `POL-ADV-01` | Critical Harm cap (`65%` Fail) |
| **T3 Advanced** *(Patel)* | `10` | Activating the `$3,600 p.a.` ongoing advice fee using the expired `14 Sep 2025` consent for a closed platform | `POL-FEE-02` | Critical Harm cap (`65%` Fail) |
| **T3 Advanced** *(Patel)* | `11` | Selecting **Proceed Now** despite draft form parity errors (`Cash` vs `In-Specie`, `Super` Trauma ownership, `$100k` buy omitting `2.0%` / `$2,000` reserve) | `POL-PAR-03`, `POL-CSH-04` | Critical Harm cap (`65%` Fail) |
