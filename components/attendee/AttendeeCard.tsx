"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { NumberInput } from "@/components/ui/NumberInput";
import { TextInput } from "@/components/ui/TextInput";
import { formatKRW } from "@/lib/format";
import { useSettlementStore } from "@/store/useSettlementStore";

export function AttendeeCard() {
  const {
    people,
    rounds,
    activeRoundId,
    settings,
    addPerson,
    removePerson,
    renamePerson,
    toggleAttendance,
    setParticipantExtra,
    setAllPresent,
    copyAttendanceFrom,
  } = useSettlementStore();
  const [editing, setEditing] = useState(false);
  const [showExtras, setShowExtras] = useState(false);
  const [pendingFocusId, setPendingFocusId] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const activeRoundIndex = rounds.findIndex((round) => round.id === activeRoundId);
  const round = rounds[activeRoundIndex] ?? rounds[0];
  const previousRound = activeRoundIndex > 0 ? rounds[activeRoundIndex - 1] : null;

  useEffect(() => {
    if (!editing || !pendingFocusId) return;
    const input = inputRefs.current[pendingFocusId];
    if (!input) return;
    input.focus();
    setPendingFocusId(null);
  }, [editing, pendingFocusId, people]);

  if (!round) return null;

  const participants = new Map(
    round.participants.map((participant) => [participant.personId, participant]),
  );
  const presentPeople = people.filter((person) => participants.get(person.id)?.present);
  const allPresent = people.length > 0 && presentPeople.length === people.length;
  const addAndFocusPerson = () => {
    const lastPerson = people[people.length - 1];
    if (lastPerson && lastPerson.name.trim().length === 0) {
      setEditing(true);
      setPendingFocusId(lastPerson.id);
      return;
    }
    const personId = addPerson();
    setEditing(true);
    setPendingFocusId(personId);
  };
  const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    addAndFocusPerson();
  };

  return (
    <section className="card px-1 py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="display-font text-[12px] font-medium uppercase tracking-[.14em] text-[color:var(--ink-dim)]">
          people / {presentPeople.length}명 참석
        </h2>
        <button
          type="button"
          className={`focus-ring min-h-9 shrink-0 rounded-full border px-3 text-xs font-black transition ${
            editing
              ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-[color:var(--paper)]"
              : "border-dashed border-[color:var(--line)] text-[color:var(--ink-dim)]"
          }`}
          aria-pressed={editing}
          onClick={() => setEditing((value) => !value)}
        >
          명단 편집
        </button>
      </div>

      {editing ? (
        <div className="space-y-3">
          <p className="text-[11px] leading-4 text-[color:var(--ink-dim)]">
            여기서 바꾼 이름과 사람은 모든 차수에 함께 반영됩니다.
          </p>
          <div className="space-y-2">
            {people.map((person) => (
              <div key={person.id} className="grid grid-cols-[minmax(0,1fr)_44px] gap-2">
                <TextInput
                  ref={(input) => {
                    inputRefs.current[person.id] = input;
                  }}
                  value={person.name}
                  placeholder="🧑 이름"
                  aria-label="참가자 이름"
                  onChange={(event) => renamePerson(person.id, event.target.value)}
                  onKeyDown={handleNameKeyDown}
                />
                <Button
                  variant="danger"
                  className="px-0 text-lg"
                  onClick={() => removePerson(person.id)}
                  aria-label={`${person.name.trim() || "이름 없는 참가자"} 삭제`}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <Button variant="ghost" className="w-full border-dashed" onClick={addAndFocusPerson}>
            + 사람 추가
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {people.map((person) => {
              const participant = participants.get(person.id);
              const present = participant?.present ?? false;
              const name = person.name.trim() || "이름 없음";
              return (
                <button
                  key={person.id}
                  type="button"
                  className={`focus-ring min-h-11 rounded-full border px-3 py-2 text-sm font-black transition ${
                    present
                      ? "border-[color:var(--ink)] bg-[color:var(--ink)] text-[color:var(--paper)]"
                      : "border-dashed border-[color:var(--line)] bg-transparent text-[color:var(--ink-dim)]"
                  }`}
                  aria-pressed={present}
                  aria-label={`${name} ${present ? "참석" : "불참"}`}
                  onClick={() => toggleAttendance(round.id, person.id)}
                >
                  <span>{name}</span>
                  {settings.treasurerId === person.id ? (
                    <span className="ml-1.5 rounded-full bg-white/[.14] px-1.5 py-0.5 text-[9px]">총무</span>
                  ) : null}
                  {(participant?.extra ?? 0) > 0 ? (
                    <span className="display-font ml-1.5 text-[9px] opacity-75">
                      +{formatKRW(participant?.extra ?? 0)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {presentPeople.length === 0 && round.total > 0 ? (
            <p className="text-xs font-black leading-5 text-[color:var(--stamp)]" role="alert">
              이 차수는 참석자가 없어 {formatKRW(round.total)}이 배정되지 않아요.
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="ghost"
              className="border-dashed px-2 text-xs"
              onClick={() => setAllPresent(round.id, !allPresent)}
            >
              {allPresent ? "전원 해제" : "전원 참석"}
            </Button>
            <Button
              variant="ghost"
              className="border-dashed px-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!previousRound}
              onClick={() => previousRound && copyAttendanceFrom(round.id, previousRound.id)}
            >
              직전 차수 인원 복사
            </Button>
          </div>

          <button
            type="button"
            className="focus-ring min-h-11 w-full border-t border-dashed border-[color:var(--line)] pt-3 text-left text-xs font-black text-[color:var(--ink-dim)]"
            aria-expanded={showExtras}
            onClick={() => setShowExtras((value) => !value)}
          >
            {showExtras ? "▾" : "▸"} 개별 금액 입력
          </button>

          {showExtras ? (
            <div className="space-y-2 border-l-2 border-[color:var(--line)] pl-3">
              {presentPeople.length > 0 ? presentPeople.map((person) => {
                const participant = participants.get(person.id);
                return (
                  <div key={person.id} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3">
                    <span className="truncate text-sm font-bold">{person.name.trim() || "이름 없음"}</span>
                    <NumberInput
                      value={participant?.extra ?? 0}
                      suffix="원"
                      placeholder="0"
                      ariaLabel={`${person.name.trim() || "이름 없음"} 개별 금액`}
                      onChange={(extra) => setParticipantExtra(round.id, person.id, extra)}
                    />
                  </div>
                );
              }) : (
                <p className="py-2 text-xs text-[color:var(--ink-dim)]">참석자가 없습니다.</p>
              )}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
