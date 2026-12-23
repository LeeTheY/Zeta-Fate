import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Download, Lightbulb, Loader2, MessagesSquare, Radio, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import type { ElementKey } from '../../../shared/types';
import { APPROACH_OPTIONS } from '../../../engine/reactionSimulator';
import { CHAT_LOG_MAX_CHARS, coachChat, splitChatLog, type ChatTurn, type Speaker } from '../../../engine/chatCoach';
import { SAMPLE_CHATS, type PartnerCue, type SpeechRegister } from '../../../engine/coachLines';
import { hasBatchim, josa } from '../../../shared/korean';
import { SHORT_NOTICE } from '../../../shared/notices';
import { ApproachEmblem } from '../../components/SajuIcons';
import { CopyButton, Panel, Segmented, SectionTitle } from '../../components/ui';
import { CHAT_IMPORT_MESSAGE, canImportChat, importChatFromZetaTab, readZetaRoom, type RoomTab } from '../../chatImport';

interface Props {
  selfName: string;
  characterName: string;
  characterElement: ElementKey;
  /** 같은 플롯의 다른 캐릭터 이름 (다인 플롯에서 코칭 대상이 아닌 말을 가려낸다) */
  otherNames?: string[];
  contextUrl: string;
  session: { current: CoachSession | null };
}

/** 탭을 옮겼다 돌아와도 이어서 보도록 패널 메모리에만 두는 값 (저장소에는 쓰지 않는다) */
export interface CoachSession {
  draft: string;
  rawTurns: ChatTurn[] | null;
  source: 'paste' | 'room';
  follow: boolean;
  followNote: string;
  room: RoomTab | null;
  registerOverride: SpeechRegister | null;
  manual: Map<string, Speaker>;
}

/** 자동 이어 보기: 채팅방을 다시 읽는 간격 */
const FOLLOW_MS = 4000;
/** 연속으로 이만큼 못 읽으면 지금 코칭이 예전 대화 기준이라고 알린다 */
const FOLLOW_FAIL_LIMIT = 3;
/** 직접 바꾼 화자를 기억할 열쇠: 앞 80자 + 같은 문장이 몇 번째로 나왔는지 (반복 문장끼리 섞이지 않게) */
function turnKeys(list: ChatTurn[]): string[] {
  const seen = new Map<string, number>();
  return list.map((t) => {
    const head = t.text.slice(0, 80);
    const n = (seen.get(head) ?? 0) + 1;
    seen.set(head, n);
    return `${head}#${n}`;
  });
}

const MOOD_STYLE = {
  훈훈해요: 'text-success',
  무난해요: 'text-fg-2',
  식었어요: 'text-info',
} as const;

/**
 * 대화 코칭: 제타 채팅을 가져오거나 붙여 넣으면 이 기기 안에서만 나눠 보고 조언한다 (저장하지 않음).
 * - 채팅방에서 가져오기: 채팅 본문 iframe(frame.pingpong.ai) 권한을 버튼을 누를 때만 요청해 화면의 말풍선을 읽는다.
 * - 붙여넣기: 권한 없이도 늘 쓸 수 있는 기본 방법. 가져오기에 실패하면 이쪽으로 안내한다.
 */
const QUICK_SITUATIONS: Array<{ cue: Exclude<PartnerCue, 'neutral'>; label: string; sample: (c: string) => string }> = [
  { cue: 'question', label: '질문 받았어요', sample: (c) => `${c}\n*잠시 눈을 맞추며 묻는다.* "당신은 어떻게 생각해요?"` },
  { cue: 'tease', label: '떠보며 놀려요', sample: (c) => `${c}\n*입꼬리를 올리며 능글맞게 속삭인다.* "설마 지금 흔들린 거예요?"` },
  { cue: 'flustered', label: '당황했어요', sample: (c) => `${c}\n*귀 끝이 붉어지며 시선을 피한다.* "그… 그런 뜻이 아니라요."` },
  { cue: 'open', label: '속마음 꺼냈어요', sample: (c) => `${c}\n*목소리를 낮추고 조용히 말한다.* "사실 아무한테도 말 못 한 얘기가 있어요."` },
  { cue: 'cold', label: '차가워졌어요', sample: (c) => `${c}\n*한숨을 쉬며 차갑게 시선을 돌린다.* "오늘은 이만 얘기하죠."` },
];

