import { ROLES, estRole } from './role.js';

describe('rôles', () => {
  it('accepte seulement les deux rôles connus', () => {
    expect(ROLES).toEqual(['utilisateur', 'admin']);
    expect(estRole('utilisateur')).toBe(true);
    expect(estRole('admin')).toBe(true);
  });

  it('refuse une valeur inconnue ou non textuelle', () => {
    expect(estRole('moderateur')).toBe(false);
    expect(estRole('')).toBe(false);
    expect(estRole(42)).toBe(false);
    expect(estRole(null)).toBe(false);
  });
});
