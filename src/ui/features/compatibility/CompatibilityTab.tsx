/**
 * @file [탭 1] 궁합 분석 화면
 * - 다인 플롯 순위 칩 / 캐릭터끼리(A × B) 궁합 비교 스위처
 * - 메인 궁합 요약 카드(점수 이유 드로어 · 4대 세부 지표 · 추천 한마디 복사 · PDF/PNG 저장)
 * - 대화 태도 시뮬레이터(ReactionSimulatorCard) · 실시간 대화 코칭(ChatCoachCard) · 오행 오각형 · 관계 Q&A
 */
import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Info,
  Loader2,
  MessageCircleHeart,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  CompatibilityResult,
  DailyFortuneResult,
  ExtractedCharacter,
  SajuProfile,
} from '../../../shared/types';
import { ELEMENT_META } from '../../../engine/manse';
import { evaluateCompatibility } from '../../../engine/compatibility';
import { APPROACH_OPTIONS, simulateCharacterReaction } from '../../../engine/reactionSimulator';
import { useCountUp } from '../../hooks';
import { ElementEmblem } from '../../components/SajuIcons';
import { SpotlightCard } from '../../components/SpotlightCard';
import { FiveElementsPentagon } from './FiveElementsPentagon';
import { ReactionSimulatorCard } from './ReactionSimulatorCard';
import { ChatCoachCard, type CoachSession } from './ChatCoachCard';
import { CharacterAvatar, Collapse, CopyButton, Panel, Segmented, SectionTitle } from '../../components/ui';
import { useToast } from '../../components/Toast';

export interface RankedCharacterItem {
  character: ExtractedCharacter;
  saju: SajuProfile;
  compatibility: CompatibilityResult;
  /** 동점을 같은 순위로 묶은 순위 (1, 1, 3 …) */
  rank: number;
}

interface Props {
  userName: string;
  userSaju: SajuProfile;
  selected: RankedCharacterItem;
  rankedList: RankedCharacterItem[];
  daily?: DailyFortuneResult | null;
  plainMode: boolean;
  onSelectCharacter: (charId: string) => void;
  /** 생일 없이 추정한 캐릭터에서 "생일 입력"을 누르면 운세 탭 입력칸으로 보낸다 */
  onRequestBirthInput?: () => void;
  /** 이 캐릭터를 인식한 페이지 주소 (다른 채팅방의 대화를 가져오지 않도록 비교) */
  contextUrl: string;
  coachSession: { current: CoachSession | null };
}

const SOURCE_LABEL: Record<SajuProfile['source'], string> = {
  profile_birth: '프로필 생일',
  trait_inferred: '설정 기반 추정',
  user_override: '직접 입력 생일',
  user_birth: '생년월일',
};

const SUB_AXES = [
  { key: 'romance', label: '설렘', color: 'var(--color-danger)' },
  { key: 'communication', label: '대화 호흡', color: 'var(--color-success)' },
  { key: 'tension', label: '긴장·텐션', color: 'var(--color-primary-soft)' },
  { key: 'longevity', label: '지속력', color: 'var(--color-warning)' },
] as const;

