import { useRef, useState } from 'react';
import { ArrowRight, Check, ClipboardList, FileText, Mail } from 'lucide-react';
import type { TicketCartridge } from '../domain/schema';

export type EvidenceTabId = 'tab1' | 'tab2' | 'tab3';

const TIER_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Foundational',
  2: 'Intermediate',
  3: 'Advanced',
};

interface EvidenceDeskProps {
  cartridge: TicketCartridge;
  visitedTabs: Record<EvidenceTabId, boolean>;
  onVisitTab: (tab: EvidenceTabId) => void;
}

export function EvidenceDesk({ cartridge, visitedTabs, onVisitTab }: EvidenceDeskProps) {
  const [activeTab, setActiveTab] = useState<EvidenceTabId>('tab1');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { tab1WorkOrder, tab2ComplianceFile, tab3Inbox } = cartridge.evidence;
  const tierLabel = TIER_LABELS[cartridge.tier];

  const docsCount = tab2ComplianceFile.documents.length;
  const inboxCount = tab3Inbox.messages.length;

  const handleSelectTab = (tab: EvidenceTabId, scrollToTop = false) => {
    setActiveTab(tab);
    onVisitTab(tab);
    if (scrollToTop) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-label="Client File and Rules"
      className="wb-pane flex flex-col lg:h-full lg:min-h-0 border-b lg:border-b-0 lg:border-r"
    >
      {/* Pane Sub-Header */}
      <div className="wb-pane-subheader h-11 px-5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Client File &amp; Rules
          </h2>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <span className="wb-mono text-xs font-medium text-[var(--brand-primary)] whitespace-nowrap">
            {tab1WorkOrder.ticketRef}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="whitespace-nowrap font-medium text-[var(--brand-secondary)]">
            {tab1WorkOrder.slaLabel}
          </span>
        </div>
      </div>

      {/* 3 Guided Tabs with Subtle Visited Checkmarks */}
      <div
        role="tablist"
        aria-label="Client file sections"
        className="h-11 flex items-stretch border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 shrink-0 overflow-x-auto"
      >
        <button
          id="evidence-tab-1"
          role="tab"
          type="button"
          aria-selected={activeTab === 'tab1'}
          aria-controls="evidence-panel-1"
          onClick={() => handleSelectTab('tab1')}
          className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'tab1' ? 'wb-tab-active' : ''
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>1. Request &amp; Rules</span>
          {visitedTabs.tab1 && (
            <Check
              className="w-3.5 h-3.5 shrink-0 text-[var(--brand-dark-mint)]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          id="evidence-tab-2"
          role="tab"
          type="button"
          aria-selected={activeTab === 'tab2'}
          aria-controls="evidence-panel-2"
          onClick={() => handleSelectTab('tab2')}
          className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'tab2' ? 'wb-tab-active' : ''
          }`}
        >
          <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="wb-tabular">2. Client Docs ({docsCount})</span>
          {visitedTabs.tab2 && (
            <Check
              className="w-3.5 h-3.5 shrink-0 text-[var(--brand-dark-mint)]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          id="evidence-tab-3"
          role="tab"
          type="button"
          aria-selected={activeTab === 'tab3'}
          aria-controls="evidence-panel-3"
          onClick={() => handleSelectTab('tab3')}
          className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'tab3' ? 'wb-tab-active' : ''
          }`}
        >
          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="wb-tabular">3. Emails &amp; Notes ({inboxCount})</span>
          {visitedTabs.tab3 && (
            <Check
              className="w-3.5 h-3.5 shrink-0 text-[var(--brand-dark-mint)]"
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* Scrollable Evidence Body */}
      <div
        ref={scrollContainerRef}
        className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5"
      >
        {activeTab === 'tab1' && (
          <div
            id="evidence-panel-1"
            role="tabpanel"
            aria-labelledby="evidence-tab-1"
            className="space-y-5"
          >
            {/* Scenario Brief */}
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-4 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                  {cartridge.title}
                </h3>
                <span className="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
                  {tierLabel} · {cartridge.effectiveFy}
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                {cartridge.scenarioBrief}
              </p>
            </div>

            {/* Adviser's Request Summary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Adviser&apos;s Request
                </h3>
                <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
                  Received {tab1WorkOrder.receivedAt}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Requested By</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {tab1WorkOrder.requestedBy}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Priority</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {tab1WorkOrder.slaLabel}
                  </dd>
                </div>
              </dl>

              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {tab1WorkOrder.workOrderSummary}
              </p>

              <div>
                <h4 className="text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Requested Tasks
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-[13px] text-[var(--text-primary)]">
                  {tab1WorkOrder.requestedTasks.map((task, idx) => (
                    <li key={idx} className="leading-snug">
                      {task}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Client Record in CRM */}
            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Client Record in CRM
                </h3>
                <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                  {tab1WorkOrder.crmSnapshot.householdType} ·{' '}
                  {tab1WorkOrder.crmSnapshot.clientNames.join(' & ')}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[13px] bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] p-3">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Adviser</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {tab1WorkOrder.crmSnapshot.adviserName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">Onshore CSM</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {tab1WorkOrder.crmSnapshot.onshoreCsmName}
                  </dd>
                </div>
                {tab1WorkOrder.crmSnapshot.crmFields.map((field) => (
                  <div key={field.label}>
                    <dt className="text-xs text-[var(--text-muted)]">{field.label}</dt>
                    <dd
                      className={`font-medium text-[var(--text-primary)] ${
                        field.isNumeric ? 'wb-tabular' : ''
                      }`}
                    >
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Existing Accounts Table */}
              <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)]">
                      {tab1WorkOrder.crmSnapshot.accountsTable.columns.map((col, idx) => (
                        <th
                          key={col}
                          className={`px-3 py-2 text-xs font-semibold text-[var(--text-muted)] whitespace-nowrap ${
                            idx === 2 ? 'text-right' : 'text-left'
                          }`}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {tab1WorkOrder.crmSnapshot.accountsTable.rows.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-[var(--bg-surface-subtle)]">
                        {row.map((cell, cellIdx) => (
                          <td
                            key={cellIdx}
                            className={`px-3 py-2 text-[var(--text-primary)] ${
                              cellIdx === 2
                                ? 'wb-tabular text-right font-medium whitespace-nowrap'
                                : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Office Rules for This Task */}
            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                    Office Rules for This Task
                  </h3>
                  <span className="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
                    Effective {tab1WorkOrder.opsPolicyCard.effectiveFy}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Check the client&apos;s documents and emails against these office rules.
                </p>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)]">
                {tab1WorkOrder.opsPolicyCard.rules.map((rule) => (
                  <div key={rule.ruleCode} className="px-3.5 py-2.5 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="wb-mono text-xs font-semibold text-[var(--brand-primary)] whitespace-nowrap">
                        {rule.ruleCode}
                      </span>
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {rule.heading}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {rule.ruleText}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Guided Next-Tab Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSelectTab('tab2', true)}
                className="wb-btn-secondary inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <span>Next: Review Client Docs ({docsCount})</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'tab2' && (
          <div
            id="evidence-panel-2"
            role="tabpanel"
            aria-labelledby="evidence-tab-2"
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>Check each document below against the Office Rules in Tab 1.</span>
              <span className="wb-tabular whitespace-nowrap">{docsCount} documents</span>
            </div>

            {tab2ComplianceFile.documents.map((doc) => (
              <article
                key={doc.id}
                className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[var(--brand-secondary)]">
                      {doc.docCategory}
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {doc.title}
                    </h3>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] wb-tabular whitespace-nowrap">
                    {doc.factualStatusLabel} · Dated {doc.dated}
                  </div>
                </div>

                <dl className="divide-y divide-[var(--border-subtle)] px-4">
                  {doc.fields.map((field) => (
                    <div
                      key={field.label}
                      className="py-2 grid grid-cols-1 sm:grid-cols-[44%_56%] gap-1 sm:gap-3 text-[13px]"
                    >
                      <dt className="text-[var(--text-muted)]">{field.label}</dt>
                      <dd
                        className={`font-medium text-[var(--text-primary)] ${
                          field.isNumeric ? 'wb-tabular' : ''
                        }`}
                      >
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {doc.excerpts && doc.excerpts.length > 0 && (
                  <div className="px-4 py-2.5 bg-[var(--bg-surface-subtle)] border-t border-[var(--border-subtle)] space-y-1">
                    {doc.excerpts.map((excerpt, idx) => (
                      <p key={idx} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {excerpt}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            ))}

            {/* Guided Next-Tab Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSelectTab('tab3', true)}
                className="wb-btn-secondary inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <span>Next: Review Emails &amp; Notes ({inboxCount})</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'tab3' && (
          <div
            id="evidence-panel-3"
            role="tabpanel"
            aria-labelledby="evidence-tab-3"
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>
                Read every email and call note below — important updates often appear here.
              </span>
              <span className="wb-tabular whitespace-nowrap">{inboxCount} messages</span>
            </div>

            {tab3Inbox.messages.map((msg) => (
              <article
                key={msg.id}
                className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] overflow-hidden"
              >
                <div className="px-4 py-3 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)] space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--brand-primary)] whitespace-nowrap">
                      {msg.channel}
                    </span>
                    <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {msg.timestamp}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {msg.subject}
                  </h3>
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>
                      From:{' '}
                      <strong className="font-medium text-[var(--text-primary)]">
                        {msg.fromName}
                      </strong>{' '}
                      ({msg.fromRole})
                    </span>
                    <span>
                      To:{' '}
                      <strong className="font-medium text-[var(--text-primary)]">{msg.to}</strong>
                    </span>
                  </div>
                </div>

                <div className="px-4 py-3 space-y-2.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                  {msg.bodyParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      Attachments: {msg.attachments.join(', ')}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
