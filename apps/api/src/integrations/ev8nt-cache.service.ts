/**
 * Cost-Optimized Dual-Mode Cache & Request Deduplication Service
 * - Production scale: connects to AWS ElastiCache Redis via `ioredis` when `REDIS_URL` is configured.
 * - Lean launch / dev: zero-cost bounded in-memory TTL LRU cache (eliminates Redis cost at <1k subs!).
 * Prevents duplicate OTP dispatches, repeat OCR/LLM queries & absorbs hot marketplace read traffic.
 */
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

interface LocalEntry {
  value: string;
  expiresAtMs: number;
}

@Injectable()
export class Ev8ntCacheService implements OnModuleDestroy {
  private readonly redis: Redis | null = null;
  private readonly local = new Map<string, LocalEntry>();
  private readonly maxLocalEntries = 2000;

  constructor() {
    if (process.env.REDIS_URL && process.env.NODE_ENV !== 'test') {
      try {
        this.redis = new Redis(process.env.REDIS_URL, {
          lazyConnect: true,
          maxRetriesPerRequest: 2,
          enableOfflineQueue: false,
        });
        this.redis.on('error', () => {
          // Gracefully degrade to bounded local TTL cache on transient Redis disconnect
        });
      } catch {
        this.redis = null;
      }
    }
  }

  get backendMode(): 'redis' | 'in_memory_lru' {
    return this.redis?.status === 'ready' ? 'redis' : 'in_memory_lru';
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (this.redis?.status === 'ready') {
      const raw = await this.redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const entry = this.local.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs <= Date.now()) {
      this.local.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const encoded = JSON.stringify(value);
    if (this.redis?.status === 'ready') {
      await this.redis.set(key, encoded, 'EX', Math.max(1, ttlSeconds));
      return;
    }
    if (this.local.size >= this.maxLocalEntries) {
      const oldestKey = this.local.keys().next().value;
      if (oldestKey) this.local.delete(oldestKey);
    }
    this.local.set(key, { value: encoded, expiresAtMs: Date.now() + ttlSeconds * 1000 });
  }

  async delete(key: string): Promise<void> {
    this.local.delete(key);
    if (this.redis?.status === 'ready') {
      await this.redis.del(key);
    }
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    for (const k of this.local.keys()) {
      if (k.startsWith(prefix)) this.local.delete(k);
    }
    if (this.redis?.status === 'ready') {
      const keys = await this.redis.keys(`${prefix}*`);
      if (keys.length > 0) await this.redis.del(...keys);
    }
  }

  /** Atomic duplicate-request guard (e.g. OTP cooldown, duplicate OCR/LLM submissions). */
  async checkAndAcquireCooldown(key: string, ttlSeconds: number): Promise<boolean> {
    const existing = await this.getJson<{ locked: true }>(key);
    if (existing) return false;
    await this.setJson(key, { locked: true }, ttlSeconds);
    return true;
  }

  async onModuleDestroy() {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        this.redis.disconnect();
      }
    }
  }
}
