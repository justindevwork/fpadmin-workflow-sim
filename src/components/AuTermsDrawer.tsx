import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';

interface GlossaryEntry {
  term: string;
  definition: string;
}

interface GlossaryGroup {
  heading: string;
  entries: GlossaryEntry[];
}

const AU_FP_GLOSSARY_GROUPS: GlossaryGroup[] = [
  {
    heading: 'Client & ID',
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
    ],
  },
  {
    heading: 'Super & Tax',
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

const TOTAL_GLOSSARY_COUNT = AU_FP_GLOSSARY_GROUPS.reduce(
  (sum, group) => sum + group.entries.length,
  0,
);

interface AuTermsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuTermsDrawer({ isOpen, onClose }: AuTermsDrawerProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AU_FP_GLOSSARY_GROUPS;
    return AU_FP_GLOSSARY_GROUPS.map((group) => ({
      heading: group.heading,
      entries: group.entries.filter(
        (item) =>
          item.term.toLowerCase().includes(q) ||
          item.definition.toLowerCase().includes(q) ||
          group.heading.toLowerCase().includes(q),
      ),
    })).filter((group) => group.entries.length > 0);
  }, [query]);

  const filteredCount = useMemo(
    () => filteredGroups.reduce((sum, group) => sum + group.entries.length, 0),
    [filteredGroups],
  );

  if (!isOpen) return null;

  return (
    <div
      className="wb-backdrop fixed inset-0 z-50 flex justify-end"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="au-terms-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="wb-drawer-panel w-full max-w-md h-full flex flex-col"
      >
        {/* Header */}
        <div className="wb-header px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--brand-mint)] shrink-0" aria-hidden="true" />
            <h2
              id="au-terms-drawer-title"
              className="text-sm font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap"
            >
              Glossary (AU Terms)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close glossary"
            className="wb-btn-header inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Context Bar */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] space-y-2 shrink-0">
          <p className="text-xs text-[var(--text-muted)] leading-snug">
            Plain-English reference for common Australian financial planning administration terms.
          </p>
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter terms (e.g. BDBN, SuperStream, TPD)..."
              aria-label="Filter glossary terms"
              className="wb-input-number w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Scrollable Grouped Definitions */}
        <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {filteredGroups.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No matching terms found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filteredGroups.map((group) => (
              <section key={group.heading} className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--brand-secondary)] border-b border-[var(--border-subtle)] pb-1">
                  {group.heading}
                </h3>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {group.entries.map((entry) => (
                    <div key={entry.term} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                      <h4 className="text-[13px] font-semibold text-[var(--brand-primary)]">
                        {entry.term}
                      </h4>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {entry.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center justify-between gap-2 shrink-0">
          <span className="wb-tabular text-xs text-[var(--text-muted)]">
            {filteredCount} of {TOTAL_GLOSSARY_COUNT} terms
          </span>
          <button
            type="button"
            onClick={onClose}
            className="wb-btn-secondary rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
