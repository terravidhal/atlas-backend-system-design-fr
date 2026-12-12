import http from 'k6/http';
import { check } from 'k6';

// Staged load for atlas-core, week 4. The Node runner (load/knee-runner.mjs) is
// the measurement of record on a machine without k6. This file is the k6
// equivalent: three fixed arrival rates, one after another, under two minutes.
//
// Run it under nice and with a hard timeout:
//   timeout --signal=INT --kill-after=30s 120s nice -n 19 k6 run load/knee.js
//
// It only talks to an explicitly allowed host. No production domain is in the
// default list.
const ALLOWED = (__ENV.LABO_ALLOWED_HOSTS || '127.0.0.1,localhost').split(
  ',',
);
const BASE = __ENV.BASELINE_BASE_URL || 'http://127.0.0.1:3000';

function hostOf(url) {
  return String(url)
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];
}

if (!ALLOWED.includes(hostOf(BASE))) {
  throw new Error(`Target refused by the allow list: ${hostOf(BASE)}`);
}

export const options = {
  scenarios: {
    tier_40: {
      executor: 'constant-arrival-rate',
      rate: 40,
      timeUnit: '1s',
      duration: '20s',
      preAllocatedVUs: 20,
      maxVUs: 200,
    },
    tier_80: {
      executor: 'constant-arrival-rate',
      rate: 80,
      timeUnit: '1s',
      duration: '20s',
      startTime: '22s',
      preAllocatedVUs: 20,
      maxVUs: 200,
    },
    tier_160: {
      executor: 'constant-arrival-rate',
      rate: 160,
      timeUnit: '1s',
      duration: '20s',
      startTime: '44s',
      preAllocatedVUs: 40,
      maxVUs: 300,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
  },
};

export default function () {
  const response = http.get(`${BASE}/tasks?page=1&limit=20`);

  check(response, {
    'status is 200': (result) => result.status === 200,
    'body has items': (result) => {
      try {
        return Array.isArray(result.json().items);
      } catch {
        return false;
      }
    },
  });
}
