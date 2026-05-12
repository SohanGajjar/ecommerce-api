import { randomBytes } from 'node:crypto';

import type { AppEnv } from '../../config/env.js';
import type { MemoryStore } from '../../store/memory-store.js';
import { BASE_DISCOUNT_CODES } from './discounts.js';

const DYNAMIC_CODES_KEY = 'discount:dynamic:v1';
const MILESTONE_ORDERS_KEY = 'discount:nth-milestone-counts:v1';
const ISSUED_LOG_KEY = 'discount:nth-issued-log:v1';

export interface IssuedNthCoupon {
  code: string;
  percentOff: number;
  atOrderNumber: number;
  createdAtIso: string;
}

export interface RewardCoupon {
  code: string;
  percentOff: number;
}

export type NthCouponOutcome =
  | { type: 'issued'; coupon: RewardCoupon }
  | { type: 'not_eligible' }
  | { type: 'already_issued'; coupon: RewardCoupon };

function readDynamicRecord(store: MemoryStore): Record<string, number> {
  return (store.get(DYNAMIC_CODES_KEY) as Record<string, number> | undefined) ?? {};
}

function writeDynamicRecord(store: MemoryStore, rec: Record<string, number>): void {
  store.set(DYNAMIC_CODES_KEY, rec);
}

export function getDynamicDiscountMap(store: MemoryStore): Map<string, number> {
  return new Map(Object.entries(readDynamicRecord(store)));
}

export function readMilestones(store: MemoryStore): number[] {
  return (store.get(MILESTONE_ORDERS_KEY) as number[] | undefined) ?? [];
}

export function readIssuedLog(store: MemoryStore): IssuedNthCoupon[] {
  return (store.get(ISSUED_LOG_KEY) as IssuedNthCoupon[] | undefined) ?? [];
}

function reservedCodes(store: MemoryStore): Set<string> {
  const taken = new Set(BASE_DISCOUNT_CODES.keys());
  for (const key of Object.keys(readDynamicRecord(store))) {
    taken.add(key);
  }
  return taken;
}

function mintCode(store: MemoryStore): string {
  const taken = reservedCodes(store);
  for (let i = 0; i < 64; i++) {
    const code = `NTH-${randomBytes(4).toString('hex').toUpperCase()}`;
    if (!taken.has(code)) {
      return code;
    }
  }
  throw new Error('exhausted discount code attempts');
}

type NthEnv = Pick<AppEnv, 'DISCOUNT_EVERY_N_ORDERS' | 'DISCOUNT_NTH_PERCENT_OFF'>;

// mint on orderCount % N === 0. Issued log wins if json snapshot gets weird.
export function resolveNthOrderCoupon(store: MemoryStore, env: NthEnv, orderCount: number): NthCouponOutcome {
  const n = env.DISCOUNT_EVERY_N_ORDERS;
  const pct = env.DISCOUNT_NTH_PERCENT_OFF;

  if (orderCount < 1 || orderCount % n !== 0) {
    return { type: 'not_eligible' };
  }

  const existing = readIssuedLog(store).find((r) => r.atOrderNumber === orderCount);
  if (existing) {
    return { type: 'already_issued', coupon: { code: existing.code, percentOff: existing.percentOff } };
  }

  let milestones = readMilestones(store);
  if (milestones.includes(orderCount)) {
    store.set(
      MILESTONE_ORDERS_KEY,
      milestones.filter((m) => m !== orderCount),
    );
    milestones = readMilestones(store);
  }

  const code = mintCode(store);
  const dyn = readDynamicRecord(store);
  dyn[code] = pct;
  writeDynamicRecord(store, dyn);

  const log = readIssuedLog(store);
  const entry: IssuedNthCoupon = {
    code,
    percentOff: pct,
    atOrderNumber: orderCount,
    createdAtIso: new Date().toISOString(),
  };
  log.push(entry);
  store.set(ISSUED_LOG_KEY, log);
  store.set(MILESTONE_ORDERS_KEY, [...milestones, orderCount]);

  return { type: 'issued', coupon: { code, percentOff: pct } };
}
