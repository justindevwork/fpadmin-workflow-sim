export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface GlossaryGroup {
  heading: string;
  entries: GlossaryEntry[];
}

/**
 * Plain-English Australian Financial Planning Admin Glossary (33 zero-spoiler terms).
 * Strictly transient UI reference — never persisted to localStorage or cmi.suspend_data.
 */
export const AU_FP_GLOSSARY_GROUPS: GlossaryGroup[] = [
  {
    heading: 'Client, Privacy & ID',
    entries: [
      {
        term: 'CRM (Client Relationship Management)',
        definition:
          'The practice’s central client database holding contact details, verified legal names, account records, insurance registers, and file notes used by advisers, paraplanners, and admin staff.',
      },
      {
        term: 'AML/CTF Certified ID',
        definition:
          'Identity verification documents (such as a passport or driver licence) certified by an authorised certifier to meet Australian Anti-Money Laundering and Counter-Terrorism Financing rules.',
      },
      {
        term: 'JP (Justice of the Peace)',
        definition:
          'An authorised community volunteer in Australia who can legally witness signatures and certify true copies of original identity documents for financial services compliance.',
      },
      {
        term: 'TFN (Tax File Number)',
        definition:
          'A unique personal reference number issued by the Australian Taxation Office (ATO). Super funds and platforms use a verified TFN to tax contributions accurately and link super records.',
      },
      {
        term: 'Onshore CSM (Client Services Manager)',
        definition:
          'An Australia-based client support team member who coordinates day-to-day client communication, gathers missing documents or signatures, and liaises with advisers and offshore admin staff.',
      },
      {
        term: 'Paraplanner',
        definition:
          'A technical specialist who assists the financial adviser by researching products, preparing strategy projections, and drafting the Statement of Advice once client data is verified.',
      },
      {
        term: 'Notifiable Data Breaches (NDB) Scheme',
        definition:
          'Australian privacy law requiring practices to assess and report serious unauthorised access or disclosure of personal information (such as sending one client’s file to another).',
      },
      {
        term: 'Authority to Obtain Information (ATOI)',
        definition:
          'A signed client permission form allowing an advice practice to request current account or insurance details directly from a super fund or insurer.',
      },
    ],
  },
  {
    heading: 'Super, Tax & Investments',
    entries: [
      {
        term: 'SuperStream',
        definition:
          'The Australian electronic data standard used by super funds, employers, and platforms to process rollovers and contributions. Member details must match accurately to avoid automated rejections.',
      },
      {
        term: 'SuperMatch',
        definition:
          'An ATO electronic lookup service that authorised super funds and practices use (with client consent and TFN) to locate a client’s existing or unclaimed super accounts.',
      },
      {
        term: 'USI (Unique Superannuation Identifier)',
        definition:
          'A fund-specific code that identifies a particular superannuation product in Australia so rollovers and employer contributions are routed to the exact right super account.',
      },
      {
        term: 's290-170 NOI (Notice of Intent)',
        definition:
          'A tax form lodged with a super fund notifying the trustee that a member intends to claim a personal tax deduction for eligible personal super contributions, which must be acknowledged before certain withdrawals or rollovers.',
      },
      {
        term: 'BDBN (Binding Death Benefit Nomination)',
        definition:
          'A formal super fund instruction directing the trustee on who must receive a member’s super balance and insurance proceeds upon death, provided the form meets legal execution and eligibility rules.',
      },
      {
        term: 'SIS Dependant',
        definition:
          'A person legally eligible under the Superannuation Industry (Supervision) Act to receive a super death benefit directly—typically a spouse, child, financial dependant, or someone in an interdependency relationship.',
      },
      {
        term: 'LPR (Legal Personal Representative / Estate)',
        definition:
          'The executor of a deceased person’s Will (or court-appointed administrator), who can receive a super death benefit on behalf of the member’s estate to be distributed under the Will.',
      },
      {
        term: 'CGT (Capital Gains Tax)',
        definition:
          'Australian tax that may apply to the profit made when selling or disposing of capital assets such as shares or managed funds outside super, depending on ownership structure and holding period.',
      },
      {
        term: 'In-Specie Transfer',
        definition:
          'Moving existing investments (such as shares or managed funds) directly from one account or platform to another without selling them down to cash first.',
      },
      {
        term: 'Redemption Freeze / Illiquid Fund',
        definition:
          'A temporary block placed by a fund trustee stopping investors from withdrawing or rolling out money until underlying assets can be sold safely.',
      },
      {
        term: 'Off-Market Transfer (OMT)',
        definition:
          'Moving ASX-listed shares directly between accounts without selling them on the stock exchange.',
      },
      {
        term: 'Beneficial Ownership',
        definition:
          'Who truly owns the economic rights to an asset. Changing beneficial ownership (e.g., Individual to Joint) usually triggers a Capital Gains Tax (CGT) event.',
      },
      {
        term: 'Dividend Reinvestment Plan (DRP)',
        definition:
          'An election that automatically uses share dividends to buy extra shares instead of paying cash; active DRPs can cause stray shares during a transfer.',
      },
      {
        term: 'Investment Bond 125% Rule (s26AH)',
        definition:
          'Tax rule allowing annual top-ups up to 125% of the prior policy year’s contribution; contributing above 125% restarts the entire bond’s 10-year tax-paid period.',
      },
    ],
  },
  {
    heading: 'Advice & Insurance',
    entries: [
      {
        term: 'SOA (Statement of Advice)',
        definition:
          'A formal written document prepared for an Australian financial planning client that sets out the financial adviser’s personal recommendations, reasoning, risks, and fees.',
      },
      {
        term: 'ATP (Authority to Proceed)',
        definition:
          'The signed instruction from a client confirming they have received and understood the Statement of Advice and authorise the practice to carry out the agreed implementation steps.',
      },
      {
        term: 'FSG (Financial Services Guide)',
        definition:
          'A mandatory Australian disclosure document given to retail clients explaining who the advice licensee is, what services they offer, how they are paid, and how complaints are handled.',
      },
      {
        term: 'Written Ongoing Fee Consent',
        definition:
          'A client’s signed written agreement authorising ongoing advice fees to be deducted for a set period, required under Australian financial services law before fees can be charged or renewed.',
      },
      {
        term: 'Wrap Cash Reserve',
        definition:
          'The minimum cash balance held inside an investment or super wrap platform account to cover ongoing platform administration fees, advice fees, insurance premiums, or pension payments.',
      },
      {
        term: 'TPD (Total & Permanent Disability Cover)',
        definition:
          'Insurance that pays a lump sum if the insured person becomes totally and permanently unable to work due to illness or injury, subject to the policy’s specific definition.',
      },
      {
        term: 'Own- vs. Any-Occupation TPD',
        definition:
          'Total & Permanent Disability definitions: Any-Occupation pays if you cannot work in any suited role (allowed in super); Own-Occupation pays if you cannot do your specific job (prohibited for new policies inside super).',
      },
      {
        term: 'Duty to Take Reasonable Care (s20B)',
        definition:
          'Australian law (Insurance Contracts Act) requiring insurance applicants themselves to take reasonable care not to make a misrepresentation when answering insurer questions.',
      },
      {
        term: 'Trauma Cover',
        definition:
          'Also called critical illness insurance, this policy pays a lump sum if the insured person is diagnosed with a specified serious medical condition (such as cancer, stroke, or heart attack).',
      },
      {
        term: 'Underwriting',
        definition:
          'The insurer’s assessment of an applicant’s health, occupation, and lifestyle to decide whether to offer new or increased insurance cover and on what terms, loadings, or exclusions.',
      },
      {
        term: "PMAR (Personal Medical Attendant's Report)",
        definition:
          'A confidential medical report requested by an insurer directly from the applicant’s doctor during underwriting to clarify medical history before issuing a final cover decision.',
      },
    ],
  },
];

export const TOTAL_GLOSSARY_COUNT = AU_FP_GLOSSARY_GROUPS.reduce(
  (sum, group) => sum + group.entries.length,
  0,
);
