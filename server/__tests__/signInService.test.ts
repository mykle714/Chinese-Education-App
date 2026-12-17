import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';

// The verificationCodes flag (server/contracts/featureFlags.ts), made switchable per test. The
// suite runs with it ON (the code flows it mostly tests); the "flag off" block turns it off.
const flags = vi.hoisted(() => ({ verificationCodes: true }));
vi.mock('../contracts/featureFlags.js', () => ({
  isFeatureEnabled: (flag: string) => (flags as Record<string, boolean>)[flag] ?? false,
}));
import { SignInService, CODE_MAX_ATTEMPTS, SENDS_PER_HOUR } from '../services/auth/SignInService.js';
import type { IEmailCodeDAL, EmailCodeRow, EmailCodePurpose } from '../dal/interfaces/IEmailCodeDAL.js';
import type { EmailSender, VerificationEmail } from '../services/auth/EmailSender.js';
import type { PhoneVerifier } from '../services/auth/FirebasePhoneVerifier.js';
import { DALError, RateLimitError, ValidationError } from '../types/dal.js';

/**
 * SignInService policy (docs/LOGIN_REWORK.md § 4, Q13–Q17, Q24). Every rule here fails
 * SILENTLY if broken: a leaked "account exists", a reusable code, a ticket that works as a
 * session. DALs, the mail transport and the phone verifier are hand-stubbed (no DB, no network).
 */

/** In-memory email_codes with a controllable clock offset per row. */
class FakeEmailCodeDAL implements IEmailCodeDAL {
  rows: EmailCodeRow[] = [];
  private seq = 0;
  async create(p: { email: string; purpose: EmailCodePurpose; codeHash: string; expiresAt: Date }) {
    const row: EmailCodeRow = { id: String(++this.seq), ...p, attempts: 0, consumedAt: null, createdAt: new Date() };
    this.rows.push(row);
    return row;
  }
  async countSince(email: string, since: Date) {
    return this.rows.filter((r) => r.email === email && r.createdAt >= since).length;
  }
  async findLatest(email: string, purpose: EmailCodePurpose) {
    return [...this.rows].reverse().find((r) => r.email === email && r.purpose === purpose) ?? null;
  }
  async incrementAttempts(id: string) {
    const r = this.rows.find((x) => x.id === id)!;
    r.attempts += 1;
    return r.attempts;
  }
  async consume(id: string) {
    const r = this.rows.find((x) => x.id === id)!;
    if (r.consumedAt) return false;
    r.consumedAt = new Date();
    return true;
  }
  /** Age every row past the resend cooldown (and optionally the hour). */
  age(seconds: number) {
    for (const r of this.rows) r.createdAt = new Date(r.createdAt.getTime() - seconds * 1000);
  }
}

class CapturingSender implements EmailSender {
  readonly live = false;
  sent: VerificationEmail[] = [];
  async sendVerificationCode(e: VerificationEmail) {
    this.sent.push(e);
  }
  last() {
    return this.sent[this.sent.length - 1];
  }
}

const ACCOUNT = { id: 'u1', email: 'known@example.com', username: 'known', phone: null as string | null };

