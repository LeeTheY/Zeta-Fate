/**
 * @file 캐릭터 직접 입력 폼 (제타 웹 비로그인·DOM 개편·자작 캐릭터 분석용 최종 Fallback)
 * - 이름(필수) + 성격·설정 소개(선택) + 생일(선택)만으로 즉시 ZetaPlotContext 생성
 * - CUSTOM_PLOT_PREFIX('__custom__:')를 사용해 플롯 캐시와 인연 도감을 오염시키지 않는다
 */
import React, { useId, useState } from 'react';
import type { ParsedBirth, ZetaPlotContext } from '../../../shared/types';
import { CUSTOM_PLOT_PREFIX } from '../../../shared/history';
import { isValidSolarDate } from '../../../engine/manse';
import { parseAgeFromText, parseBirthFromText } from '../../../engine/traitMapper';

interface Props {
  initial?: ZetaPlotContext | null;
  onApply: (ctx: ZetaPlotContext) => void;
  onCancel?: () => void;
}

export const CustomCharacterForm: React.FC<Props> = ({ initial, onApply, onCancel }) => {
  const formId = useId();
  const initChar = initial?.isCustom ? initial.characters[0] : undefined;
  const [name, setName] = useState(initChar?.name ?? '');
  const [desc, setDesc] = useState(
    initChar?.description && initChar.description !== `${initChar.name}의 캐릭터 설정`
      ? initChar.description
      : ''
  );
  const [year, setYear] = useState(initChar?.parsedBirth?.year ? String(initChar.parsedBirth.year) : '');
  const [month, setMonth] = useState(initChar?.parsedBirth?.month ? String(initChar.parsedBirth.month) : '');
  const [day, setDay] = useState(initChar?.parsedBirth?.day ? String(initChar.parsedBirth.day) : '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim().slice(0, 32);
    if (!trimmedName) {
      setError('캐릭터 이름을 입력해 주세요.');
      return;
    }

    let explicitBirth: ParsedBirth | undefined;
    const hasAnyDate = Boolean(year.trim() || month.trim() || day.trim());
    if (hasAnyDate) {
      const m = Number(month);
      const d = Number(day);
      const y = year.trim() ? Number(year) : undefined;
      if (
        !month.trim() ||
        !day.trim() ||
        (y !== undefined && (!Number.isInteger(y) || y < 1900 || y > 2100)) ||
        !isValidSolarDate(y ?? 2000, m, d)
      ) {
        setError('생일을 넣으려면 올바른 월·일(연도는 1900~2100 또는 비움)을 입력해 주세요.');
        return;
      }
      explicitBirth = { ...(y !== undefined ? { year: y } : {}), month: m, day: d };
    }

    setError(null);
    const trimmedDesc = desc.trim().slice(0, 1200);
    const combined = `${trimmedName} / ${trimmedDesc}`;
    const parsedBirth = explicitBirth ?? parseBirthFromText(combined);
    const parsedAge = parseAgeFromText(combined);
    const plotId = `${CUSTOM_PLOT_PREFIX}${trimmedName}`;

    onApply({
      plotId,
      title: trimmedName,
      summary: trimmedDesc || `${trimmedName} 직접 입력 프로필`,
      url: 'https://zeta-ai.io/ko',
      pageType: 'other',
      isCustom: true,
      extractedAt: Date.now(),
      characters: [
        {
          id: `${plotId}-char-0`,
          name: trimmedName,
          description: trimmedDesc || `${trimmedName}의 캐릭터 설정`,
          ...(parsedBirth ? { parsedBirth } : {}),
          ...(parsedAge ? { parsedAge } : {}),
        },
      ],
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
      <div>
        <label htmlFor="custom-char-name" className="mb-1 block text-micro font-medium text-fg-3">
          캐릭터 이름 <span className="text-primary-soft">*</span>
        </label>
        <input
          id="custom-char-name"
          type="text"
          maxLength={32}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="예: 백하진"
          className="field px-2.5 py-1.5 text-xs"
        />
      </div>

      <div>
        <label htmlFor="custom-char-desc" className="mb-1 block text-micro font-medium text-fg-3">
          성격·세계관 소개 (선택 · 생일이 없어도 키워드로 분석해요)
        </label>
        <textarea
          id="custom-char-desc"
          rows={2}
          maxLength={1200}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="예: 27세 / 냉철한 북부 대공이지만 내 사람에겐 다정하고 집착하는 순애"
          className="field resize-y px-2.5 py-1.5 text-xs leading-relaxed"
        />
      </div>

      <div>
        <span className="mb-1 block text-micro font-medium text-fg-3">
          양력 생일 (선택 · 모르면 비워 두세요)
        </span>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor={`${formId}-year`} className="sr-only">
              출생 연도(선택)
            </label>
            <input
              id={`${formId}-year`}
              type="number"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="연도(선택)"
              className="field px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-month`} className="sr-only">
              출생 월
            </label>
            <input
              id={`${formId}-month`}
              type="number"
              inputMode="numeric"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              placeholder="월 (1~12)"
              className="field px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-day`} className="sr-only">
              출생 일
            </label>
            <input
              id={`${formId}-day`}
              type="number"
              inputMode="numeric"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              placeholder="일 (1~31)"
              className="field px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-0.5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg"
          >
            닫기
          </button>
        )}
        <button
          type="submit"
          className="flex-1 rounded-lg bg-primary py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          이 캐릭터로 분석하기
        </button>
      </div>
    </form>
  );
};
