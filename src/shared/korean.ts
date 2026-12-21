/**
 * 한글 마지막 글자의 받침 유무를 판별해 자연스러운 조사를 붙여줍니다.
 * (기계적인 "와(과)", "을(를)", "이(가)" 표기를 완전히 제거)
 */
export function hasBatchim(word: string): boolean {
  const trimmed = (word ?? '').trim();
  if (!trimmed) return false;
  // 괄호나 특수문자를 제외한 마지막 글자 추출
  const cleaned = trimmed.replace(/[\s()[\]{}"'`.,!?~-]+$/g, '');
  const target = cleaned || trimmed;
  const code = target.charCodeAt(target.length - 1);
  // 한글 완성형 영역 (가 ~ 힣)
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 !== 0;
  }
  // 숫자 받침 처리 (0,1,3,6,7,8 -> 받침 있음)
  if (code >= 0x30 && code <= 0x39) {
    return '013678'.includes(target[target.length - 1]);
  }
  return false;
}

export type JosaPair = '와/과' | '은/는' | '이/가' | '을/를' | '으로/로';

export function josa(word: string, pair: JosaPair): string {
  const safe = (word ?? '').trim();
  const batchim = hasBatchim(safe);
  switch (pair) {
    case '와/과':
      return `${safe}${batchim ? '과' : '와'}`;
    case '은/는':
      return `${safe}${batchim ? '은' : '는'}`;
    case '이/가':
      return `${safe}${batchim ? '이' : '가'}`;
    case '을/를':
      return `${safe}${batchim ? '을' : '를'}`;
    case '으로/로': {
      if (!batchim) return `${safe}로`;
      const cleaned = safe.replace(/[\s()[\]{}"'`.,!?~-]+$/g, '') || safe;
      const code = cleaned.charCodeAt(cleaned.length - 1);
      // ㄹ 받침(종성 인덱스 8)은 '로'
      const isRieul = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 === 8;
      return `${safe}${isRieul ? '로' : '으로'}`;
    }
  }
}
