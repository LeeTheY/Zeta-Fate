import React, { useState } from 'react';
import { BookHeart, Edit3, ExternalLink, Trash2 } from 'lucide-react';
import type { ElementKey, HistoryEntry, Pillar, SajuProfile, UserBirthInput } from '../../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../../engine/manse';
import { ElementEmblem } from './SajuIcons';

interface Props {
  userInput: UserBirthInput;
  userSaju: SajuProfile;
  history: HistoryEntry[];
  onEditUser: () => void;
  onClearHistory: () => void;
}

export const MySajuHistoryTab: React.FC<Props> = ({
  userInput,
  userSaju,
  history,
  onEditUser,
  onClearHistory,
}) => {
  const [selectedPillarKey, setSelectedPillarKey] = useState<'hour' | 'day' | 'month' | 'year'>('day');

  const totalElements = Object.values(userSaju.elementCounts).reduce((a, b) => a + b, 0) || 1;
  const pillars: Array<{ key: 'hour' | 'day' | 'month' | 'year'; label: string; p?: Pillar }> = [
    { key: 'hour', label: '시주', p: userSaju.hour },
    { key: 'day', label: '일주 (나)', p: userSaju.day },
    { key: 'month', label: '월주', p: userSaju.month },
    { key: 'year', label: '연주', p: userSaju.year },
  ];

  const activePillar =
    pillars.find((item) => item.key === selectedPillarKey)?.p ?? userSaju.day;

  const favElement = (() => {
    if (history.length === 0) return null;
    const freq: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    history.forEach((h) => {
      freq[h.characterElement] += 1;
    });
    return ELEMENT_ORDER.reduce(
      (best, cur) => (freq[cur] > freq[best] ? cur : best),
      'wood' as ElementKey
    );
  })();

  const sortedHistory = [...history].sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-4">
      {/* 포스텔러 스타일 4주 8자 인터랙티브 매트릭스 */}
      <section className="rounded-xl bg-[#212122] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">{userInput.name}님의 사주 원국</h3>
            <p className="tabular-nums text-[11px] text-white/55">{userSaju.birthLabel}</p>
          </div>
          <button
            type="button"
            onClick={onEditUser}
            className="flex items-center gap-1 rounded-md border border-white/15 bg-[#151516] px-2.5 py-1 text-[11px] text-white/80 hover:border-[#6728ff]"
          >
            <Edit3 className="h-3 w-3" />
            수정
          </button>
        </div>

        {/* 4기둥 클릭 가능 카드 */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {pillars.map(({ key, label, p }) => {
            const stemMeta = p ? ELEMENT_META[p.stemElement] : null;
            const branchMeta = p ? ELEMENT_META[p.branchElement] : null;
            const isSelected = selectedPillarKey === key && Boolean(p);
            return (
              <button
                key={key}
                type="button"
                disabled={!p}
                onClick={() => p && setSelectedPillarKey(key)}
                className={`rounded-lg border px-1.5 py-2 transition ${
                  isSelected
                    ? 'border-[#6728ff] bg-[#6728ff]/15'
                    : 'border-transparent bg-[#151516] hover:border-white/15 disabled:opacity-50'
                }`}
              >
                <p className="text-[10px] text-white/45">{label}</p>
                {p && stemMeta && branchMeta ? (
                  <>
                    <p className="mt-1 text-[9px] font-medium text-[#c4b5fd]">
                      {key === 'day' ? '일간' : p.tenGod?.name ?? ''}
                    </p>
                    <p className={`mt-0.5 text-base font-bold leading-tight ${stemMeta.textClass}`}>
                      {p.stemHanja}
                    </p>
                    <p className={`text-base font-bold leading-tight ${branchMeta.textClass}`}>
                      {p.branchHanja}
                    </p>
                    <p className="mt-1 text-[10px] text-white/60">
                      {p.stem}
                      {p.branch}
                    </p>
                  </>
                ) : (
                  <p className="py-5 text-[11px] text-white/30">미입력</p>
                )}
              </button>
            );
          })}
        </div>

        {/* 선택된 기둥 인터랙티브 십신 해설 */}
        <div className="mt-3 rounded-lg bg-[#151516] p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">
              {activePillar.label} · {activePillar.animal} 기운
            </span>
            <span className="text-[11px] font-semibold text-[#e5c158]">
              {selectedPillarKey === 'day'
                ? '나를 대표하는 일간'
                : `${activePillar.tenGod?.name ?? ''}(${activePillar.tenGod?.hanja ?? ''})`}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-white/70">
            {selectedPillarKey === 'day'
              ? userSaju.summary
              : `${activePillar.tenGod?.roleTitle}: ${activePillar.tenGod?.shortDesc}.`}
          </p>
        </div>

        {/* 오행 분포 */}
        <div className="mt-3.5 space-y-2">
          {ELEMENT_ORDER.map((el) => {
            const meta = ELEMENT_META[el];
            const count = userSaju.elementCounts[el];
            const pct = Math.round((count / totalElements) * 100);
            return (
              <div key={el} className="flex items-center gap-2 text-[11px]">
                <ElementEmblem element={el} className="h-3.5 w-3.5 shrink-0" />
                <span className={`w-10 font-semibold ${meta.textClass}`}>
                  {meta.ko}({meta.hanja})
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#151516]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: meta.color }}
                  />
                </div>
                <span className="w-8 tabular-nums text-right text-white/55">{count}개</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 내 궁합 도감 */}
      <section className="rounded-xl bg-[#212122] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#c4b5fd]">
            <BookHeart className="h-3.5 w-3.5" />
            내 사주 궁합 도감 ({history.length})
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex items-center gap-1 text-[11px] text-white/45 hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" />
              초기화
            </button>
          )}
        </div>

        {favElement && (
          <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#6728ff]/15 px-3 py-2 text-xs text-white/85">
            <ElementEmblem element={favElement} className="h-4 w-4 shrink-0" />
            <span>
              주로{' '}
              <strong className={ELEMENT_META[favElement].textClass}>
                {ELEMENT_META[favElement].ko}({ELEMENT_META[favElement].hanja})
              </strong>{' '}
              기운({ELEMENT_META[favElement].trait.split('·').slice(0, 2).join('·')}) 캐릭터에 끌려요.
            </span>
          </div>
        )}

        {sortedHistory.length === 0 ? (
          <p className="py-6 text-center text-xs text-white/45">
            아직 기록된 캐릭터가 없어요. 제타 캐릭터 페이지를 방문하면 자동으로 도감에 쌓입니다.
          </p>
        ) : (
          <div className="space-y-2">
            {sortedHistory.map((item, idx) => {
              const meta = ELEMENT_META[item.characterElement];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-lg bg-[#151516] px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="tabular-nums text-xs font-bold text-white/45">{idx + 1}</span>
                    <ElementEmblem element={item.characterElement} className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {item.characterName}
                      </p>
                      <p className="text-[10px] text-white/50">
                        <span className={meta.textClass}>{item.characterDayLabel}</span> · {item.grade}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-xs font-bold text-[#e5c158]">
                      {item.score}점
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-white/45 hover:text-[#a78bfa]"
                      title="제타에서 열기"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