function makeService(opts: { phone?: Partial<PhoneVerifier> } = {}) {
  const codes = new FakeEmailCodeDAL();
  const sender = new CapturingSender();
  const created: unknown[] = [];
  const updates: { id: string; patch: Record<string, unknown> }[] = [];
  const userDAL = {
    findByEmail: async (email: string) => (email === ACCOUNT.email ? { id: ACCOUNT.id } : null),
    findByPhone: async (phone: string) => (phone === '+15550001111' ? { id: ACCOUNT.id } : null),
    findPasswordHashById: async (id: string) => (id === ACCOUNT.id ? 'hash' : null),
    findById: async (id: string) =>
      id === ACCOUNT.id ? { ...ACCOUNT } : id.startsWith('guest-') ? { id, isGuest: true } : created.length ? { id, ...(created[0] as object) } : null,
    update: async (id: string, patch: Record<string, unknown>) => {
      updates.push({ id, patch });
      return {};
    },
  };
  const passwords: Record<string, string> = {};
  const signIns: { identifier: object; password: string }[] = [];
  const guestsMade: string[] = [];
  const claimed: { guestId: string; input: object }[] = [];
  const userService = {
    issueSession: (user: { id: string }) => ({ user, token: `session-for-${user.id}` }),
    suggestUsername: async (seed: string | null) => (seed ? `${seed}_s` : ''),
    validateEmail: (e: string) => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new ValidationError('Invalid email format');
    },
    validatePasswordStrength: (p: string) => {
      if (p.length < 8) throw new ValidationError('Password must be at least 8 characters long');
    },
    setPassword: async (id: string, p: string) => {
      passwords[id] = p;
    },
    revokeAllRefreshTokens: async () => {},
    checkPassword: async (_id: string, p: string) => p === 'right-password1',
    createUser: async (input: object) => {
      created.push(input);
      return { id: 'new-user', ...input };
    },
    // Guest accounts (docs/GUEST_MODE.md): a claim records which guest it filled in.
    createGuest: async () => {
      guestsMade.push('guest');
      return { id: `guest-${guestsMade.length}`, isGuest: true };
    },
    claimGuest: async (guestId: string, input: object) => {
      claimed.push({ guestId, input });
      return { id: guestId, ...input };
    },
    authenticateWithPassword: async (identifier: object, p: string) => {
      signIns.push({ identifier, password: p });
      return { user: { id: ACCOUNT.id }, token: 'session-for-u1' };
    },
  };
  const phone: PhoneVerifier = {
    configured: true,
    verifyPhoneIdToken: async (t: string) => (t === 'tok-known' ? '+15550001111' : '+15550002222'),
    ...opts.phone,
  };
  const service = new SignInService(userService as any, userDAL as any, codes, sender, phone);
  return { service, codes, sender, created, passwords, signIns, updates, guestsMade, claimed };
}

describe('SignInService — hidden enumeration (Q13/Q17)', () => {
  it('answers a sign-in code request identically for a known and an unknown address', async () => {
    const { service, sender } = makeService();
    const a = await service.sendEmailCode('known@example.com', 'sign-in');
    const b = await service.sendEmailCode('stranger@example.com', 'sign-in');
    expect(a).toEqual(b);
    // Both get a code: the unknown one continues to sign-up after redeeming it.
    expect(sender.sent.map((s) => s.to)).toEqual(['known@example.com', 'stranger@example.com']);
  });

  it('sends a reset code only to a known account, with the same response', async () => {
    const { service, sender } = makeService();
    const known = await service.sendEmailCode('known@example.com', 'reset');
    const unknown = await service.sendEmailCode('stranger@example.com', 'reset');
    expect(known).toEqual(unknown);
    expect(sender.sent.map((s) => s.to)).toEqual(['known@example.com']);
  });

  it('trips the hourly cap for an unknown reset address exactly like a known one', async () => {
    const { service, codes } = makeService();
    for (const email of ['known@example.com', 'stranger@example.com']) {
      for (let i = 0; i < SENDS_PER_HOUR; i++) {
        await service.sendEmailCode(email, 'reset');
        codes.age(31); // past the resend cooldown, inside the hour
      }
      await expect(service.sendEmailCode(email, 'reset')).rejects.toBeInstanceOf(RateLimitError);
    }
  });
});

