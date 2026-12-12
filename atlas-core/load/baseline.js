import http from 'k6/http';
import { check, sleep } from 'k6';

// Short baseline for atlas-core. Duration is under two minutes on purpose:
// the machine de labo is shared with production sites.
//
// Run it under nice and with a hard timeout:
//   nice -n 19 k6 run load/baseline.js
//   timeout --signal=INT --kill-after=30s 120s nice -n 19 k6 run load/baseline.js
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
    reads: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      stages: [
        { target: 20, duration: '20s' },
        { target: 20, duration: '30s' },
        { target: 0, duration: '10s' },
      ],
      preAllocatedVUs: 20,
      maxVUs: 60,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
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

  sleep(0.5);
}
