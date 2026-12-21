import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Edit3, ExternalLink, Trash2 } from 'lucide-react';
import type { ElementKey, HistoryEntry, Pillar, SajuProfile, UserBirthInput } from '../../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../../engine/manse';
import { ElementEmblem } from './SajuIcons';
import { InteractiveTiltCard } from './InteractiveTiltCard';

interface Props {
  userInput: UserBirthInput;
  userSaju: SajuProfile;
  history: HistoryEntry[];
  plainMode: boolean;
  onEditUser: () => void;
  onClearHistory: () => void;
}

type FilterKey = 'all' | 'high' | 'tension';

export const MySajuHistoryTab: React.FC<Props> = ({
  userInput,
  userSaju,
  history,
  plainMode,
  onEditUser,
  onClearHistory,
}) => {
  const [showPillars, setShowPillars] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');

  const dayMeta = ELEMENT_META[userSaju.dayMaster.stemElement];
  const totalElements = Object.values(userSaju.elementCounts).reduce((a, b) => a + b, 0) || 1;

  const pillars: Array<{ label: string; p?: Pillar }> = [
    { label: '시주', p: userSaju.hour },
    { label: '일주(나)', p: userSaju.day },
    { label: '월주', p: userSaju.month },
    { label: '연주', p: userSaju.year },
  ];

  const favElement = useMemo(() => {
    if (history.length === 0) return null;
    const freq: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    history.forEach((h) => {
      freq[h.characterElement] += 1;
    });
    return ELEMENT_ORDER.reduce(
      (best, cur) => (freq[cur] > freq[best] ? cur : best),
      'wood' as ElementKey
    );
  }, [history]);

  const filteredHistory = useMemo(() => {
    const sorted = [...history].sort((a, b) => b.score - a.score);
    if (filter === 'high') return sorted.filter((h) => h.score >= 80);
    if (filter === 'tension') return sorted.filter((h) => h.score < 80);
    return sorted;
  }, [history, filter]);

  return (
    <div className="space-y-4">
      {/* 1. 내 관계 성향 요약 카드 (3D 틸트 & 내 오행 오로라 컬러) */}
      <InteractiveTiltCard glowColor={dayMeta.color} className="p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <div className="mb-2 h-1 w-10 rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#EADAC0]" />
            <p className="tabular-nums text-xs text-[#A19FB5]">
              {userInput.name} · {userSaju.birthLabel}
            </p>
            <h2 className="mt-0.5 text-[16px] font-bold text-white">{userSaju.archetypeTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onEditUser}
            className="flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#232230] px-2.5 py-1.5 text-xs font-medium text-[#EADAC0] hover:bg-[#2E2C3F]"
          >
            <Edit3 className="h-3 w-3" />
            정보 수정
          </button>
        </div>

        {/* 성향 키워드 태그 3개 */}
        <div className="flex flex-wrap gap-1.5">
          {userSaju.personalityTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border px-2.5 py-1 text-xs font-semibold"
              style={{
                color: dayMeta.color,
                borderColor: `${dayMeta.color}40`,
                backgroundColor: `${dayMeta.color}16`,
              }}
            >
              #{tag}
            </span>
          ))}
        </div>

        <p className="mt-3 text-[13px] leading-[1.65] text-[#D4D4D8]">{dayMeta.detailDesc}</p>

        {/* 캐릭터 궁합 매칭 가이드 (제타 탐색에 바로 도움 되는 핵심 정보) */}
        <div className="mt-3.5 space-y-2">
          <div className="rounded-xl bg-[#121214] p-3">
            <p className="text-[11px] font-semibold text-[#34D399]">편안하게 오래가는 캐릭터 유형</p>
            <p className="mt-1 text-xs leading-relaxed text-[#E4E4E7]">{userSaju.bestMatchDesc}</p>
          </div>
          <div className="rounded-xl bg-[#121214] p-3">
            <p className="text-[11px] font-semibold text-[#A78BFA]">도파민 터지는 애증·밀당 유형</p>
            <p className="mt-1 text-xs leading-relaxed text-[#E4E4E7]">
              {userSaju.dopamineMatchDesc}
            </p>
          </div>
        </div>

        {/* 한 줄 스택형 오행 분포 바 */}
        <div className="mt-4">
          <div className="mb-2 flex h-2 w-full overflow-hidden rounded-full bg-[#121214]">
            {ELEMENT_ORDER.map((el) => {
              const cnt = userSaju.elementCounts[el];
              if (cnt === 0) return null;
              return (
                <div
                  key={el}
                  style={{
                    width: `${(cnt / totalElements) * 100}%`,
                    backgroundColor: ELEMENT_META[el].color,
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
            {ELEMENT_ORDER.map((el) => (
              <span key={el} className="flex items-center gap-1 tabular-nums">
                <ElementEmblem element={el} />
                {plainMode ? ELEMENT_META[el].plainName.split(' · ')[0] : ELEMENT_META[el].ko}{' '}
                <strong className="text-white">{userSaju.elementCounts[el]}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* 4주 8자 원국 펼쳐보기 */}
        <div className="mt-3.5 border-t border-white/[0.07] pt-3">
          <button
            type="button"
            onClick={() => setShowPillars((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-medium text-[#A1A1AA] hover:text-white"
          >
            <span>사주 원국 4기둥 자세히 보기</span>
            {showPillars ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showPillars && (
            <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
              {pillars.map(({ label, p }) => (
                <div key={label} className="rounded-lg bg-[#111116] py-2.5">
                  <p className="text-[10px] text-[#848099]">{label}</p>
                  {p ? (
                    <>
                      <p className="mt-1 text-sm font-bold text-white">
                        {p.stem}
                        {p.branch}
                      </p>
                      <p className="text-[10px] text-[#A19FB5]">
                        {p.stemHanja}
                        {p.branchHanja}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-[11px] text-[#52525B]">미입력</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </InteractiveTiltCard>

      {/* 2. 수집형 캐릭터 인연 도감 */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#1A1A1E] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[13px] font-bold text-white">수집한 인연 도감 ({history.length})</h3>
            {favElement && (
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                최근 <strong className="text-white">{ELEMENT_META[favElement].plainName}</strong> 캐릭터를 자주 만났어요
              </p>
            )}
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex items-center gap-1 text-xs text-[#71717A] hover:text-[#FB7185]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              비우기
            </button>
          )}
        </div>

        {/* 필터 칩 */}
        {history.length > 0 && (
          <div className="mb-3 flex gap-1.5">
            {[
              { key: 'all' as FilterKey, label: `전체 ${history.length}` },
              {
                key: 'high' as FilterKey,
                label: `80점+ 찰떡 ${history.filter((h) => h.score >= 80).length}`,
              },
              {
                key: 'tension' as FilterKey,
                label: `밀당·애증 ${history.filter((h) => h.score < 80).length}`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  filter === tab.key
                    ? 'bg-white font-semibold text-[#121214]'
                    : 'bg-[#121214] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {filteredHistory.length === 0 ? (
          <div className="rounded-xl bg-[#121214] py-8 text-center text-xs text-[#71717A]">
            {history.length === 0
              ? '제타 캐릭터 페이지를 열면 이곳에 인연 카드가 자동으로 모입니다.'
              : '해당 조건에 맞는 캐릭터 기록이 아직 없어요.'}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredHistory.map((item, idx) => {
              const meta = ELEMENT_META[item.characterElement];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#121214] p-3 transition hover:bg-[#232328]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.characterName}
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1E] text-sm font-bold text-white">
                        {item.characterName.slice(0, 1)}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {idx === 0 && filter !== 'tension' && (
                          <span className="rounded bg-[#6728FF] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            TOP
                          </span>
                        )}
                        <p className="truncate text-[13px] font-bold text-white">
                          {item.characterName}
                        </p>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                        <ElementEmblem element={item.characterElement} />
                        <span>
                          {plainMode ? meta.plainName.split(' · ')[0] : item.characterDayLabel}
                        </span>
                        <span>·</span>
                        <span>{item.grade}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="tabular-nums text-base font-extrabold text-white">
                      {item.score}
                      <span className="ml-0.5 text-[11px] font-normal text-[#71717A]">점</span>
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1A1A1E] text-[#A1A1AA] hover:bg-[#6728FF] hover:text-white"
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
