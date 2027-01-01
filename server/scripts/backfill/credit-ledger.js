/**
 * Show or correct the plan-credit count.
 *
 * LAYER: data-enrichment (backfill) operator tool. Files only; no DB, no API calls.
 *
 *   scripts/backfill/run-ppe.sh scripts/backfill/credit-ledger.js            # status
 *   scripts/backfill/run-ppe.sh scripts/backfill/credit-ledger.js --set-used=37.50
 *
 * --set-used makes the count match the Claude Console's Billing page. Use it once when
 * switching this on partway through a cycle, and whenever something else has spent from
 * the same organization (the count only sees backfills). Run it while no backfill is
 * running: a call in progress would be counted twice.
 *
 * Referenced by: docs/PLAN_CREDITS_BACKFILL.md.
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { CreditLedger, creditConfig } from './shared/lib/creditLedger.js';

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.env.docker') });

const usd = (n) => `$${n.toFixed(2)}`;
const config = creditConfig();
if (!config) {
  console.log('Plan credits are off: BACKFILL_CREDITS_RENEWAL_DAY is not set.');
  process.exit(0);
}

const ledger = new CreditLedger(config);
const setArg = process.argv.find((a) => a.startsWith('--set-used='));
if (setArg) {
  const raw = setArg.slice('--set-used='.length).trim();
  const amount = Number(raw);
  if (!raw || !Number.isFinite(amount) || amount < 0) {
    console.error(`❌ --set-used needs a dollar amount, got "${raw}"`);
    process.exit(1);
  }
  ledger.adjustTo(amount, 'credit-ledger.js --set-used');
}

const s = ledger.status();
console.log(`Plan credits, cycle ${s.cycle.id} → ${s.cycle.end.toISOString().slice(0, 10)}`);
console.log(`  used      ${usd(s.usedUsd)} of ${usd(s.budgetUsd)}`);
console.log(`  left      ${usd(Math.max(0, s.remainingUsd))}`);
console.log(`  API calls ${s.calls}`);
if (s.openReservations) {
  console.log(`  of "used", ${usd(s.reservedUsd)} is held for ${s.openReservations} call(s) or batch(es) still running, or cut off mid-call`);
}
if (s.quiet) console.log('  on hold: the plan has just renewed; spending resumes 48 hours after the renewal day starts (UTC)');
console.log(`  file      ${ledger.file()}`);
