export interface Member {
  id: string;
  name: string;
  weight: number;
  extra: number;
}

export interface Round {
  id: string;
  name: string;
  storeName: string;
  total: number;
  servicePct: number;
  members: Member[];
}

export type RoundUnit = 0 | 10 | 1000;

export interface Settings {
  roundUnit: RoundUnit;
  treasurerId: string | null;
  account: string;
}

export interface SettlementState {
  rounds: Round[];
  activeRoundId: string;
  settings: Settings;
}

export interface MemberRoundShare {
  roundId: string;
  roundName: string;
  amount: number;
}

export interface MemberResult {
  memberId: string;
  name: string;
  rawAmount: number;
  finalAmount: number;
  isTreasurer: boolean;
  breakdown: MemberRoundShare[];
}

export interface RoundSummary {
  roundId: string;
  roundName: string;
  storeName: string;
  total: number;
}

export interface SettlementResult {
  grandTotal: number;
  perMember: MemberResult[];
  roundedExtra: number;
  rounds: RoundSummary[];
}
