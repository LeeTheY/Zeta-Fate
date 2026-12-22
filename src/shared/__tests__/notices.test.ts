// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { NOTICE_SECTIONS, REPORT_NOTICE, SHORT_NOTICE } from '../notices';
import { clearAllSavedData } from '../storage';

describe('유의사항 문구', () => {
  it('필수 항목(결과의 성격·개인정보·권한·비공식)을 모두 담는다', () => {
    const ids = NOTICE_SECTIONS.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['nature', 'privacy', 'permission', 'service']));
    const all = NOTICE_SECTIONS.flatMap((s) => s.items).join(' ');
    expect(all).toContain('중요한 결정');
    // 기기 간 동기화를 쓰므로 '외부로 안 보냄'이 아니라 '제작자에게 안 보냄'과 동기화 사실을 함께 밝혀야 한다
    expect(all).toContain('제작자에게 보내지 않고');
    expect(all).toContain('다른 기기');
    expect(all).toContain('비공식');
    expect(SHORT_NOTICE.footer).toContain('중요한 결정');
  });

  it('PDF 요약 유의사항은 번호 기호(①~⑥) 안에 들어간다', () => {
    expect(REPORT_NOTICE.length).toBeGreaterThan(0);
    expect(REPORT_NOTICE.length).toBeLessThanOrEqual(6);
  });
});

describe('clearAllSavedData (확장 저장소가 없는 미리보기)', () => {
  it('이 앱의 키와 운명의 패 기록만 지우고 다른 키는 남긴다', async () => {
    localStorage.setItem('zeta_saju_user_birth', '{}');
    localStorage.setItem('zeta_saju_h:p::a', '{}');
    localStorage.setItem('zeta_fate_opened_2026.12.22_x', '[]');
    localStorage.setItem('other_app_key', 'keep');
    await clearAllSavedData();
    expect(localStorage.getItem('zeta_saju_user_birth')).toBeNull();
    expect(localStorage.getItem('zeta_saju_h:p::a')).toBeNull();
    expect(localStorage.getItem('zeta_fate_opened_2026.12.22_x')).toBeNull();
    expect(localStorage.getItem('other_app_key')).toBe('keep');
  });
});

describe('유의사항: 동갑 기준·일운 설명', () => {
  it('나이 없는 캐릭터는 나와 동갑으로 계산한다는 점과 오늘의 운세 계산 방식을 밝힌다', () => {
    const character = NOTICE_SECTIONS.find((s) => s.id === 'character')!.items.join(' ');
    expect(character).toContain('동갑');
    expect(character).not.toContain('25세');
    const nature = NOTICE_SECTIONS.find((s) => s.id === 'nature')!.items.join(' ');
    expect(nature).toContain('일진');
    expect(nature).toContain('운명의 패');
  });
});
