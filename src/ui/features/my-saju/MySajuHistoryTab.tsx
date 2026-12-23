/**
 * @file [탭 3] 내 사주·도감 화면
 * - 내 관계 성향 요약 카드(해시태그 · 오행 분포 바 · 지장간/신강·신약 4기둥 원국)
 * - 수집한 인연 도감(전체/80점+/밀당 필터 · 점수순/최근순 정렬 · 개별/전체 삭제)
 */
import React, { useMemo, useState } from 'react';
import { ChevronDown, Crown, Edit3, ExternalLink, Trash2, X } from 'lucide-react';
import { formatLunar } from '../../../engine/lunar';
import type { ElementKey, HistoryEntry, Pillar, SajuProfile, UserBirthInput } from '../../../shared/types';
import { ELEMENT_META, ELEMENT_ORDER } from '../../../engine/manse';
import { isTensionGrade, sortHistory, type HistorySort } from '../../../shared/history';
import { birthKey } from '../../../shared/birthValidation';
import { ElementEmblem } from '../../components/SajuIcons';
import { SpotlightCard } from '../../components/SpotlightCard';
import { CharacterAvatar, Collapse, Panel, Segmented, SectionTitle } from '../../components/ui';

interface Props {
  userInput: UserBirthInput;
  userSaju: SajuProfile;
  history: HistoryEntry[];
  plainMode: boolean;
  onEditUser: () => void;
  onClearHistory: () => void;
  onRemoveEntry: (entry: HistoryEntry) => void;
}

type FilterKey = 'all' | 'high' | 'tension';

