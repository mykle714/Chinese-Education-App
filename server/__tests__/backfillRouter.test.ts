import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

/**
 * backfill-router.sh: who works a shard this tick (docs/PLAN_CREDITS_BACKFILL.md).
 *
 * The real script runs in a throwaway tree with stand-ins for everything it starts:
 * the oracle launcher, the credits round and the heartbeat writer.
 */

const BACKFILL = path.resolve(__dirname, '../scripts/backfill');
const hasFlock = spawnSync('flock', ['--version']).status === 0;
let root: string;
let here: string;

const write = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, { mode: 0o755 });
};
const calls = () => (fs.existsSync(`${root}/calls`) ? fs.readFileSync(`${root}/calls`, 'utf8').trim().split('\n') : []);
const env = (over = {}) => ({ PATH: process.env.PATH, HOME: root, BACKFILL_LOCK_DIR: root, SHARD: '0/2', ...over });
const route = (over = {}) => spawnSync(`${here}/backfill-router.sh`, { env: env(over), encoding: 'utf8' });
const creditsExit = (code: number, before = '') => write(`${here}/run-ppe.sh`, `#!/usr/bin/env bash
echo "credits $* oracle=\${BACKFILL_ORACLE:-}" >> "${root}/calls"
${before}
exit ${code}
`);

describe.skipIf(!hasFlock)('backfill-router.sh', () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'router-'));
    here = `${root}/server/scripts/backfill`;
    write(`${here}/backfill-router.sh`, fs.readFileSync(`${BACKFILL}/backfill-router.sh`, 'utf8'));
    // Like the real one: takes the shard's lock itself, or skips the tick.
    write(`${here}/oracle-cron.sh`, `#!/usr/bin/env bash
exec 9>"${root}/oracle-backfill.shard-\${SHARD//\\//-}.lock"
flock -n 9 || { echo "oracle-locked-out" >> "${root}/calls"; exit 0; }
echo "oracle $SHARD \${ORACLE_ROLE:-} renewal=\${BACKFILL_CREDITS_RENEWAL_DAY:-}" >> "${root}/calls"
`);
    write(`${root}/database/cron/heartbeat.sh`, `hb_start() { :; }; hb_success() { echo "heartbeat $1" >> "${root}/calls"; }\n`);
    write(`${root}/.env`, 'BACKFILL_CREDITS_RENEWAL_DAY=15\n');
    creditsExit(0);
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('gives the tick to credits first, and keeps the heartbeat fresh', () => {
    expect(route({ BACKFILL_ORACLE: 'apply' }).status).toBe(0);
    expect(calls()).toEqual([
      'credits scripts/backfill/credits-round.js --shard=0/2 oracle=',
      'heartbeat oracle-backfill.shard-0-2',
    ]);
  });

  it.each([[10, 'nothing to do'], [75, 'budget used'], [1, 'failure']])('exit %i (%s) hands the same tick to the oracle', (code) => {
    creditsExit(code);
    expect(route({ ORACLE_ROLE: 'new' }).status).toBe(0);
    expect(calls()).toEqual([
      'credits scripts/backfill/credits-round.js --shard=0/2 --role=new oracle=',
      'oracle 0/2 new renewal=',
    ]);
  });

  it('is plain oracle-cron.sh when the feature is off', () => {
    fs.writeFileSync(`${root}/.env`, 'OTHER=1\n');
    route();
    fs.rmSync(`${root}/.env`);
    route();
    expect(calls()).toEqual(['oracle 0/2  renewal=', 'oracle 0/2  renewal=']);
  });

  it('leaves a parked oracle round its rows, and a non-zh worker its language', () => {
    write(`${root}/server/logs/oracle-resume.shard-0-2.md`, 'parked');
    route();
    fs.rmSync(`${root}/server/logs/oracle-resume.shard-0-2.md`);
    route({ ORACLE_LANGS: 'es' });
    expect(calls().every((c) => c.startsWith('oracle'))).toBe(true);
    route({ ORACLE_LANGS: 'es, zh' });
    expect(calls().at(-2)).toMatch(/^credits/);
  });

  it('while credits work one shard, the oracle is locked out of it and has the other', async () => {
    creditsExit(0, 'sleep 2');
    const first = spawn(`${here}/backfill-router.sh`, { env: env() });
    const ended = new Promise((r) => first.on('close', r));
    while (!calls().length) await new Promise((r) => setTimeout(r, 20));
    spawnSync(`${here}/oracle-cron.sh`, { env: env() }); // same shard, started directly
    route();                                            // same shard, next tick
    route({ SHARD: '1/2' });                            // the other shard
    await ended;
    expect(calls()).toEqual([
      expect.stringMatching(/^credits .*--shard=0\/2/),
      'oracle-locked-out',
      'oracle 1/2  renewal=',
      'heartbeat oracle-backfill.shard-0-2',
    ]);
  });

  it('does not start on a shard the oracle is working', async () => {
    const holder = spawn('flock', ['-n', `${root}/oracle-backfill.shard-0-2.lock`, 'sh', '-c', 'echo up; sleep 1.5']);
    await new Promise((r) => holder.stdout.once('data', r));
    route();
    expect(calls()).toEqual([]);
    await new Promise((r) => holder.on('close', r));
  });

  it('uses the lock path oracle-cron.sh really uses', () => {
    expect(fs.readFileSync(`${BACKFILL}/oracle-cron.sh`, 'utf8')).toContain('LOCK="/tmp/oracle-backfill.$SLUG.lock"');
    expect(fs.readFileSync(`${BACKFILL}/backfill-router.sh`, 'utf8')).toContain('"$LOCK_DIR/oracle-backfill.$SLUG.lock"');
  });
});