describe('SignInService — codes (Q16)', () => {
  let ctx: ReturnType<typeof makeService>;
  beforeEach(() => {
    ctx = makeService();
  });

  it('signs a known address in with its code', async () => {
    await ctx.service.sendEmailCode('Known@Example.com', 'sign-in');
    const outcome = await ctx.service.redeemSignInCode('known@example.com', ctx.sender.last().code);
    expect(outcome.status).toBe('signed-in');
  });

  it('turns an unknown address into a sign-up ticket with a suggested username', async () => {
    await ctx.service.sendEmailCode('new.person@example.com', 'sign-in');
    const outcome = await ctx.service.redeemSignInCode('new.person@example.com', ctx.sender.last().code);
    expect(outcome.status).toBe('sign-up');
    if (outcome.status !== 'sign-up') return;
    expect(outcome.channel).toBe('email');
    expect(outcome.suggestedUsername).toBe('new.person_s');
    expect(typeof outcome.signUpTicket).toBe('string');
  });

  it('redeems a code once only', async () => {
    await ctx.service.sendEmailCode('known@example.com', 'sign-in');
    const code = ctx.sender.last().code;
    await ctx.service.redeemSignInCode('known@example.com', code);
    await expect(ctx.service.redeemSignInCode('known@example.com', code)).rejects.toThrow('wrong or has expired');
  });

  it('kills a code after the allowed wrong tries, even if the right one follows', async () => {
    await ctx.service.sendEmailCode('known@example.com', 'sign-in');
    const right = ctx.sender.last().code;
    const wrong = right === '000000' ? '111111' : '000000';
    for (let i = 0; i < CODE_MAX_ATTEMPTS; i++) {
      await expect(ctx.service.redeemSignInCode('known@example.com', wrong)).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(ctx.service.redeemSignInCode('known@example.com', right)).rejects.toThrow('Too many wrong tries');
  });

  it('does not accept a code issued for another purpose', async () => {
    await ctx.service.sendEmailCode('known@example.com', 'reset');
    await expect(ctx.service.redeemSignInCode('known@example.com', ctx.sender.last().code)).rejects.toThrow('wrong or has expired');
  });

  it('enforces the resend cooldown', async () => {
    await ctx.service.sendEmailCode('known@example.com', 'sign-in');
    await expect(ctx.service.sendEmailCode('known@example.com', 'sign-in')).rejects.toBeInstanceOf(RateLimitError);
  });

  it('checks the new password before spending a reset code', async () => {
    await ctx.service.sendEmailCode('known@example.com', 'reset');
    const code = ctx.sender.last().code;
    await expect(ctx.service.resetPassword('known@example.com', code, 'short')).rejects.toThrow('at least 8');
    const auth = await ctx.service.resetPassword('known@example.com', code, 'a-good-password1');
    expect(auth.token).toBe('session-for-u1');
    expect(ctx.passwords.u1).toBe('a-good-password1');
  });
});

describe('SignInService — sign-up tickets (Q14)', () => {
  it('creates the account the ticket was issued for, with that channel', async () => {
    const { service, sender, created } = makeService();
    await service.sendEmailCode('fresh@example.com', 'sign-in');
    const outcome = await service.redeemSignInCode('fresh@example.com', sender.last().code);
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh', password: 'pw-123456' });
    expect(created[0]).toMatchObject({ email: 'fresh@example.com', phone: null, username: 'fresh', password: 'pw-123456' });
  });

  it('gives a phone account its optional password (migration 191)', async () => {
    const { service, created } = makeService();
    const outcome = await service.phoneSignIn('tok-new');
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'phoney', password: 'chosen-pw1' });
    expect(created[0]).toMatchObject({ phone: '+15550002222', email: null, password: 'chosen-pw1' });
  });

  it('leaves the password empty when none is chosen, for either channel', async () => {
    const { service, created } = makeService();
    const outcome = await service.phoneSignIn('tok-new');
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'phoney', password: '' });
    expect(created[0]).toMatchObject({ password: null });
  });

  it('rejects a forged or foreign ticket', async () => {
    const { service } = makeService();
    await expect(service.completeSignUp({ signUpTicket: 'not-a-ticket', username: 'x_y_z' })).rejects.toThrow('expired');
  });

  it('signs a known phone straight in', async () => {
    const { service } = makeService();
    expect((await service.phoneSignIn('tok-known')).status).toBe('signed-in');
  });

  it('reports phone sign-in unavailable when Firebase is not configured', async () => {
    const { service } = makeService({ phone: { configured: false } });
    await expect(service.phoneSignIn('tok-known')).rejects.toMatchObject({ statusCode: 503 });
  });
});

