import { BASE_URL_COURTE, construireUrlCourte } from './url-courte.js';

describe('url courte', () => {
  it('construit l’URL publique à partir du code', () => {
    expect(construireUrlCourte('abcd1234')).toBe(
      `${BASE_URL_COURTE}/abcd1234`,
    );
    expect(BASE_URL_COURTE).toBe('https://sho.rt');
  });
});