export const MySajuHistoryTab: React.FC<Props> = ({
  userInput,
  userSaju,
  history,
  plainMode,
  onEditUser,
  onClearHistory,
  onRemoveEntry,
}) => {
  const [showPillars, setShowPillars] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<HistorySort>('score');
  const [confirmClear, setConfirmClear] = useState(false);
  // 개별 삭제 확인 중인 항목 (한 번에 하나만)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  // #region 내 사주 요약 & 인연 도감 필터·정렬 계산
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
    return ELEMENT_ORDER.reduce((best, cur) => (freq[cur] > freq[best] ? cur : best), 'wood' as ElementKey);
  }, [history]);

  // 생일을 바꾸기 전에 계산한 점수는 지금 점수와 나란히 비교할 수 없다
  const selfKey = birthKey(userInput);
  const isOutdated = (h: HistoryEntry) => h.selfKey !== undefined && h.selfKey !== selfKey;
  const current = history.filter((h) => !isOutdated(h));
  const topScore = Math.max(0, ...current.map((h) => h.score));

  const high = current.filter((h) => h.score >= 80);
  const tension = current.filter((h) => isTensionGrade(h.grade));
  const filteredHistory =
    filter === 'high'
      ? sortHistory(high, sort)
      : filter === 'tension'
      ? sortHistory(tension, sort)
      : sort === 'score'
      ? [...sortHistory(current, sort), ...sortHistory(history.filter(isOutdated), sort)]
      : sortHistory(history, sort);
  // #endregion

  return (
    <div className="space-y-4">
      {/* 1. 내 관계 성향 요약 */}
      <SpotlightCard glowColor={dayMeta.color} className="p-4" aria-labelledby="my-title">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="tabular-nums text-xs text-fg-3">
              {userInput.name} · {userSaju.birthLabel}
              {userInput.lunar && ` · ${formatLunar(userInput.lunar)}`}
            </p>
            <h2 id="my-title" className="mt-0.5 text-title font-bold text-fg">
              {userSaju.archetypeTitle}
            </h2>
            {userSaju.solarTermNotice && (
              <p className="mt-1 text-xs text-warning">
                {userSaju.solarTermNotice}{' '}
                <button type="button" onClick={onEditUser} className="font-semibold underline underline-offset-2 hover:text-fg">
                  시간 입력
                </button>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onEditUser}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-line-strong bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-champagne transition-colors hover:bg-surface-3"
          >
            <Edit3 className="h-3 w-3" aria-hidden="true" />
            정보 수정
          </button>
        </div>

        <ul className="flex flex-wrap gap-1.5" aria-label="성향 키워드">
          {userSaju.personalityTags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border px-2.5 py-1 text-xs font-semibold"
              style={{
                color: dayMeta.color,
                borderColor: `${dayMeta.color}40`,
                backgroundColor: `${dayMeta.color}16`,
              }}
            >
              #{tag}
            </li>
          ))}
        </ul>

        <p className="mt-3 text-body text-fg-2">{dayMeta.detailDesc}</p>

        <div className="mt-3.5 space-y-2">
          <div className="rounded-xl bg-success/[0.07] p-3">
            <p className="text-xs font-semibold text-success">편안하게 오래가는 캐릭터 유형</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">{userSaju.bestMatchDesc}</p>
          </div>
          <div className="rounded-xl bg-primary/10 p-3">
            <p className="text-xs font-semibold text-primary-soft">도파민 터지는 애증·밀당 유형</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">{userSaju.dopamineMatchDesc}</p>
          </div>
        </div>

        {/* 오행 분포 스택 바 */}
        <div className="mt-4">
          <div
            className="mb-2 flex h-2 w-full overflow-hidden rounded-full bg-well"
            role="img"
            aria-label={`오행 분포: ${ELEMENT_ORDER.map((el) => `${ELEMENT_META[el].ko} ${userSaju.elementCounts[el]}`).join(', ')}`}
          >
            {ELEMENT_ORDER.map((el, i) => {
              const cnt = userSaju.elementCounts[el];
              if (cnt === 0) return null;
              return (
                <div
                  key={el}
                  className="origin-left animate-bar"
                  style={{
                    width: `${(cnt / totalElements) * 100}%`,
                    backgroundColor: ELEMENT_META[el].color,
                    animationDelay: `${i * 60}ms`,
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-3" aria-hidden="true">
            {ELEMENT_ORDER.map((el) => (
              <span key={el} className="flex items-center gap-1 tabular-nums">
                <ElementEmblem element={el} />
                {plainMode ? ELEMENT_META[el].plainName.split(' · ')[0] : ELEMENT_META[el].ko}{' '}
                <strong className="text-fg">{userSaju.elementCounts[el]}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* 4주 8자 원국 */}
        <div className="mt-3.5 border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setShowPillars((v) => !v)}
            aria-expanded={showPillars}
            aria-controls="my-pillars"
            className="flex w-full items-center justify-between text-xs font-medium text-fg-3 transition-colors hover:text-fg"
          >
            <span>사주 원국 4기둥 자세히 보기</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-300 ${showPillars ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <Collapse open={showPillars} id="my-pillars">
            <div className="grid grid-cols-4 gap-1.5 pt-2.5 text-center">
              {pillars.map(({ label, p }) => (
                <div
                  key={label}
                  className={`rounded-lg px-1 py-2.5 ${label === '일주(나)' ? 'bg-surface-2 ring-1 ring-primary/40' : 'bg-well'}`}
                >
                  <p className="text-micro text-fg-4">{label}</p>
                  {p ? (
                    <>
                      <p className="mt-1 text-micro font-medium text-primary-soft">
                        {label === '일주(나)' ? '일간' : (p.tenGod?.name ?? '')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-fg">
                        {p.stem}
                        {p.branch}
                      </p>
                      <p className="text-micro text-fg-3">
                        {p.stemHanja}
                        {p.branchHanja}
                      </p>
                      {p.branchTenGod && (
                        <p className="mt-1 text-micro text-fg-3">{p.branchTenGod.name}</p>
                      )}
                      {p.hiddenStems && p.hiddenStems.length > 0 && (
                        <p className="mt-0.5 text-[10px] text-fg-4" title="지장간(여기·중기·본기)">
                          {p.hiddenStems.join('·')}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="mt-3 text-micro text-fg-4">시간 미입력</p>
                  )}
                </div>
              ))}
            </div>
            {userSaju.strength && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-well px-3 py-2 text-xs">
                <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-micro font-bold text-primary-soft">
                  {userSaju.strength.label}
                  {userSaju.strength.seasonSupport ? ' · 득령' : ''}
                </span>
                <p className="leading-relaxed text-fg-3">{userSaju.strength.summary}</p>
              </div>
            )}
          </Collapse>
        </div>
      </SpotlightCard>

      {/* 2. 수집형 인연 도감 */}
      <Panel aria-labelledby="dex-title">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <SectionTitle id="dex-title" tabIndex={-1}>
              수집한 인연 도감 <span className="tabular-nums text-fg-3">({history.length})</span>
            </SectionTitle>
            {favElement && (
              <p className="mt-0.5 text-xs text-fg-3">
                요즘 <strong className="text-fg">{ELEMENT_META[favElement].plainName}</strong> 캐릭터를 자주 만났어요
              </p>
            )}
          </div>
          {history.length > 0 &&
            (confirmClear ? (
              <div className="flex shrink-0 items-center gap-1" role="group" aria-label="도감 비우기 확인">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-danger/15 px-2.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/25"
                >
                  {history.length}개 모두 삭제
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg px-2 py-1.5 text-xs text-fg-3 transition-colors hover:text-fg"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-fg-4 transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                비우기
              </button>
            ))}
        </div>

        {history.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5" role="group" aria-label="도감 필터">
              {[
                { key: 'all' as FilterKey, label: '전체', count: history.length },
                { key: 'high' as FilterKey, label: '80점+ 찰떡', count: high.length },
                { key: 'tension' as FilterKey, label: '밀당·애증', count: tension.length },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === tab.key ? 'bg-fg font-semibold text-ink' : 'bg-well text-fg-3 hover:text-fg'
                  }`}
                >
                  {tab.label} <span className="tabular-nums opacity-70">{tab.count}</span>
                </button>
              ))}
            </div>
            <Segmented
              label="정렬"
              size="sm"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'score', label: '점수순' },
                { value: 'recent', label: '최근순' },
              ]}
            />
          </div>
        )}

        {filteredHistory.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong px-3 py-8 text-center text-xs text-fg-3">
            {history.length === 0
              ? '제타 캐릭터 페이지를 열면 이곳에 인연 카드가 자동으로 모여요.'
              : '이 조건에 맞는 캐릭터 기록이 아직 없어요.'}
          </div>
        ) : (
          <ul className="space-y-2">
            {filteredHistory.map((item) => {
              const meta = ELEMENT_META[item.characterElement];
              const outdated = isOutdated(item);
              const isTop = !outdated && item.score === topScore && topScore > 0;
              return (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-well p-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex min-w-0 flex-[1_1_9rem] items-center gap-3">
                    <CharacterAvatar name={item.characterName} imageUrl={item.imageUrl} element={item.characterElement} />
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                        {isTop && (
                          <span className="flex shrink-0 items-center gap-0.5 rounded bg-champagne/15 px-1.5 py-0.5 text-micro font-bold text-champagne">
                            <Crown className="h-3 w-3" aria-hidden="true" />
                            최고 궁합
                          </span>
                        )}
                        <p className="max-w-full truncate text-body font-bold text-fg">{item.characterName}</p>
                      </div>
                      {outdated && <p className="mt-0.5 text-micro text-warning">이전 생일 기준 · 다시 열면 갱신돼요</p>}
                      <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-fg-3">
                        <ElementEmblem element={item.characterElement} />
                        <span className="shrink-0">{plainMode ? meta.plainName.split(' · ')[0] : item.characterDayLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate" title={item.grade}>{item.grade}</span>
                      </p>
                    </div>
                  </div>

                  {pendingDelete === item.key ? (
                    <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`${item.characterName} 삭제 확인`}>
                      <button
                        type="button"
                        autoFocus
                        onClick={() => {
                          setPendingDelete(null);
                          onRemoveEntry(item);
                          document.getElementById('dex-title')?.focus();
                        }}
                        className="rounded-lg bg-danger/15 px-2.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/25"
                      >
                        삭제
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDelete(null);
                          setTimeout(() => document.getElementById(`del-${item.key}`)?.focus());
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-3 transition-colors hover:text-fg"
                        aria-label="삭제 취소"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                  <div className="ml-auto flex shrink-0 items-center gap-1.5">
                    <span className="mr-1 tabular-nums text-title font-extrabold text-fg">
                      {item.score}
                      <span className="ml-0.5 text-micro font-normal text-fg-4">점</span>
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-fg-3 transition-colors hover:bg-primary hover:text-white"
                      title="제타에서 열기"
                      aria-label={`${item.characterName} 제타에서 열기`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      id={`del-${item.key}`}
                      onClick={() => setPendingDelete(item.key)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-fg-4 transition-colors hover:bg-danger/15 hover:text-danger"
                      title="도감에서 삭제"
                      aria-label={`${item.characterName} 도감에서 삭제`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
};
