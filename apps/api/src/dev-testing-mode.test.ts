import { describe, expect, it } from 'vitest';
import { isDevTestingMode } from './modules/auth/auth-db.service.js';

describe('Development Testing Mode — Strict Production Isolation Guard', () => {
  it('enables dev testing mode ONLY when NODE_ENV !== production AND EV8NT_DEV_TESTING_MODE === true', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevFlag = process.env.EV8NT_DEV_TESTING_MODE;
    try {
      process.env.NODE_ENV = 'development';
      process.env.EV8NT_DEV_TESTING_MODE = 'true';
      expect(isDevTestingMode()).toBe(true);

      // Default off when flag missing
      delete process.env.EV8NT_DEV_TESTING_MODE;
      expect(isDevTestingMode()).toBe(false);

      // CRITICAL SECURITY INVARIANT: Even if flag is mistakenly set to 'true' in production, MUST return false!
      process.env.NODE_ENV = 'production';
      process.env.EV8NT_DEV_TESTING_MODE = 'true';
      expect(isDevTestingMode()).toBe(false);
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
      if (prevFlag === undefined) delete process.env.EV8NT_DEV_TESTING_MODE;
      else process.env.EV8NT_DEV_TESTING_MODE = prevFlag;
    }
  });
});
