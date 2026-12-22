// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { pruneOldFateKeys } from '../components/FateCardDeck';

describe('운명의 패 열람 기록 정리', () => {
  it('오늘이 아닌 날짜의 기록만 지우고 다른 키는 건드리지 않는다', () => {
    localStorage.clear();
    localStorage.setItem('zeta_fate_opened_2026.12.21_a', '[]');
    localStorage.setItem('zeta_fate_opened_2026.12.22_b', '[]');
    localStorage.setItem('other', 'keep');
    pruneOldFateKeys('zeta_fate_opened_2026.12.22_a');
    expect(localStorage.getItem('zeta_fate_opened_2026.12.21_a')).toBeNull();
    expect(localStorage.getItem('zeta_fate_opened_2026.12.22_b')).toBe('[]');
    expect(localStorage.getItem('other')).toBe('keep');
  });
});