describe('SignInService — guest accounts (docs/GUEST_MODE.md)', () => {
  it('makes a new guest when the device has none', async () => {
    const { service, guestsMade } = makeService();
    const auth = await service.startGuest(null, 'America/Los_Angeles');
    expect(guestsMade).toHaveLength(1);
    expect(auth.user).toMatchObject({ id: 'guest-1' });
  });

  it('hands back the device\'s own guest instead of making a second one', async () => {
    const { service, guestsMade } = makeService();
    const auth = await service.startGuest('guest-7', null);
    expect(guestsMade).toHaveLength(0);
    expect(auth.user).toMatchObject({ id: 'guest-7' });
  });

  it('finishes the guest\'s own row when a sign-up comes from a guest session', async () => {
    const { service, sender, created, claimed } = makeService();
    await service.sendEmailCode('fresh@example.com', 'sign-in');
    const outcome = await service.redeemSignInCode('fresh@example.com', sender.last().code);
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    const auth = await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh' }, 'guest-3');
    expect(created).toHaveLength(0);
    expect(claimed).toEqual([{ guestId: 'guest-3', input: expect.objectContaining({ email: 'fresh@example.com', username: 'fresh' }) }]);
    expect(auth.user).toMatchObject({ id: 'guest-3' });
  });

  it('creates a fresh account when no guest is signed in', async () => {
    const { service, sender, created, claimed } = makeService();
    await service.sendEmailCode('fresh@example.com', 'sign-in');
    const outcome = await service.redeemSignInCode('fresh@example.com', sender.last().code);
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh' });
    expect(claimed).toHaveLength(0);
    expect(created).toHaveLength(1);
  });
});

