"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Member, Round, SettlementState } from "@/types/settlement";

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const initialMembers: Member[] = [
  { id: "member-minsu", name: "민수", weight: 1, extra: 0 },
  { id: "member-younghee", name: "영희", weight: 1, extra: 0 },
  { id: "member-chulsu", name: "철수", weight: 1, extra: 0 },
];

const firstRoundId = "round-1";
const fixedRoundUnit = 10;

interface SettlementStore extends SettlementState {
  addRound: () => void;
  removeRound: (roundId: string) => void;
  setActiveRound: (roundId: string) => void;
  updateRound: (roundId: string, patch: Partial<Omit<Round, "id" | "members">>) => void;
  addMember: (roundId: string) => void;
  removeMember: (roundId: string, memberId: string) => void;
  updateMember: (roundId: string, memberId: string, patch: Partial<Omit<Member, "id">>) => void;
  setTreasurer: (memberId: string | null) => void;
  setAccount: (account: string) => void;
}

export const useSettlementStore = create<SettlementStore>()(
  persist(
    (set) => ({
      rounds: [
        {
          id: firstRoundId,
          name: "1차",
          storeName: "홍대 포차",
          total: 47000,
          servicePct: 0,
          members: initialMembers,
        },
      ],
      activeRoundId: firstRoundId,
      settings: {
        roundUnit: fixedRoundUnit,
        treasurerId: initialMembers[2].id,
        account: "카카오뱅크 3333-01-1234567",
      },
      addRound: () =>
        set((state) => {
          const baseMembers = state.rounds[0]?.members ?? [];
          const id = makeId();
          return {
            rounds: [
              ...state.rounds,
              {
                id,
                name: `${state.rounds.length + 1}차`,
                storeName: "",
                total: 0,
                servicePct: 0,
                members: baseMembers.map((member) => ({ ...member, weight: 1, extra: 0 })),
              },
            ],
            activeRoundId: id,
          };
        }),
      removeRound: (roundId) =>
        set((state) => {
          if (state.rounds.length === 1) return state;
          const rounds = state.rounds.filter((round) => round.id !== roundId);
          return {
            rounds,
            activeRoundId: state.activeRoundId === roundId ? rounds[0].id : state.activeRoundId,
          };
        }),
      setActiveRound: (roundId) => set({ activeRoundId: roundId }),
      updateRound: (roundId, patch) =>
        set((state) => ({
          rounds: state.rounds.map((round) => (round.id === roundId ? { ...round, ...patch } : round)),
        })),
      addMember: (roundId) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? {
                  ...round,
                  members: [...round.members, { id: makeId(), name: "", weight: 1, extra: 0 }],
                }
              : round,
          ),
        })),
      removeMember: (roundId, memberId) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? { ...round, members: round.members.filter((member) => member.id !== memberId) }
              : round,
          ),
          settings:
            state.settings.treasurerId === memberId
              ? { ...state.settings, treasurerId: null }
              : state.settings,
        })),
      updateMember: (roundId, memberId, patch) =>
        set((state) => ({
          rounds: state.rounds.map((round) =>
            round.id === roundId
              ? {
                  ...round,
                  members: round.members.map((member) =>
                    member.id === memberId ? { ...member, ...patch } : member,
                  ),
                }
              : round,
          ),
        })),
      setTreasurer: (treasurerId) =>
        set((state) => ({ settings: { ...state.settings, treasurerId } })),
      setAccount: (account) => set((state) => ({ settings: { ...state.settings, account } })),
    }),
    {
      name: "dutchpay-v1",
      skipHydration: true,
      partialize: (state) => ({
        rounds: state.rounds,
        activeRoundId: state.activeRoundId,
        settings: { ...state.settings, roundUnit: fixedRoundUnit },
      }),
      merge: (persisted, current) => {
        const persistedState = persisted as Partial<SettlementState> | undefined;
        return {
          ...current,
          ...persistedState,
          settings: {
            ...current.settings,
            ...persistedState?.settings,
            roundUnit: fixedRoundUnit,
          },
        };
      },
    },
  ),
);