export const ChatCoachCard: React.FC<Props> = ({ selfName, characterName, characterElement, otherNames = [], contextUrl, session }) => {
  const saved = session.current;
  const [draft, setDraft] = useState(saved?.draft ?? '');
  const [rawTurns, setRawTurns] = useState<ChatTurn[] | null>(saved?.rawTurns ?? null);
  const [source, setSource] = useState<'paste' | 'room'>(saved?.source ?? 'paste');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [follow, setFollow] = useState(saved?.follow ?? true);
  const [followNote, setFollowNote] = useState(saved?.followNote ?? '');
  const room = useRef<RoomTab | null>(saved?.room ?? null);
  const [lineIdx, setLineIdx] = useState(0);
  const [registerOverride, setRegisterOverride] = useState<SpeechRegister | null>(saved?.registerOverride ?? null);
  /** 사용자가 직접 바꾼 화자 (자동 이어 보기로 다시 읽어도 유지) */
  const manual = useRef(saved?.manual ?? new Map<string, Speaker>());
  useEffect(() => {
    session.current = { draft, rawTurns, source, follow, followNote, room: room.current, registerOverride, manual: manual.current };
  });
  const importable = canImportChat();
  const names = useMemo(() => ({ partnerName: characterName, otherNames }), [characterName, otherNames]);

  // 위에서 다른 캐릭터를 고르면 그 캐릭터 말이 코칭 대상이 된다 (이름표로 다시 나눔)
  const keys = useMemo(() => (rawTurns ? turnKeys(rawTurns) : []), [rawTurns]);
  const turns = useMemo(() => {
    if (!rawTurns) return null;
    return rawTurns.map((t, i) => {
      const forced = manual.current.get(keys[i]);
      if (forced) return { ...t, speaker: forced, guessed: false };
      if (t.speaker === 'me' || !t.name) return t;
      return { ...t, speaker: (t.name === characterName ? 'partner' : 'other') as Speaker };
    });
  }, [rawTurns, keys, characterName]);

  const report = useMemo(
    () =>
      turns
        ? coachChat(turns, {
            partnerName: characterName,
            partnerElement: characterElement,
            otherNames,
            register: registerOverride ?? undefined,
          })
        : null,
    [turns, characterName, characterElement, otherNames, registerOverride]
  );
  useEffect(() => setLineIdx(0), [report?.nextLine]);

  const quickAnalyzeCue = (item: (typeof QUICK_SITUATIONS)[number]) => {
    const raw = item.sample(characterName);
    const next = splitChatLog(raw, { partnerName: characterName, selfName, otherNames });
    manual.current.clear();
    setRegisterOverride(null);
    setSource('paste');
    setRawTurns(next.length ? next : null);
  };

  const analyzeSample = () => {
    const sample = SAMPLE_CHATS[characterElement](characterName, selfName || '나');
    setDraft(sample);
    const next = splitChatLog(sample, { partnerName: characterName, selfName, otherNames });
    manual.current.clear();
    setRegisterOverride(null);
    setSource('paste');
    setRawTurns(next.length ? next : null);
  };

  const analyze = () => {
    const next = splitChatLog(draft, { partnerName: characterName, selfName, otherNames });
    manual.current.clear();
    setRegisterOverride(null);
    setSource('paste');
    setRawTurns(next.length ? next : null);
  };

  const importFromRoom = async () => {
    if (importing) return;
    setImporting(true);
    setImportError('');
    // 권한 요청은 클릭 제스처 안에서 바로 일어나야 해서 다른 await보다 먼저 부른다
    const result = await importChatFromZetaTab(names, contextUrl);
    setImporting(false);
    if (result.ok) {
      manual.current.clear();
      setSource('room');
      room.current = result.room;
      setFollow(true);
      setFollowNote('');
      setRawTurns(result.turns);
    } else {
      setImportError(CHAT_IMPORT_MESSAGE[result.reason]);
    }
  };

  // 자동 이어 보기: 채팅방에서 가져온 뒤, 새 말이 오가면 몇 초 안에 코칭을 다시 계산한다.
  // 이미 허용된 권한으로만 읽고(창을 띄우지 않음), 사이드패널이 가려져 있으면 쉰다.
  useEffect(() => {
    const pinned = room.current;
    if (source !== 'room' || !follow || !rawTurns || !pinned) return;
    let stopped = false;
    let inFlight = false;
    let failures = 0;
    const tick = async () => {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const result = await readZetaRoom(names, pinned);
        if (stopped) return;
        if (!result.ok) {
          failures += 1;
          if (result.reason === 'room_changed' || result.reason === 'denied') {
            setFollow(false);
            setFollowNote(
              result.reason === 'denied'
                ? '채팅창 읽기 권한이 꺼져 따라가기를 멈췄어요'
                : '채팅방이 닫히거나 바뀌어 따라가기를 멈췄어요'
            );
          } else if (failures >= FOLLOW_FAIL_LIMIT) {
            setFollowNote('새 대화를 읽지 못하고 있어요. 마지막으로 읽은 대화 기준이에요');
          }
          return;
        }
        failures = 0;
        setFollowNote('');
        setRawTurns((prev) => {
          const sig = (list: ChatTurn[] | null) => (list ?? []).map((t) => `${t.speaker}:${t.name ?? ''}:${t.text}`).join('|');
          return sig(prev) === sig(result.turns) ? prev : result.turns;
        });
      } finally {
        inFlight = false;
      }
    };
    const id = window.setInterval(tick, FOLLOW_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [source, follow, names, rawTurns !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // 누를 때마다 나 → 대상 캐릭터 → (다인 플롯이면) 다른 캐릭터 → 나 순서로 돈다
  const flip = (t: ChatTurn, i: number) => {
    const order: Speaker[] = otherNames.length ? ['me', 'partner', 'other'] : ['me', 'partner'];
    const next = order[(order.indexOf(t.speaker) + 1) % order.length];
    manual.current.set(keys[i], next);
    setRawTurns((prev) => (prev ? [...prev] : prev));
  };

  const reset = () => {
    manual.current.clear();
    room.current = null;
    setRegisterOverride(null);
    setRawTurns(null);
    setDraft('');
    setImportError('');
    setFollowNote('');
  };

  const speakerLabel = (t: ChatTurn) => (t.speaker === 'me' ? selfName || '나' : t.speaker === 'other' ? (t.name ?? '다른 캐릭터') : characterName);
  const lines = report?.nextLines ?? [];
  const shownLine = lines[lineIdx % Math.max(1, lines.length)] ?? report?.nextLine ?? '';

  const nextLabel = report ? APPROACH_OPTIONS.find((o) => o.key === report.nextLineApproach)!.label : '';

  return (
    <Panel aria-labelledby="coach-title">
      <SectionTitle
        id="coach-title"
        className="mb-1"
        icon={<MessagesSquare className="h-4 w-4 text-primary-soft" aria-hidden="true" />}
      >
        대화 코칭
      </SectionTitle>

      {!turns ? (
        <>
          <p className="mb-3 text-xs leading-relaxed text-fg-3">
            방금 {josa(characterName, '이/가')} 보인 반응을 눌러 바로 답장 추천을 받거나, 대화 내용을 가져와 분석해 보세요. {SHORT_NOTICE.coach}
          </p>

          <div className="mb-3">
            <p className="mb-1.5 text-micro font-semibold text-fg-3">지금 어떤 상황인가요? (1클릭 즉시 코칭)</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SITUATIONS.map((item) => (
                <button
                  key={item.cue}
                  type="button"
                  onClick={() => quickAnalyzeCue(item)}
                  className="rounded-lg border border-line-strong bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-fg-2 transition-colors hover:border-primary/50 hover:bg-surface-3 hover:text-fg"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {importable && (
            <div className="mb-3">
              <button
                type="button"
                onClick={importFromRoom}
                disabled={importing}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-primary-soft/45 bg-primary/15 py-2 text-xs font-bold text-primary-soft transition-colors hover:bg-primary/25 disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {importing ? '대화 읽는 중…' : '지금 채팅방에서 가져오기'}
              </button>
              <p className="mt-1 text-micro leading-relaxed text-fg-4">
                처음 한 번만 채팅창 읽기 권한을 요청하며, 대화 원문은 어디에도 저장하지 않아요.
              </p>
              {importError && (
                <p role="alert" className="mt-1.5 text-xs text-warning">
                  {importError}
                </p>
              )}
            </div>
          )}

          <label htmlFor="coach-input" className="mb-1 block text-micro font-medium text-fg-3">
            또는 대화 붙여넣기 (캐릭터 마지막 1마디만 넣어도 바로 코칭해요)
          </label>
          <textarea
            id="coach-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(-CHAT_LOG_MAX_CHARS))}
            rows={4}
            placeholder={`${characterName}\n*창밖을 보다가 고개를 돌린다.* "왔어요?"`}
            className="field w-full resize-y px-3 py-2.5 text-xs leading-relaxed"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-micro tabular-nums text-fg-4">
                {draft.length.toLocaleString()} / {CHAT_LOG_MAX_CHARS.toLocaleString()}자
              </span>
              {!draft.trim() && (
                <button
                  type="button"
                  onClick={analyzeSample}
                  className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-micro font-semibold text-primary-soft transition-colors hover:bg-surface-3 hover:text-fg"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  예시 대화 체험
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={analyze}
              disabled={!draft.trim()}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              코칭 받기
            </button>
          </div>
        </>
      ) : (
        report && (
          <div className="mt-2 space-y-3">
            {/* 한 줄 결론 + 지표 */}
            <div className="rounded-xl bg-well p-3">
              <p className="text-body font-bold text-fg">{report.headline}</p>
              {!report.tooShort && (
                <p className="mt-1 text-micro text-fg-3">
                  방금 {characterName}: <span className="font-semibold text-fg-2">{report.lastPartnerCueLabel}</span>
                </p>
              )}
              <dl className="mt-2 grid grid-cols-4 gap-1 text-center">
                {[
                  { k: '분위기', v: report.mood.label, cls: MOOD_STYLE[report.mood.label] },
                  { k: '내 답 길이', v: `${report.myAvgLen}자`, cls: 'text-fg' },
                  { k: '질문', v: `${Math.round(report.questionRate * 100)}%`, cls: 'text-fg' },
                  { k: '*지문*', v: `${Math.round(report.actionRate * 100)}%`, cls: 'text-fg' },
                ].map((m) => (
                  <div key={m.k} className="rounded-lg bg-surface px-1 py-1.5">
                    <dt className="text-micro text-fg-4">{m.k}</dt>
                    <dd className={`text-xs font-bold tabular-nums ${m.cls}`}>{m.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {source === 'room' && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                <p className="flex items-center gap-1.5 text-xs text-fg-2">
                  <Radio className={`h-3.5 w-3.5 ${follow ? 'text-success' : 'text-fg-4'}`} aria-hidden="true" />
                  {followNote || (follow ? '이 채팅방의 새 메시지를 몇 초마다 다시 읽어요' : '자동 따라가기를 멈췄어요')}
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={follow}
                  onClick={() => {
                    setFollowNote('');
                    setFollow((v) => !v);
                  }}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  {follow ? '따라가기 멈추기' : '따라가기 켜기'}
                </button>
              </div>
            )}

            {report.lastSpeakerOther && (
              <p className="rounded-xl bg-well px-3 py-2 text-xs leading-relaxed text-fg-3">
                마지막으로 답한 캐릭터는 <span className="font-semibold text-fg-2">{report.lastSpeakerOther}</span>
                {hasBatchim(report.lastSpeakerOther) ? '이에요' : '예요'}.{' '}
                {josa(report.lastSpeakerOther, '을/를')} 기준으로 보려면 위 캐릭터 목록에서 {josa(report.lastSpeakerOther, '을/를')} 골라 주세요.
              </p>
            )}

            {report.strengths.length > 0 && (
              <ul className="space-y-1.5">
                {report.strengths.map((s) => (
                  <li key={s} className="flex gap-1.5 text-xs leading-relaxed text-fg-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                    {s}
                  </li>
                ))}
              </ul>
            )}

            {report.tips.length > 0 && (
              <ul className="space-y-2">
                {report.tips.map((t) => (
                  <li key={t.title} className="rounded-xl border border-line p-3">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-warning">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-fg-2">{t.body}</p>
                  </li>
                ))}
              </ul>
            )}

            {/* 다음 대사 */}
            <div className="rounded-xl border border-primary-soft/40 bg-primary/10 p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <ApproachEmblem approach={report.nextLineApproach} active />
                  <p className="truncate text-xs font-semibold text-primary-soft">다음 대사 · {nextLabel}</p>
                </div>
                <Segmented
                  label="추천 대사 말투"
                  size="sm"
                  value={report.register}
                  onChange={(v) => setRegisterOverride(v as SpeechRegister)}
                  options={[
                    { value: 'polite', label: '존댓말' },
                    { value: 'casual', label: '반말' },
                  ]}
                />
              </div>
              <p className="text-body text-fg" aria-live="polite">
                {shownLine}
              </p>
              <div className="mt-2 flex items-center justify-end gap-2">
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLineIdx((i) => (i + 1) % lines.length)}
                    className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
                  >
                    <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    다른 대사 ({(lineIdx % lines.length) + 1}/{lines.length})
                  </button>
                )}
                <CopyButton text={shownLine} label="대사 복사" variant="primary" size="sm" />
              </div>
            </div>

            {/* 나눈 결과 확인·수정 */}
            <details className="group rounded-xl border border-line">
              <summary className="flex cursor-pointer list-none items-start gap-1.5 px-3 py-2 text-xs text-fg-3 hover:text-fg">
                <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                <span>
                {source === 'room' ? '채팅방에서 ' : ''}대화 {turns.length}턴으로 나눴어요 (내 말 {report.myTurns} · {characterName} {report.partnerTurns}
                {report.otherTurns > 0 ? ` · 다른 캐릭터 ${report.otherTurns}` : ''}) — 말한 사람이 틀렸으면 눌러서 바꿔 주세요
                </span>
              </summary>
              <ol className="max-h-64 space-y-1 overflow-y-auto border-t border-line p-2">
                {turns.map((t, i) => (
                  <li key={t.id} className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => flip(t, i)}
                      aria-label={`${t.id + 1}번째 말: 지금 ${speakerLabel(t)}. 눌러서 바꾸기`}
                      className={`mt-0.5 w-14 shrink-0 truncate rounded-md px-1.5 py-0.5 text-micro font-semibold transition-colors ${
                        t.speaker === 'me'
                          ? 'bg-primary/25 text-primary-soft'
                          : t.speaker === 'other'
                            ? 'bg-well text-fg-4'
                            : 'bg-surface-2 text-fg-2'
                      }`}
                    >
                      {speakerLabel(t)}
                    </button>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-fg-3">{t.text}</p>
                  </li>
                ))}
              </ol>
            </details>

            <button
              type="button"
              onClick={reset}
              className="flex items-center gap-1 text-xs text-fg-3 transition-colors hover:text-fg"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              다른 대화 붙여넣기
            </button>
          </div>
        )
      )}
    </Panel>
  );
};
