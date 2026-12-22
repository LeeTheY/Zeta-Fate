// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { pruneOldFateKeys } from '../features/daily/FateCardDeck';
import { buildHiddenBonusPrompt, pruneOldMissionKeys } from '../features/daily/DailyFortuneTab';
import type { ElementKey } from '../../shared/types';

describe('운명의 패 및 퀘스트 열람 기록 정리', () => {
  it('오늘이 아닌 날짜의 운명의 패 기록만 지우고 다른 키는 건드리지 않는다', () => {
    localStorage.clear();
    localStorage.setItem('zeta_fate_opened_2026.12.21_a', '[]');
    localStorage.setItem('zeta_fate_opened_2026.12.22_b', '[]');
    localStorage.setItem('other', 'keep');
    pruneOldFateKeys('zeta_fate_opened_2026.12.22_a');
    expect(localStorage.getItem('zeta_fate_opened_2026.12.21_a')).toBeNull();
    expect(localStorage.getItem('zeta_fate_opened_2026.12.22_b')).toBe('[]');
    expect(localStorage.getItem('other')).toBe('keep');
  });

  it('오늘이 아닌 날짜의 퀘스트 완료 기록만 지우고 오늘 기록과 다른 키는 유지한다', () => {
    localStorage.clear();
    localStorage.setItem('zeta_fate_mission_2026.12.21_a', '["scene"]');
    localStorage.setItem('zeta_fate_mission_2026.12.22_b', '["card"]');
    localStorage.setItem('other_key', 'keep');
    pruneOldMissionKeys('zeta_fate_mission_2026.12.22_a');
    expect(localStorage.getItem('zeta_fate_mission_2026.12.21_a')).toBeNull();
    expect(localStorage.getItem('zeta_fate_mission_2026.12.22_b')).toBe('["card"]');
    expect(localStorage.getItem('other_key')).toBe('keep');
  });

  it('히든 클라이맥스 대사는 5개 오행마다 서로 다른 맞춤 문구를 반환한다', () => {
    const els: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];
    const lines = els.map((el) => buildHiddenBonusPrompt('서도혁', el));
    expect(new Set(lines).size).toBe(5);
    for (const line of lines) {
      expect(line).toContain('서도혁');
    }
  });
});
