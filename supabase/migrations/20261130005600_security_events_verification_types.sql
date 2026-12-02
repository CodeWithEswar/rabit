alter table private.security_events
  drop constraint if exists security_events_type_check;

alter table private.security_events
  add constraint security_events_type_check check (
    event_type in (
      'account.created',
      'session.established',
      'auth.signin',
      'auth.signout',
      'onboarding.completed',
      'mfa.enrolled',
      'mfa.verified',
      'mfa.challenge_failed',
      'mfa.unenrolled',
      'verification.completed',
      'verification.grant_consumed',
      'verification.expired',
      'session.revoked_others',
      'session.revoked_all',
      'recovery.initiated',
      'recovery.completed',
      'account.deletion_requested',
      'account.deleted'
    )
  );