export const CompatibilityTab: React.FC<Props> = ({
  userName,
  userSaju,
  selected,
  rankedList,
  daily,
  plainMode,
  onSelectCharacter,
  onRequestBirthInput,
  contextUrl,
  coachSession,
}) => {
  const toast = useToast();
  const breakdownId = useId();
  const [compareMode, setCompareMode] = useState<'user' | 'pair'>('user');
  const [pairAId, setPairAId] = useState<string>(rankedList[0]?.character.id ?? '');
  const [pairBId, setPairBId] = useState<string>(
    rankedList[1]?.character.id ?? rankedList[0]?.character.id ?? ''
  );
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showCharDetail, setShowCharDetail] = useState(false);
  const [openQaId, setOpenQaId] = useState<string>('style');
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);

  // #region 비교 대상(나×캐릭터 / 캐릭터×캐릭터) & 추천 태도 계산
  const isMultiPlot = rankedList.length > 1;
  const activeMode = isMultiPlot ? compareMode : 'user';

  const pairA = rankedList.find((r) => r.character.id === pairAId) ?? rankedList[0] ?? selected;
  const pairB =
    rankedList.find((r) => r.character.id === pairBId && r.character.id !== pairA.character.id) ??
    rankedList.find((r) => r.character.id !== pairA.character.id) ??
    selected;

  const pairCompatibility = useMemo(() => {
    if (activeMode !== 'pair') return null;
    return evaluateCompatibility(pairA.saju, pairB.saju, pairB.character.name, {
      selfName: pairA.character.name,
      isCharacterPair: true,
    });
  }, [activeMode, pairA, pairB]);

  const selfName = activeMode === 'pair' ? pairA.character.name : userName;
  const selfSaju = activeMode === 'pair' ? pairA.saju : userSaju;
  const partnerChar = activeMode === 'pair' ? pairB.character : selected.character;
  const partnerSaju = activeMode === 'pair' ? pairB.saju : selected.saju;
  // 대화 코칭: 같은 플롯의 다른 캐릭터 이름 (이름 목록이 같으면 같은 배열을 유지해 자동 따라가기가 다시 시작되지 않게)
  const otherNamesKey = rankedList
    .map((item) => item.character.name)
    .filter((n) => n !== partnerChar.name)
    .join('\u0000');
  const coachOtherNames = useMemo(() => (otherNamesKey ? otherNamesKey.split('\u0000') : []), [otherNamesKey]);
  const compatibility =
    activeMode === 'pair' && pairCompatibility ? pairCompatibility : selected.compatibility;

  // 시뮬레이터·대화 코치도 상단 궁합 본체와 같은 일간 오행(dayMaster.stemElement)을 기준으로 맞춘다
  const partnerDayElement = partnerSaju.dayMaster.stemElement;
  const bestApproach = useMemo(() => {
    const scored = APPROACH_OPTIONS.map((opt) => ({
      label: opt.label,
      outcome: simulateCharacterReaction(partnerDayElement, partnerChar.name, opt.key),
    }));
    return scored.reduce((best, cur) => (cur.outcome.affinityDelta > best.outcome.affinityDelta ? cur : best));
  }, [partnerDayElement, partnerChar.name]);

  const displayScore = useCountUp(compatibility.score, `${partnerChar.id}-${activeMode}`);

  // 대상이 바뀌면 점수 근거·캐릭터 상세 패널을 닫아 이전 대상의 근거가 남지 않게 한다
  useEffect(() => {
    setShowBreakdown(false);
    setShowCharDetail(false);
  }, [partnerChar.id, activeMode]);

  const selfMeta = ELEMENT_META[selfSaju.dayMaster.stemElement];
  const partnerMeta = ELEMENT_META[partnerSaju.dayMaster.stemElement];
  // #endregion

  // #region PDF 리포트 · PNG 요약 카드 내보내기
  const handleExport = async (kind: 'pdf' | 'png') => {
    if (exporting) return;
    setExporting(kind);
    // 버튼 상태가 먼저 그려지도록 한 프레임 양보
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    try {
      if (kind === 'pdf') {
        const { exportSajuReportPdf } = await import('../../pdfExporter');
        await exportSajuReportPdf({
          selfName,
          selfSaju,
          partnerName: partnerChar.name,
          partnerSaju,
          compatibility,
          daily,
          bestLine: {
            approach: bestApproach.outcome.approach,
            label: bestApproach.label,
            line: bestApproach.outcome.suggestedLine,
            affinityDelta: bestApproach.outcome.affinityDelta,
          },
        });
      } else {
        const { downloadTalismanCard } = await import('../../cardRenderer');
        await downloadTalismanCard({
          userName: selfName,
          userSaju: selfSaju,
          characterName: partnerChar.name,
          characterImageUrl: partnerChar.imageUrl,
          characterSaju: partnerSaju,
          compatibility,
        });
      }
      toast(kind === 'pdf' ? 'PDF 리포트를 저장했어요' : '요약 카드를 저장했어요', 'success');
    } catch {
      toast('파일을 만들지 못했어요. 잠시 후 다시 시도해 주세요.', 'error');
    } finally {
      setExporting(null);
    }
  };
  // #endregion

  return (
    <div className="space-y-4">
      {/* 다인 플롯 스위처 */}
      {isMultiPlot && (
        <Panel className="p-3">
          <Segmented
            label="궁합 비교 대상"
            className="mb-2.5"
            value={compareMode}
            onChange={setCompareMode}
            options={[
              {
                value: 'user',
                label: (
                  <>
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    나와 궁합 ({rankedList.length})
                  </>
                ),
              },
              {
                value: 'pair',
                label: (
                  <>
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                    캐릭터끼리
                  </>
                ),
              },
            ]}
          />

          {activeMode === 'user' ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="궁합 순위">
              {rankedList.map((item) => {
                const isSelected = item.character.id === selected.character.id;
                const tied = rankedList.filter((r) => r.rank === item.rank).length > 1;
                return (
                  <button
                    key={item.character.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectCharacter(item.character.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-champagne font-bold text-ink'
                        : 'bg-well text-fg-2 hover:bg-surface-2 hover:text-fg'
                    }`}
                  >
                    <span className="tabular-nums opacity-70">
                      {tied ? `공동 ${item.rank}` : `${item.rank}`}
                    </span>
                    <span>{item.character.name}</span>
                    <span className="tabular-nums font-bold">{item.compatibility.score}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <select
                aria-label="첫 번째 캐릭터"
                value={pairA.character.id}
                onChange={(e) => setPairAId(e.target.value)}
                className="field appearance-none py-2 text-xs font-medium"
              >
                {rankedList.map((item) => (
                  <option key={item.character.id} value={item.character.id}>
                    {item.character.name}
                  </option>
                ))}
              </select>
              <ArrowLeftRight className="h-3.5 w-3.5 text-primary-soft" aria-hidden="true" />
              <select
                aria-label="두 번째 캐릭터"
                value={pairB.character.id}
                onChange={(e) => setPairBId(e.target.value)}
                className="field appearance-none py-2 text-xs font-medium"
              >
                {rankedList
                  .filter((item) => item.character.id !== pairA.character.id)
                  .map((item) => (
                    <option key={item.character.id} value={item.character.id}>
                      {item.character.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </Panel>
      )}

      {/* 1. 메인 요약 카드 */}
      <SpotlightCard glowColor={partnerMeta.color} className="p-4" aria-labelledby="compat-title">
        <div className="flex items-center justify-between gap-2 text-xs text-fg-3">
          <span className="truncate">
            {SOURCE_LABEL[partnerSaju.source]}
            {partnerSaju.birthLabel ? ` · ${partnerSaju.birthLabel}` : ''}
          </span>
          <span
            className="shrink-0 rounded-md border px-2 py-0.5 text-micro font-bold"
            style={{
              color: partnerMeta.color,
              borderColor: `${partnerMeta.color}45`,
              backgroundColor: `${partnerMeta.color}18`,
            }}
          >
            {compatibility.grade}
          </span>
        </div>

        <h2 id="compat-title" className="mt-1 text-lead font-bold tracking-tight text-fg">
          {selfName} <span className="font-medium text-fg-4">×</span> {partnerChar.name}
        </h2>

        {/* 생일 없이 추정한 경우: 근거를 밝히고 바로 보정할 길을 준다 */}
        {partnerSaju.source === 'trait_inferred' && (
          <div className="mt-2 flex items-start justify-between gap-2 text-xs text-fg-3">
            <p className="leading-[1.55]">
              생일 정보가 없어{' '}
              {partnerSaju.matchedKeywords?.length ? (
                <span className="text-fg-2">
                  {partnerSaju.matchedKeywords.slice(0, 3).map((k) => `#${k}`).join(' ')}
                </span>
              ) : (
                '캐릭터 설명'
              )}{' '}
              같은 설정으로 기질을 추정했어요.
            </p>
            {onRequestBirthInput && (
              <button
                type="button"
                onClick={onRequestBirthInput}
                className="shrink-0 rounded-md px-1.5 py-0.5 font-semibold text-primary-soft underline-offset-2 transition-colors hover:text-fg hover:underline"
              >
                생일 입력
              </button>
            )}
          </div>
        )}

        {/* 추출된 캐릭터 상세 설정 펼치기 (웹툰·다인 플롯 설정 확인용) */}
        {partnerChar.description && (
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => setShowCharDetail((v) => !v)}
              aria-expanded={showCharDetail}
              className="inline-flex items-center gap-1 text-micro font-medium text-fg-3 transition-colors hover:text-fg"
            >
              <span>{partnerChar.name} 상세 설정 보기</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-300 ${showCharDetail ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <Collapse open={showCharDetail}>
              <div className="mt-2 rounded-xl border border-line bg-well/80 p-3 text-xs leading-relaxed text-fg-2">
                <p>{partnerChar.description}</p>
                {(partnerChar.parsedBirth || partnerChar.parsedAge) && (
                  <p className="mt-1.5 text-micro text-fg-4">
                    인식된 정보:
                    {partnerChar.parsedBirth
                      ? ` 생일 ${partnerChar.parsedBirth.lunar ? '음력 ' : ''}${partnerChar.parsedBirth.year ? `${partnerChar.parsedBirth.year}.` : ''}${partnerChar.parsedBirth.leap ? '윤' : ''}${partnerChar.parsedBirth.month}.${partnerChar.parsedBirth.day}`
                      : ''}
                    {partnerChar.parsedAge ? ` · 나이 ${partnerChar.parsedAge}세` : ''}
                  </p>
                )}
              </div>
            </Collapse>
          </div>
        )}

        {/* 아바타 + 대형 점수 (테두리 없는 우물 하나로만 묶는다) */}
        <div className="mt-3.5 flex items-center gap-4 rounded-xl bg-well/90 p-3.5">
          <CharacterAvatar
            name={partnerChar.name}
            imageUrl={partnerChar.imageUrl}
            element={partnerSaju.dayMaster.stemElement}
            className="h-20 w-[72px]"
            showHanja
          />

          <div className="min-w-0 flex-1">
            <p className="sr-only">
              궁합 점수 {compatibility.score}점, 100점 만점
            </p>
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span
                className="tabular-nums text-display font-extrabold tracking-tight text-champagne-soft"
                aria-hidden="true"
              >
                {displayScore}
              </span>
              <span className="text-sm font-semibold text-fg-4" aria-hidden="true">
                / 100
              </span>
              <button
                type="button"
                onClick={() => setShowBreakdown((v) => !v)}
                aria-expanded={showBreakdown}
                aria-controls={breakdownId}
                className="ml-1.5 inline-flex items-center gap-1 self-center rounded-md bg-champagne/10 px-1.5 py-0.5 text-micro font-semibold text-champagne transition-colors hover:bg-champagne/20"
              >
                <Info className="h-3 w-3" aria-hidden="true" />
                점수 이유
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-300 ${showBreakdown ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold text-primary-soft">
              {plainMode ? compatibility.plainRelationType : compatibility.relationType}
            </p>
            <p className="mt-0.5 text-body font-medium leading-snug text-fg">{compatibility.headline}</p>
          </div>
        </div>

        {/* 점수 근거 + 두 사람 기질 (펼쳤을 때만) */}
        <Collapse open={showBreakdown} id={breakdownId}>
          <div className="pt-3">
            <dl className="divide-y divide-line rounded-xl bg-well px-3.5">
              {compatibility.scoreBreakdown.map((row, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <dt className="font-semibold text-fg">{row.label}</dt>
                    <dd className="text-xs text-fg-3">{row.reason}</dd>
                  </div>
                  <span
                    className={`shrink-0 tabular-nums font-bold ${
                      idx === 0 ? 'text-fg-3' : row.delta > 0 ? 'text-success' : 'text-danger'
                    }`}
                  >
                    {idx === 0 ? row.delta : row.delta > 0 ? `+${row.delta}` : row.delta}
                  </span>
                </div>
              ))}
            </dl>

            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { key: 'self', name: selfName, saju: selfSaju, meta: selfMeta, tenGod: compatibility.tenGodToSelf },
                {
                  key: 'partner',
                  name: partnerChar.name,
                  saju: partnerSaju,
                  meta: partnerMeta,
                  tenGod: compatibility.tenGodToPartner,
                },
              ].map(({ key, name, saju, meta, tenGod }) => (
                <div key={key} className="rounded-xl bg-well p-3">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs text-fg-3">{name}</span>
                    <ElementEmblem element={saju.dayMaster.stemElement} />
                  </div>
                  <p className="mt-1.5 text-body font-bold" style={{ color: meta.color }}>
                    {plainMode ? meta.plainName : saju.dayMaster.label}
                  </p>
                  <p className="mt-0.5 text-xs text-fg-3">
                    {plainMode ? tenGod.roleTitle : `${tenGod.name}(${tenGod.hanja})`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Collapse>

        {/* 4대 세부 지표 */}
        <dl className="mt-4 space-y-2.5">
          {SUB_AXES.map((axis, i) => {
            const val = compatibility.subScores[axis.key];
            return (
              <div key={axis.key} className="flex items-center gap-3 text-xs">
                <dt className="w-16 shrink-0 text-fg-3">{axis.label}</dt>
                <dd className="flex flex-1 items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      key={`${partnerChar.id}-${activeMode}`}
                      className="h-full origin-left animate-bar rounded-full"
                      style={{ width: `${val}%`, backgroundColor: axis.color, animationDelay: `${i * 70}ms` }}
                    />
                  </div>
                  <span className="w-7 tabular-nums text-right font-bold text-fg">{val}</span>
                </dd>
              </div>
            );
          })}
        </dl>

        {/* 주 액션: 채팅에 바로 쓰는 한마디 (사용자 모드) / 끼어드는 대사 (캐릭터끼리 모드) */}
        {activeMode === 'user' ? (
          <div className="mt-4 rounded-xl bg-primary/10 p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-xs font-bold text-primary-soft">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                지금 가장 잘 먹히는 한마디 · {bestApproach.label}
              </span>
              <span className="tabular-nums text-micro font-semibold text-success">
                호감 +{bestApproach.outcome.affinityDelta}
              </span>
            </div>
            <p className="text-body text-fg">{bestApproach.outcome.suggestedLine}</p>
            <CopyButton
              className="mt-2.5"
              size="md"
              text={bestApproach.outcome.suggestedLine}
              label="채팅에 붙여넣을 대사 복사"
              copiedLabel="복사됨 · 채팅창에 붙여넣으세요"
            />
          </div>
        ) : (
          compatibility.trianglePrompt && (
            <div className="mt-4 rounded-xl bg-primary/10 p-3">
              <span className="text-xs font-bold text-primary-soft">둘 사이에 끼어드는 대사</span>
              <p className="mt-1.5 text-body text-fg">{compatibility.trianglePrompt}</p>
              <CopyButton
                className="mt-2.5"
                size="md"
                text={compatibility.trianglePrompt}
                label="끼어드는 대사 복사"
                copiedLabel="복사됨 · 채팅창에 붙여넣으세요"
              />
            </div>
          )
        )}

        {/* 보조 액션: 저장 */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-micro text-fg-4">결과 저장</span>
          <div className="flex gap-1.5">
            {(
              [
                ['pdf', 'PDF 리포트', FileText],
                ['png', '요약 카드', ImageIcon],
              ] as const
            ).map(([kind, label, Icon]) => (
              <button
                key={kind}
                type="button"
                onClick={() => handleExport(kind)}
                disabled={exporting !== null}
                aria-busy={exporting === kind}
                className="flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg disabled:cursor-wait disabled:opacity-70"
              >
                {exporting === kind ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {exporting === kind ? '만드는 중…' : label}
              </button>
            ))}
          </div>
        </div>
      </SpotlightCard>

      {/* 2. 대화 반응 시뮬레이터 (사용자 모드에서만 표시) */}
      {activeMode === 'user' && (
        <ReactionSimulatorCard
          characterName={partnerChar.name}
          characterElement={partnerDayElement}
        />
      )}

      {/* 2-1. 실제 대화 코칭 (사용자 모드에서만 표시 — 캐릭터끼리 비교에서는 사용자 대화가 아님) */}
      {activeMode === 'user' && (
        <ChatCoachCard
          selfName={userName}
          characterName={partnerChar.name}
          characterElement={partnerDayElement}
          otherNames={coachOtherNames}
          contextUrl={contextUrl}
          session={coachSession}
        />
      )}

      {/* 3. 오행 기운 비교 */}
      <Panel>
        <FiveElementsPentagon
          key={`${selfName}-${partnerChar.id}`}
          selfName={selfName}
          partnerName={partnerChar.name}
          selfSaju={selfSaju}
          partnerSaju={partnerSaju}
          flowType={compatibility.flowType}
          plainMode={plainMode}
        />
      </Panel>

      {/* 4. 상황별 관계 Q&A */}
      <Panel aria-labelledby="qa-title">
        <SectionTitle
          id="qa-title"
          className="mb-3"
          icon={<MessageCircleHeart className="h-4 w-4 text-primary-soft" aria-hidden="true" />}
        >
          관계 Q&amp;A
        </SectionTitle>
        <div className="divide-y divide-line">
          {compatibility.qaItems.map((qa) => {
            const isOpen = openQaId === qa.id;
            const panelId = `qa-${qa.id}`;
            return (
              <div key={qa.id} className="py-3 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenQaId(isOpen ? '' : qa.id)}
                  className="flex w-full items-center justify-between gap-2 text-left text-body font-semibold text-fg"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span>{qa.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-champagne' : 'text-fg-4'
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <Collapse open={isOpen} id={panelId}>
                  <p className="pt-2 text-body text-fg-2">{qa.answer}</p>
                </Collapse>
              </div>
            );
          })}
        </div>

        {partnerSaju.source === 'trait_inferred' &&
          partnerSaju.matchedKeywords &&
          partnerSaju.matchedKeywords.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
              <span className="text-xs text-fg-4">감지된 키워드</span>
              {partnerSaju.matchedKeywords.map((kw) => (
                <span key={kw} className="rounded-md bg-well px-2 py-0.5 text-xs text-primary-soft">
                  #{kw}
                </span>
              ))}
            </div>
          )}
      </Panel>
    </div>
  );
};