describe('SignInService — step-up (Q24)', () => {
  it('issues a step-up token for the right password and accepts it for that account only', async () => {
    const { service } = makeService();
    const token = await service.verifyStepUp('u1', { password: 'right-password1' });
    expect(() => service.assertStepUp('u1', token)).not.toThrow();
    expect(() => service.assertStepUp('someone-else', token)).toThrow(DALError);
  });

  it('refuses a wrong password and a missing token', async () => {
    const { service } = makeService();
    await expect(service.verifyStepUp('u1', { password: 'nope' })).rejects.toThrow('incorrect');
    expect(() => service.assertStepUp('u1', undefined)).toThrow(DALError);
  });

  it('gates an email change on a step-up token', async () => {
    const { service } = makeService();
    await expect(service.startEmailChange('u1', 'next@example.com', 'bogus')).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe('SignInService — password on the verification window (owner, 2026-11-15)', () => {
  it('signs in by email (normalized) or by phone', async () => {
    const { service, signIns } = makeService();
    await service.passwordSignIn({ email: ' Known@Example.com ' }, 'pw');
    await service.passwordSignIn({ phone: '+15550001111' }, 'pw');
    expect(signIns).toEqual([
      { identifier: { email: 'known@example.com' }, password: 'pw' },
      { identifier: { phone: '+15550001111' }, password: 'pw' },
    ]);
  });

  it('answers a malformed phone like a wrong password', async () => {
    const { service, signIns } = makeService();
    await expect(service.passwordSignIn({ phone: '555' }, 'pw')).rejects.toThrow('Wrong phone number or password');
    expect(signIns).toHaveLength(0);
  });

  it('resets a phone account\'s password with a Firebase token, checking the password first', async () => {
    const { service, passwords } = makeService();
    await expect(service.resetPasswordWithPhone('tok-known', 'short')).rejects.toThrow('at least 8');
    const auth = await service.resetPasswordWithPhone('tok-known', 'a-good-password1');
    expect(passwords.u1).toBe('a-good-password1');
    expect(auth.token).toBe('session-for-u1');
  });

  it('tells the owner of a number with no account to sign up instead', async () => {
    const { service } = makeService();
    await expect(service.resetPasswordWithPhone('tok-new', 'a-good-password1')).rejects.toThrow('No account uses this number');
  });

  it('sets a password only behind a step-up, and only for an account without one', async () => {
    const { service } = makeService();
    await expect(service.setPassword('u1', 'a-good-password1', 'forged')).rejects.toThrow();
    const token = await service.verifyStepUp('u1', { password: 'right-password1' });
    // u1 already has a password in the fake DAL.
    await expect(service.setPassword('u1', 'a-good-password1', token)).rejects.toThrow('already has a password');
  });
});

describe('SignInService — verificationCodes flag OFF (password only)', () => {
  beforeEach(() => {
    flags.verificationCodes = false;
  });
  afterEach(() => {
    flags.verificationCodes = true;
  });

  it('issues an unverified sign-up ticket without sending anything', async () => {
    const { service, sender } = makeService();
    const outcome = await service.startUnverifiedSignUp('New.Person@Example.com');
    expect(outcome).toMatchObject({ status: 'sign-up', channel: 'email', verified: false, suggestedUsername: 'new.person_s' });
    expect(sender.sent).toHaveLength(0);
  });

  it('creates the account unverified, and only with a password', async () => {
    const { service, created } = makeService();
    const outcome = await service.startUnverifiedSignUp('fresh@example.com');
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    await expect(service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh', password: '' })).rejects.toThrow('Choose a password');
    expect(created).toHaveLength(0);
    await service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh', password: 'pw-123456' });
    expect(created[0]).toMatchObject({ email: 'fresh@example.com', channelVerified: false, password: 'pw-123456' });
  });

  it('refuses an unverified ticket once the flag is back on', async () => {
    const { service, created } = makeService();
    const outcome = await service.startUnverifiedSignUp('fresh@example.com');
    if (outcome.status !== 'sign-up') throw new Error('expected sign-up');
    flags.verificationCodes = true;
    await expect(service.completeSignUp({ signUpTicket: outcome.signUpTicket, username: 'fresh', password: 'pw-123456' })).rejects.toThrow('expired');
    expect(created).toHaveLength(0);
  });

  it('accepts only a password as a step-up proof', async () => {
    const { service } = makeService();
    await expect(service.verifyStepUp('u1', { code: '123456' })).rejects.toThrow('password');
    await expect(service.verifyStepUp('u1', { phoneIdToken: 'tok-known' })).rejects.toThrow('password');
    await expect(service.verifyStepUp('u1', { password: 'right-password1' })).resolves.toEqual(expect.any(String));
  });

  it('changes the email without a code, behind a step-up, stored unverified', async () => {
    const { service, updates } = makeService();
    await expect(service.changeEmailUnverified('u1', 'next@example.com', 'bogus')).rejects.toMatchObject({ statusCode: 403 });
    const token = await service.verifyStepUp('u1', { password: 'right-password1' });
    await service.changeEmailUnverified('u1', 'Next@Example.com', token);
    expect(updates).toEqual([{ id: 'u1', patch: { email: 'next@example.com', emailVerifiedAt: null } }]);
  });

  it('refuses the flag-off stand-ins while the flag is on', async () => {
    flags.verificationCodes = true;
    const { service } = makeService();
    await expect(service.startUnverifiedSignUp('fresh@example.com')).rejects.toMatchObject({ statusCode: 404 });
    await expect(service.changeEmailUnverified('u1', 'next@example.com', 'x')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('SignInService — a code sign-in verifies an unverified email', () => {
  it('stamps emailVerifiedAt on the first code sign-in of an account made with the flag off', async () => {
    const { service, sender, updates } = makeService();
    await service.sendEmailCode('known@example.com', 'sign-in');
    await service.redeemSignInCode('known@example.com', sender.last().code);
    expect(updates).toEqual([{ id: 'u1', patch: { emailVerifiedAt: expect.any(Date) } }]);
  });
});
