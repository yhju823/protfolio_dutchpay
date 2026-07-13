"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Person, Round, RoundParticipant, SettlementState } from "@/types/settlement";

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const initialPeople: Person[] = [
  { id: "person-minsu", name: "민수" },
  { id: "person-younghee", name: "영희" },
  { id: "person-chulsu", name: "철수" },
];

const firstRoundId = "round-1";
const fixedRoundUnit = 10;
const storageKey = "dutchpay-v2";
const legacyStorageKey = "dutchpay-v1";

const makeParticipants = (people: Person[]): RoundParticipant[] =>
  people.map((person) => ({ personId: person.id, present: true, extra: 0 }));

function makeInitialState(): SettlementState {
  const people = initialPeople.map((person) => ({ ...person }));
  return {
    people,
    rounds: [
      {
        id: firstRoundId,
        name: "1차",
        storeName: "홍대 포차",
        total: 47000,
        servicePct: 0,
        participants: makeParticipants(people),
      },
    ],
    activeRoundId: firstRoundId,
    settings: {
      roundUnit: fixedRoundUnit,
      treasurerId: null,
      account: "카카오뱅크 3333-01-1234567",
    },
  };
}

function renumberRounds(rounds: Round[]): Round[] {
  return rounds.map((round, index) => ({
    ...round,
    name: `${index + 1}차`,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function nonNegativeInteger(value: unknown): number {
  return Math.max(0, Math.round(safeNumber(value)));
}

function readPeople(value: unknown): Person[] | null {
  if (!Array.isArray(value)) return null;

  const seen = new Set<string>();
  const people: Person[] = [];
  value.forEach((entry) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.name !== "string") return;
    if (seen.has(entry.id)) return;
    seen.add(entry.id);
    people.push({ id: entry.id, name: entry.name });
  });
  return people;
}

function readRoundBase(value: Record<string, unknown>, index: number) {
  return {
    id: typeof value.id === "string" && value.id ? value.id : `round-${index + 1}`,
    name: `${index + 1}차`,
    storeName: typeof value.storeName === "string" ? value.storeName : "",
    total: nonNegativeInteger(value.total),
    servicePct: nonNegativeInteger(value.servicePct),
  };
}

function readSettings(value: unknown, people: Person[]): SettlementState["settings"] {
  const settings = isRecord(value) ? value : {};
  const treasurerId = typeof settings.treasurerId === "string" ? settings.treasurerId : null;
  return {
    roundUnit: fixedRoundUnit,
    treasurerId: people.some((person) => person.id === treasurerId) ? treasurerId : null,
    account: typeof settings.account === "string" ? settings.account : "",
  };
}

function finalizeState(
  value: Record<string, unknown>,
  people: Person[],
  rounds: Round[],
): SettlementState {
  if (rounds.length === 0) return makeInitialState();
  const activeRoundId =
    typeof value.activeRoundId === "string" && rounds.some((round) => round.id === value.activeRoundId)
      ? value.activeRoundId
      : rounds[0].id;

  return {
    people,
    rounds: renumberRounds(rounds),
    activeRoundId,
    settings: readSettings(value.settings, people),
  };
}

function migrateModernState(value: Record<string, unknown>, people: Person[]): SettlementState | null {
  if (!Array.isArray(value.rounds)) return null;
  const rounds = value.rounds.flatMap((entry, index): Round[] => {
    if (!isRecord(entry) || !Array.isArray(entry.participants)) return [];
    const participantMap = new Map<string, RoundParticipant>();
    entry.participants.forEach((participant) => {
      if (!isRecord(participant) || typeof participant.personId !== "string") return;
      if (participantMap.has(participant.personId)) return;
      participantMap.set(participant.personId, {
        personId: participant.personId,
        present: typeof participant.present === "boolean" ? participant.present : true,
        extra: nonNegativeInteger(participant.extra),
      });
    });
    return [{
      ...readRoundBase(entry, index),
      participants: people.map((person) =>
        participantMap.get(person.id) ?? { personId: person.id, present: true, extra: 0 },
      ),
    }];
  });
  return finalizeState(value, people, rounds);
}

function migrateLegacyState(value: Record<string, unknown>): SettlementState | null {
  if (!Array.isArray(value.rounds)) return null;
  const legacyRounds = value.rounds.filter(isRecord);
  if (!legacyRounds.some((round) => Array.isArray(round.members))) return null;

  const people: Person[] = [];
  const seen = new Set<string>();
  legacyRounds.forEach((round) => {
    if (!Array.isArray(round.members)) return;
    round.members.forEach((member) => {
      if (!isRecord(member) || typeof member.id !== "string" || seen.has(member.id)) return;
      seen.add(member.id);
      people.push({ id: member.id, name: typeof member.name === "string" ? member.name : "" });
    });
  });

  const rounds = legacyRounds.map((round, index): Round => {
    const members = Array.isArray(round.members) ? round.members.filter(isRecord) : [];
    const membersById = new Map(
      members
        .filter((member) => typeof member.id === "string")
        .map((member) => [member.id as string, member]),
    );
    return {
      ...readRoundBase(round, index),
      participants: people.map((person) => {
        const member = membersById.get(person.id);
        return {
          personId: person.id,
          present: Boolean(member),
          extra: member ? nonNegativeInteger(member.extra) : 0,
        };
      }),
    };
  });
  return finalizeState(value, people, rounds);
}

export function migratePersistedState(persisted: unknown): SettlementState {
  if (!isRecord(persisted)) return makeInitialState();

  try {
    const people = readPeople(persisted.people);
    if (people) {
      const modern = migrateModernState(persisted, people);
      if (modern) return modern;
    }
    return migrateLegacyState(persisted) ?? makeInitialState();
  } catch {
    return makeInitialState();
  }
}

export interface SettlementStore extends SettlementState {
  addRound: () => void;
  removeRound: (roundId: string) => void;
  setActiveRound: (roundId: string) => void;
  updateRound: (roundId: string, patch: Partial<Omit<Round, "id" | "participants">>) => void;
  addPerson: () => string;
  removePerson: (personId: string) => void;
  renamePerson: (personId: string, name: string) => void;
  toggleAttendance: (roundId: string, personId: string) => void;
  setParticipantExtra: (roundId: string, personId: string, extra: number) => void;
  setAllPresent: (roundId: string, present: boolean) => void;
  copyAttendanceFrom: (roundId: string, sourceRoundId: string) => void;
  setTreasurer: (personId: string | null) => void;
  setAccount: (account: string) => void;
}

const initialState = makeInitialState();

export const useSettlementStore = create<SettlementStore>()(
  persist(
    (set) => ({
      ...initialState,
      addRound: () =>
        set((state) => {
          const id = makeId();
          return {
            rounds: renumberRounds([
              ...state.rounds,
              {
                id,
                name: `${state.rounds.length + 1}차`,
                storeName: "",
                total: 0,
                servicePct: 0,
                participants: makeParticipants(state.people),
              },
            ]),
            activeRoundId: id,
          };
        }),
      removeRound: (roundId) =>
        set((state) => {
          if (state.rounds.length === 1) return state;
          const rounds = renumberRounds(state.rounds.filter((round) => round.id !== roundId));
          return {
            rounds,
            activeRoundId: state.activeRoundId === roundId ? rounds[0].id : state.activeRoundId,
          };
        }),
      setActiveRound: (activeRoundId) => set({ activeRoundId }),
      updateRound: (roundId, patch) =>
        set((state) => ({
          rounds: state.rounds.map((round) => (round.id === roundId ? { ...round, ...patch } : round)),
        })),
      addPerson: () => {
        const id = makeId();
        set((state) => ({
          people: [...state.people, { id, name: "" }],
          rounds: state.rounds.map((round) => ({
            ...round,
            participants: [...round.participants, { personId: id, present: true, extra: 0 }],
          })),
        }));
        return id;
      },
      removePerson: (personId) =>
        set((state) => ({
          people: state.people.filter((person) => person.id !== personId),
          rounds: state.rounds.map((round) => ({
            ...round,
            participants: round.participants.filter((participant) => participant.personId !== personId),
          })),
          settings:
            state.settings.treasurerId === personId
              ? { ...state.settings, treasurerId: null }
              : state.settings,
        })),
      renamePerson: (personId, name) =>
        set((state) => ({
          people: state.people.map((person) => (person.id === personId ? { ...person, name } : person)),
        })),
      toggleAttendance: (roundId, personId) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? {
                  ...round,
                  participants: round.participants.map((participant) =>
                    participant.personId === personId
                      ? { ...participant, present: !participant.present }
                      : participant,
                  ),
                }
              : round,
          ),
        })),
      setParticipantExtra: (roundId, personId, extra) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? {
                  ...round,
                  participants: round.participants.map((participant) =>
                    participant.personId === personId
                      ? { ...participant, extra: nonNegativeInteger(extra) }
                      : participant,
                  ),
                }
              : round,
          ),
        })),
      setAllPresent: (roundId, present) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? {
                  ...round,
                  participants: round.participants.map((participant) => ({ ...participant, present })),
                }
              : round,
          ),
        })),
      copyAttendanceFrom: (roundId, sourceRoundId) =>
        set((state) => {
          const source = state.rounds.find((round) => round.id === sourceRoundId);
          if (!source) return state;
          const attendance = new Map(
            source.participants.map((participant) => [participant.personId, participant.present]),
          );
          return {
            rounds: state.rounds.map((round) =>
              round.id === roundId
                ? {
                    ...round,
                    participants: round.participants.map((participant) => ({
                      ...participant,
                      present: attendance.get(participant.personId) ?? participant.present,
                    })),
                  }
                : round,
            ),
          };
        }),
      setTreasurer: (treasurerId) =>
        set((state) => ({ settings: { ...state.settings, treasurerId } })),
      setAccount: (account) => set((state) => ({ settings: { ...state.settings, account } })),
    }),
    {
      name: storageKey,
      version: 2,
      storage: createJSONStorage(() => ({
        getItem: (name) =>
          localStorage.getItem(name) ?? (name === storageKey ? localStorage.getItem(legacyStorageKey) : null),
        setItem: (name, value) => localStorage.setItem(name, value),
        removeItem: (name) => localStorage.removeItem(name),
      })),
      skipHydration: true,
      partialize: (state) => ({
        people: state.people,
        rounds: state.rounds,
        activeRoundId: state.activeRoundId,
        settings: { ...state.settings, roundUnit: fixedRoundUnit },
      }),
      migrate: (persisted) => migratePersistedState(persisted),
      merge: (persisted, current) => ({
        ...current,
        ...migratePersistedState(persisted),
      }),
    },
  ),
);
