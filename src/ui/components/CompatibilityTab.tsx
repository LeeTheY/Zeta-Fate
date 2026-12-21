import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Image as ImageIcon,
  Info,
  MessageCircleHeart,
  Users,
} from 'lucide-react';
import type {
  CompatibilityResult,
  DailyFortuneResult,
  ExtractedCharacter,
  SajuProfile,
} from '../../shared/types';
import { ELEMENT_META } from '../../engine/manse';
import { evaluateCompatibility } from '../../engine/compatibility';
import { downloadTalismanCard } from '../cardRenderer';
import { exportSajuReportPdf } from '../pdfExporter';
import { ElementEmblem } from './SajuIcons';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { FiveElementsPentagon } from './FiveElementsPentagon';
import { ReactionSimulatorCard } from './ReactionSimulatorCard';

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
  daily?: DailyFortuneResult | null;
  plainMode: boolean;
  onSelectCharacter: (charId: string) => void;
}

const SOURCE_LABEL: Record<SajuProfile['source'], string> = {
  profile_birth: '프로필 생일',
  trait_inferred: '설정 기반 분석',
  user_override: '직접 입력 생일',
  user_birth: '생년월일',
};

export const CompatibilityTab: React.FC<Props> = ({
  userName,
  userSaju,
  selected,
  rankedList,
  daily,
  plainMode,
  onSelectCharacter,
}) => {
  const [compareMode, setCompareMode] = useState<'user' | 'pair'>('user');
  const [pairAId, setPairAId] = useState<string>(rankedList[0]?.character.id ?? '');
  const [pairBId, setPairBId] = useState<string>(
    rankedList[1]?.character.id ?? rankedList[0]?.character.id ?? ''
  );
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [openQaId, setOpenQaId] = useState<string>('style');
  const [copiedTriangle, setCopiedTriangle] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);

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
  const compatibility =
    activeMode === 'pair' && pairCompatibility ? pairCompatibility : selected.compatibility;

  useEffect(() => {
    const target = compatibility.score;
    const start = Math.max(40, target - 16);
    let current = start;
    setDisplayScore(start);
    const id = window.setInterval(() => {
      current += 2;
      if (current >= target) {
        setDisplayScore(target);
        window.clearInterval(id);
      } else {
        setDisplayScore(current);
      }
    }, 18);
    return () => window.clearInterval(id);
  }, [compatibility.score, partnerChar.id, activeMode]);

  const selfMeta = ELEMENT_META[selfSaju.dayMaster.stemElement];
  const partnerMeta = ELEMENT_META[partnerSaju.dayMaster.stemElement];

  const handleCopyTriangle = async () => {
    if (!compatibility.trianglePrompt) return;
    try {
      await navigator.clipboard.writeText(compatibility.trianglePrompt);
      setCopiedTriangle(true);
      window.setTimeout(() => setCopiedTriangle(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      {/* 다인 플롯 스위처 */}
      {isMultiPlot && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#191822] p-3">
          <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[#111116] p-1">
            <button
              type="button"
              onClick={() => setCompareMode('user')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                activeMode === 'user'
                  ? 'bg-[#7C4DFF] text-white'
                  : 'text-[#848099] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              나와 궁합 ({rankedList.length})
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('pair')}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                activeMode === 'pair'
                  ? 'bg-[#7C4DFF] text-white'
                  : 'text-[#848099] hover:text-white'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              캐릭터끼리
            </button>
          </div>

          {activeMode === 'user' ? (
            <div className="flex flex-wrap gap-1.5">
              {rankedList.map((item, idx) => {
                const isSelected = item.character.id === selected.character.id;
                return (
                  <button
                    key={item.character.id}
                    type="button"
                    onClick={() => onSelectCharacter(item.character.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
                      isSelected
                        ? 'bg-[#EADAC0] font-bold text-[#111116]'
                        : 'bg-[#111116] text-[#D4D2E0] hover:bg-[#232230]'
                    }`}
                  >
                    <span className="tabular-nums opacity-65">{idx + 1}.</span>
                    <span>{item.character.name}</span>
                    <span className="tabular-nums font-bold">{item.compatibility.score}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <select
                value={pairA.character.id}
                onChange={(e) => setPairAId(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-[#111116] px-2.5 py-2 text-xs font-medium text-white"
              >
                {rankedList.map((item) => (
                  <option key={item.character.id} value={item.character.id}>
                    {item.character.name}
                  </option>
                ))}
              </select>
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#A78BFA]" />
              <select
                value={pairB.character.id}
                onChange={(e) => setPairBId(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-[#111116] px-2.5 py-2 text-xs font-medium text-white"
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
        </section>
      )}

      {/* 1. 메인 요약 카드 — 마우스 추종 3D 틸트 & 상하좌우 홀로그램 빛 반사 + 캐릭터 오로라 색감 */}
      <InteractiveTiltCard glowColor={partnerMeta.color} className="p-4">
        <div className="mb-3 h-1 w-10 rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#EADAC0]" />

        <div className="flex items-center justify-between gap-2 text-xs text-[#A19FB5]">
          <span>
            {SOURCE_LABEL[partnerSaju.source]}
            {partnerSaju.birthLabel ? ` · ${partnerSaju.birthLabel}` : ''}
          </span>
          <span
            className="rounded-md border px-2 py-0.5 text-[11px] font-bold"
            style={{
              color: partnerMeta.color,
              borderColor: `${partnerMeta.color}45`,
              backgroundColor: `${partnerMeta.color}18`,
            }}
          >
            {compatibility.grade}
          </span>
        </div>

        <h2 className="mt-1 text-lg font-bold tracking-tight text-white">
          {selfName} × {partnerChar.name}
        </h2>

        {/* 요약 카드식 아바타 + 대형 점수 블록 */}
        <div className="mt-3.5 flex items-center gap-4 rounded-xl border border-white/[0.06] bg-[#111116]/90 p-3.5">
          {partnerChar.imageUrl ? (
            <img
              src={partnerChar.imageUrl}
              alt={partnerChar.name}
              className="h-20 w-18 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
            />
          ) : (
            <div className="flex h-20 w-18 shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-[#191822]">
              <ElementEmblem element={partnerSaju.dayMaster.stemElement} size="md" />
              <span className="text-xs font-bold" style={{ color: partnerMeta.color }}>
                {partnerMeta.hanja}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="group flex items-baseline gap-1 text-left"
              title="점수 산출 이유 보기"
            >
              <span className="tabular-nums text-4xl font-extrabold leading-none tracking-tight text-[#FFFBF2]">
                {displayScore}
              </span>
              <span className="text-sm font-semibold text-[#848099]">/ 100</span>
              <span className="ml-2 inline-flex items-center gap-1 rounded-md border border-[#EADAC0]/30 bg-[#EADAC0]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#EADAC0] transition group-hover:bg-[#EADAC0]/20">
                <Info className="h-2.5 w-2.5" />
                {showBreakdown ? '닫기' : '점수 이유'}
              </span>
            </button>
            <p className="mt-2 text-xs font-semibold text-[#C4B5FD]">
              {plainMode ? compatibility.plainRelationType : compatibility.relationType}
            </p>
            <p className="mt-0.5 text-[13px] font-medium leading-snug text-[#F4F4F5]">
              {compatibility.headline}
            </p>
          </div>
        </div>

        {/* 점수 산출 분해 */}
        {showBreakdown && (
          <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#111116] p-3.5">
            <p className="mb-2 text-xs font-bold text-[#EADAC0]">점수 산출 근거</p>
            <div className="space-y-2">
              {compatibility.scoreBreakdown.map((row, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#F4F4F5]">{row.label}</p>
                    <p className="text-[11.5px] text-[#A19FB5]">{row.reason}</p>
                  </div>
                  <span
                    className={`shrink-0 tabular-nums font-bold ${
                      idx === 0
                        ? 'text-[#A19FB5]'
                        : row.delta > 0
                        ? 'text-[#34D399]'
                        : 'text-[#FB7185]'
                    }`}
                  >
                    {idx === 0 ? row.delta : row.delta > 0 ? `+${row.delta}` : row.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 두 사람 기질 2열 요약 박스 (듀오톤 배지 아이콘) */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/[0.06] bg-[#111116]/90 p-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-xs text-[#A19FB5]">{selfName}</span>
              <ElementEmblem element={selfSaju.dayMaster.stemElement} />
            </div>
            <p className="mt-1.5 text-[13px] font-bold" style={{ color: selfMeta.color }}>
              {plainMode ? selfMeta.plainName : selfSaju.dayMaster.label}
            </p>
            <p className="mt-0.5 text-[11px] text-[#9B97B0]">
              {plainMode
                ? compatibility.tenGodToSelf.roleTitle
                : `${compatibility.tenGodToSelf.name}(${compatibility.tenGodToSelf.hanja})`}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#111116]/90 p-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="truncate text-xs text-[#A19FB5]">{partnerChar.name}</span>
              <ElementEmblem element={partnerSaju.dayMaster.stemElement} />
            </div>
            <p className="mt-1.5 text-[13px] font-bold" style={{ color: partnerMeta.color }}>
              {plainMode ? partnerMeta.plainName : partnerSaju.dayMaster.label}
            </p>
            <p className="mt-0.5 text-[11px] text-[#9B97B0]">
              {plainMode
                ? compatibility.tenGodToPartner.roleTitle
                : `${compatibility.tenGodToPartner.name}(${compatibility.tenGodToPartner.hanja})`}
            </p>
          </div>
        </div>

        {/* 4대 세부 지표 */}
        <div className="mt-4 space-y-2.5">
          {[
            { label: '설렘', val: compatibility.subScores.romance, color: '#FB7185' },
            { label: '대화 호흡', val: compatibility.subScores.communication, color: '#34D399' },
            { label: '긴장·텐션', val: compatibility.subScores.tension, color: '#9B7BFF' },
            { label: '지속력', val: compatibility.subScores.longevity, color: '#FBBF24' },
          ].map((axis) => (
            <div key={axis.label} className="flex items-center gap-3 text-xs">
              <span className="w-16 shrink-0 text-[#A19FB5]">{axis.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${axis.val}%`, backgroundColor: axis.color }}
                />
              </div>
              <span className="w-7 tabular-nums text-right font-bold text-white">{axis.val}</span>
            </div>
          ))}
        </div>

        {/* 저장 액션 */}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3.5">
          <button
            type="button"
            onClick={() =>
              exportSajuReportPdf({
                selfName,
                selfSaju,
                partnerName: partnerChar.name,
                partnerSaju,
                compatibility,
                daily,
              })
            }
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#6728FF] py-2 text-xs font-semibold text-white transition hover:bg-[#5820DD]"
          >
            <FileText className="h-3.5 w-3.5" />
            PDF 리포트
          </button>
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
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#EADAC0]/30 bg-[#232230] py-2 text-xs font-semibold text-[#EADAC0] transition hover:bg-[#2E2C3F]"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            요약 카드(PNG)
          </button>
        </div>

        {activeMode === 'pair' && compatibility.trianglePrompt && (
          <div className="mt-3.5 rounded-xl bg-[#111116] p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#EADAC0]">둘 사이에 끼어드는 대사</span>
              <button
                type="button"
                onClick={handleCopyTriangle}
                className="flex items-center gap-1 rounded bg-[#232230] px-2 py-1 text-[11px] text-white hover:bg-[#6728FF]"
              >
                {copiedTriangle ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedTriangle ? '복사됨' : '복사'}
              </button>
            </div>
            <p className="text-xs leading-[1.6] text-[#D4D2E0]">{compatibility.trianglePrompt}</p>
          </div>
        )}
      </InteractiveTiltCard>

      {/* 2. 대화 반응 시뮬레이터 */}
      <ReactionSimulatorCard
        characterName={partnerChar.name}
        characterElement={partnerSaju.dominantElement}
      />

      {/* 3. 오행 기운 비교 */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#191822] p-4">
        <FiveElementsPentagon
          selfName={selfName}
          partnerName={partnerChar.name}
          selfSaju={selfSaju}
          partnerSaju={partnerSaju}
          flowType={compatibility.flowType}
          plainMode={plainMode}
        />
      </section>

      {/* 4. 상황별 관계 Q&A */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#191822] p-4">
        <h3 className="mb-3 flex items-center gap-1.5 text-[13px] font-bold text-white">
          <MessageCircleHeart className="h-4 w-4 text-[#A78BFA]" />
          관계 Q&amp;A
        </h3>
        <div className="divide-y divide-white/[0.07]">
          {compatibility.qaItems.map((qa) => {
            const isOpen = openQaId === qa.id;
            return (
              <div key={qa.id} className="py-3 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenQaId(isOpen ? '' : qa.id)}
                  className="flex w-full items-center justify-between gap-2 text-left text-[13px] font-semibold text-white"
                  aria-expanded={isOpen}
                >
                  <span>{qa.question}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#EADAC0]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#848099]" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-[13px] leading-[1.65] text-[#D4D2E0]">{qa.answer}</p>
                )}
              </div>
            );
          })}
        </div>

        {partnerSaju.source === 'trait_inferred' &&
          partnerSaju.matchedKeywords &&
          partnerSaju.matchedKeywords.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-3">
              <span className="text-[11px] text-[#848099]">감지된 키워드</span>
              {partnerSaju.matchedKeywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md bg-[#111116] px-2 py-0.5 text-[11px] text-[#C4B5FD]"
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}
      </section>
    </div>
  );
};
