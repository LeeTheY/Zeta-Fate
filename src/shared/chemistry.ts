/**
 * 케미 온도(°) 구간. 엔진이 내는 값은 대략 63~98° 범위다.
 * 색은 차가움→따뜻함→뜨거움 순으로 info → warning → danger 토큰을 쓴다.
 * hex는 Canvas(PDF 리포트)처럼 CSS 변수를 못 쓰는 곳용이다.
 */
export type ChemistryTone = {
  label: string;
  /** CSS 색 (테마 토큰 변수) */
  color: string;
  /** 같은 색의 hex (인쇄용으로 조금 진하게) */
  hex: string;
};

export function chemistryTone(temp: number): ChemistryTone {
  if (temp >= 90) return { label: '불타는 중', color: 'var(--color-danger)', hex: '#F43F5E' };
  if (temp >= 80) return { label: '뜨거움', color: 'var(--color-el-fire-warm)', hex: '#F97316' };
  if (temp >= 70) return { label: '따뜻함', color: 'var(--color-warning)', hex: '#F59E0B' };
  return { label: '미지근', color: 'var(--color-info)', hex: '#0EA5E9' };
}
