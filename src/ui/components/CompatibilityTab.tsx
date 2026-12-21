import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Flame,
  MessageSquareHeart,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import type { CompatibilityResult, ExtractedCharacter, SajuProfile } from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';
import { evaluateCompatibility } from '../../engine/compatibility';
import { downloadTalismanCard } from '../cardRenderer';
import { ElementEmblem, YinYangEmblem } from './SajuIcons';
import { FiveElementsPentagon } from './FiveElementsPentagon';

export interface RankedCharacterItem {
  character: ExtractedCharacter;
  saju: SajuProfile;
  compatibility: CompatibilityResult;
}

interface Props {
  userName: string;
  userSaju: SajuProfile;
  selected: RankedCharacterItem;
  rankedList: RankedCharacterItem[];
  onSelectCharacter: (charId: string) => void;
}

const SOURCE_BADGE: Record<SajuProfile['source'], { label: string; style: string }> = {
  profile_birth: {
    label: '프로필 생일 기반',
    style: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  },
  trait_inferred: {
    label: '성격·기질 추론',
    style: 'border-[#6728ff]/50 bg-[#6728ff]/20 text-[#c4b5fd]',
  },
  user_override: {
    label: '사용자 직접 설정',
    style: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  user_birth: {
    label: '생년월일 기반',
    style: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  },
};

export const CompatibilityTab: React.FC<Props> = ({
  userName,
  userSaju,
  selected,
  rankedList,
  onSelectCharacter,
}) => {
  const [compareMode, setCompareMode] = useState<'user' | 'pair'>('user');
  const [pairAId, setPairAId] = useState<string>(rankedList[0]?.character.id ?? '');
  const [pairBId, setPairBId] = useState<string>(
    rankedList[1]?.character.id ?? rankedList[0]?.character.id ?? ''
  );
  const [openQaId, setOpenQaId] = useState<string>('style');
  const [showCharPillars, setShowCharPillars] = useState(false);
  const [copiedTriangle, setCopiedTriangle] = useState(false);

  const isMultiPlot = rankedList.length > 1;
  const activeMode = isMultiPlot ? compareMode : 'user';

  const pairA =
    rankedList.find((r) => r.character.id === pairAId) ?? rankedList[0] ?? selected;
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
  const compatibility =
    activeMode === 'pair' && pairCompatibility ? pairCompatibility : selected.compatibility;

  const selfMeta = ELEMENT_META[selfSaju.dayMaster.stemElement];
  const partnerMeta = ELEMENT_META[partnerSaju.dayMaster.stemElement];
  const badgeInfo = SOURCE_BADGE[partnerSaju.source];

  // 원형 SVG 점수 게이지 계산
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - compatibility.score / 100);

  const handleCopyTriangle = async () => {
    if (!compatibility.trianglePrompt) return;
    try {
      await navigator.clipboard.writeText(compatibility.trianglePrompt);
      setCopiedTriangle(true);
      window.setTimeout(() => setCopiedTriangle(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  return (
    <div className="space-y-4">
      {/* 다인 플롯: [나 × 캐릭터] / [캐릭터 × 캐릭터] 모드 전환 */}
      {isMultiPlot && (
        <div className="rounded-xl bg-[#212122] p-3">
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-[#151516] p-1">
            <button
              type="button"
              onClick={() => setCompareMode('user')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                activeMode === 'user'
                  ? 'bg-[#6728ff] text-white'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              나와 궁합 순위
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('pair')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                activeMode === 'pair'
                  ? 'bg-[#6728ff] text-white'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              캐릭터끼리 궁합
            </button>
          </div>

          {activeMode === 'user' ? (
            <div className="space-y-1.5">
              {rankedList.map((item, idx) => {
                const isSelected = item.character.id === selected.character.id;
                const elMeta = ELEMENT_META[item.saju.dayMaster.stemElement];
                return (
                  <button
                    key={item.character.id}
                    type="button"
                    onClick={() => onSelectCharacter(item.character.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                      isSelected
                        ? 'border-[#6728ff] bg-[#6728ff]/15'
                        : 'border-transparent bg-[#151516] hover:border-white/15'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full tabular-nums text-[11px] font-bold ${
                          idx === 0
                            ? 'bg-[#e5c158] text-[#151516]'
                            : 'bg-[#2d2d2f] text-white/70'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate text-xs font-semibold text-white">
                        {item.character.name}
                      </span>
                      <span className={`text-[10px] ${elMeta.textClass}`}>
                        {item.saju.dayMaster.dayMasterLabel}
                      </span>
                    </div>
                    <span className="shrink-0 tabular-nums text-xs font-bold text-[#e5c158]">
                      {item.compatibility.score}점
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <select
                value={pairA.character.id}
                onChange={(e) => setPairAId(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-[#151516] px-2.5 py-2 text-xs font-semibold text-white"
              >
                {rankedList.map((item) => (
                  <option key={item.character.id} value={item.character.id}>
                    {item.character.name}
                  </option>
                ))}
              </select>
              <ArrowLeftRight className="h-4 w-4 text-[#a78bfa]" />
              <select
                value={pairB.character.id}
                onChange={(e) => setPairBId(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-[#151516] px-2.5 py-2 text-xs font-semibold text-white"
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
        </div>
      )}

      {/* 메인 궁합 리포트 섹션 */}
      <section className="rounded-xl bg-[#212122] p-4">
        <div className="mb-3.5 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {partnerChar.imageUrl ? (
              <img
                src={partnerChar.imageUrl}
                alt={partnerChar.name}
                className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#151516]">
                <ElementEmblem element={partnerSaju.dayMaster.stemElement} className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${badgeInfo.style}`}
                >
                  {badgeInfo.label}
                </span>
                {partnerSaju.birthLabel && (
                  <span className="text-[10px] text-white/50">{partnerSaju.birthLabel}</span>
                )}
              </div>
              <h2 className="truncate text-base font-bold text-white">
                {activeMode === 'pair' ? `${selfName} × ${partnerChar.name}` : partnerChar.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadTalismanCard({
                userName: selfName,
                userSaju: selfSaju,
                characterName: partnerChar.name,
                characterImageUrl: partnerChar.imageUrl,
                characterSaju: partnerSaju,
                compatibility,
              })
            }
            className="flex shrink-0 items-center gap-1 rounded-md bg-[#6728ff] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5220cc]"
            title="궁합 부적 카드 PNG 저장"
          >
            <Download className="h-3.5 w-3.5" />
            부적 저장
          </button>
        </div>

        {/* SVG 원형 점수 게이지 + 총평 */}
        <div className="mb-4 flex items-center gap-4 rounded-xl bg-[#151516] p-3.5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="5"
              />
              <circle
                cx="42"
                cy="42"
                r={radius}
                fill="none"
                stroke="#E5C158"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-2xl font-extrabold leading-none text-[#e5c158]">
                {compatibility.score}
              </span>
              <span className="mt-0.5 text-[10px] text-white/45">/ 100</span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-1.5">
              <span className="text-sm font-bold text-[#e5c158]">{compatibility.grade}</span>
              <span className="text-[11px] text-white/50">{compatibility.elementSynergy}</span>
            </div>
            <p className="text-xs font-medium leading-relaxed text-white/90">
              {compatibility.headline}
            </p>
            <p className="mt-1 text-[11px] text-[#c4b5fd]">{compatibility.relationType}</p>
          </div>
        </div>

        {/* 포스텔러 스타일 4대 영역 세부 점수 */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {[
            { label: '설렘 지수', val: compatibility.subScores.romance, color: '#F87171' },
            { label: '대화 호흡', val: compatibility.subScores.communication, color: '#34D399' },
            { label: '도파민 텐션', val: compatibility.subScores.tension, color: '#A78BFA' },
            { label: '서사 지속력', val: compatibility.subScores.longevity, color: '#E5C158' },
          ].map((axis) => (
            <div key={axis.label} className="rounded-lg bg-[#151516] px-3 py-2">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="text-white/65">{axis.label}</span>
                <span className="tabular-nums font-bold text-white">{axis.val}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${axis.val}%`, backgroundColor: axis.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* 일주 + 십신(十神) 상호 관계 대조 */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className={`rounded-lg border p-2.5 ${selfMeta.borderClass} ${selfMeta.bgClass}`}>
            <div className="flex items-center justify-between">
              <span className="truncate text-[10px] text-white/65">{selfName}</span>
              <ElementEmblem element={selfSaju.dayMaster.stemElement} className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-sm font-bold text-white">{selfSaju.dayMaster.label}</p>
            <p className={`mt-0.5 text-[10px] font-medium ${selfMeta.textClass}`}>
              상대에게 [{compatibility.tenGodToSelf.name} · {compatibility.tenGodToSelf.hanja}]
            </p>
          </div>

          <div className={`rounded-lg border p-2.5 ${partnerMeta.borderClass} ${partnerMeta.bgClass}`}>
            <div className="flex items-center justify-between">
              <span className="truncate text-[10px] text-white/65">{partnerChar.name}</span>
              <ElementEmblem element={partnerSaju.dayMaster.stemElement} className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-sm font-bold text-white">{partnerSaju.dayMaster.label}</p>
            <p className={`mt-0.5 text-[10px] font-medium ${partnerMeta.textClass}`}>
              나에게 [{compatibility.tenGodToPartner.name} · {compatibility.tenGodToPartner.hanja}]
            </p>
          </div>
        </div>

        {/* 십신 핵심 역할 요약 배너 */}
        <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-[#151516] px-3 py-2.5">
          <YinYangEmblem className="mt-0.5 h-4 w-4 shrink-0 text-[#e5c158]" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold text-[#e5c158]">
              {compatibility.tenGodToPartner.name}({compatibility.tenGodToPartner.hanja})
            </span>{' '}
            <span className="font-semibold text-white">
              {compatibility.tenGodToPartner.roleTitle}
            </span>
            <p className="mt-0.5 text-[11px] text-white/65">
              {compatibility.tenGodToPartner.relationshipVibe}
            </p>
          </div>
        </div>

        {/* 인터랙티브 오행 오각형 관계도 */}
        <FiveElementsPentagon
          selfName={selfName}
          partnerName={partnerChar.name}
          selfSaju={selfSaju}
          partnerSaju={partnerSaju}
          flowType={compatibility.flowType}
        />

        {/* 삼각관계 개입 지시문 (캐릭터끼리 궁합 모드 전용) */}
        {activeMode === 'pair' && compatibility.trianglePrompt && (
          <div className="mt-3.5 rounded-lg border border-[#6728ff]/40 bg-[#6728ff]/10 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#c4b5fd]">
                둘 사이에 끼어드는 삼각관계 지시문
              </span>
              <button
                type="button"
                onClick={handleCopyTriangle}
                className="flex items-center gap-1 rounded-md bg-[#6728ff] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#5220cc]"
              >
                {copiedTriangle ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedTriangle ? '복사됨' : '복사'}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-white/85">{compatibility.trianglePrompt}</p>
          </div>
        )}

        {/* 캐릭터 사주 원국 & 추론 근거 토글 */}
        <div className="mt-3.5 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setShowCharPillars((v) => !v)}
            className="flex w-full items-center justify-between text-[11px] text-white/65 hover:text-white"
          >
            <span>{partnerChar.name}의 사주 원국 · 십신 & 추론 근거</span>
            {showCharPillars ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showCharPillars && (
            <div className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {[
                  { label: '일주 (핵심)', p: partnerSaju.day },
                  { label: '월주', p: partnerSaju.month },
                  { label: '연주', p: partnerSaju.year },
                ].map(({ label, p }) => {
                  const m = ELEMENT_META[p.stemElement];
                  return (
                    <div key={label} className="rounded-lg bg-[#151516] py-2">
                      <p className="text-[10px] text-white/45">{label}</p>
                      <p className={`mt-0.5 text-sm font-bold ${m.textClass}`}>
                        {p.stem}
                        {p.branch}
                      </p>
                      <p className="text-[10px] text-white/50">
                        {p.stemHanja}
                        {p.branchHanja} · {p.tenGod?.name ?? '일간'}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-white/70">{partnerSaju.summary}</p>
            </div>
          )}

          {partnerSaju.source === 'trait_inferred' &&
            partnerSaju.matchedKeywords &&
            partnerSaju.matchedKeywords.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-white/45">추론 키워드</span>
                {partnerSaju.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md bg-[#3e3e41]/80 px-1.5 py-0.5 text-[10px] text-white/85"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
        </div>
      </section>

      {/* 질문별 심층 사주 궁합 아코디언 (포스텔러 벤치마킹) */}
      <section className="rounded-xl bg-[#212122] p-4">
        <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold text-white">
          <MessageSquareHeart className="h-3.5 w-3.5 text-[#a78bfa]" />
          궁합 심층 Q&amp;A
        </h3>
        <div className="divide-y divide-white/10">
          {compatibility.qaItems.map((qa) => {
            const isOpen = openQaId === qa.id;
            return (
              <div key={qa.id} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenQaId(isOpen ? '' : qa.id)}
                  className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-white/90 hover:text-white"
                  aria-expanded={isOpen}
                >
                  <span>{qa.question}</span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#a78bfa]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/45" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs leading-relaxed text-white/70">{qa.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 케미 / 주의 / 공략 요약 */}
      <section className="space-y-3 rounded-xl bg-[#212122] p-4">
        <div>
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            케미 포인트
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-white/75">
            {compatibility.chemistryPoints.map((pt, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-white/10 pt-3">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            갈등 주의점
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-white/75">
            {compatibility.cautionPoints.map((pt, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-white/10 pt-3">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#e5c158]">
            <Award className="h-3.5 w-3.5" />
            대화 공략 팁
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-white/75">
            {compatibility.tips.map((tip, i) => (
              <li key={i} className="flex gap-2">
                <Flame className="mt-0.5 h-3 w-3 shrink-0 text-[#e5c158]" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
