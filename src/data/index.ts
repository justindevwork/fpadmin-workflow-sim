import manifestRaw from './manifest.json';
import ticket01Raw from './ticket-01.json';
import ticket02Raw from './ticket-02.json';
import ticket03Raw from './ticket-03.json';
import type { TicketCartridge, TicketTier } from '../domain/schema';

export interface ManifestTicketSummary {
  id: string;
  scormScoId: string;
  tier: TicketTier;
  tierLabel: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  cartridgePath: string;
}

export interface WorkbenchManifest {
  schemaVersion: 1;
  appTitle: string;
  practiceName: string;
  disclaimerFooter: string;
  passThreshold: 80;
  criticalHarmCap: 65;
  tickets: ManifestTicketSummary[];
}

export const WORKBENCH_MANIFEST = manifestRaw as WorkbenchManifest;

export const TICKET_LIST: TicketCartridge[] = [
  ticket01Raw as TicketCartridge,
  ticket02Raw as TicketCartridge,
  ticket03Raw as TicketCartridge,
];

export const TICKET_CARTRIDGES: Record<string, TicketCartridge> = Object.fromEntries(
  TICKET_LIST.map((ticket) => [ticket.id, ticket]),
);

export function getTicketCartridge(ticketId: string): TicketCartridge | null {
  return TICKET_CARTRIDGES[ticketId] ?? null;
}
