"use client";

import { formatKRW } from "@/lib/format";
import { MakerFooter } from "@/components/ui/MakerFooter";
import type { SettlementResult, SettlementState } from "@/types/settlement";

interface SummaryViewProps {
  result: SettlementResult;
  state: SettlementState;
  onClose: () => void;
}

function formatDate(date = new Date()): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function compactNumber(value: number): string {
  return Math.round(value).toLocaleString("ko-KR");
}

function getDensity(count: number): {
  panelPadding: string;
  rowPadding: string;
  formulaText: string;
  titleText: string;
  gap: string;
} {
  if (count > 10) {
    return {
      panelPadding: "p-4",
      rowPadding: "py-1.5",
      formulaText: "text-[9px]",
      titleText: "text-lg",
      gap: "gap-2",
    };
  }
  if (count > 6) {
    return {
      panelPadding: "p-5",
      rowPadding: "py-2",
      formulaText: "text-[10px]",
      titleText: "text-xl",
      gap: "gap-3",
    };
  }
  return {
    panelPadding: "p-6",
    rowPadding: "py-2.5",
    formulaText: "text-[10px]",
    titleText: "text-2xl",
    gap: "gap-4",
  };
}

export function SummaryView({ result, state, onClose }: SummaryViewProps) {
  const visibleMembers = result.perMember.filter((member) => member.breakdown.length > 0);
  const density = getDensity(visibleMembers.length);
  const stores = result.rounds
    .map((round) => round.storeName.trim() || round.roundName)
    .filter(Boolean);
  const title = stores.length > 0 ? stores.join(" · ") : "모임 정산";
  const account = state.settings.account.trim();

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[color:var(--paper-2)] px-4 py-4 text-[color:var(--ink)]">
      <div className="mx-auto max-w-[430px]">
        <div className="mb-2 flex justify-end">
          <button
            className="focus-ring rounded-full border border-dashed border-[color:var(--line)] bg-transparent px-3 text-sm text-[color:var(--ink-dim)]"
            onClick={onClose}
            aria-label="정산표 닫기"
          >
            닫기
          </button>
        </div>

        <section className={`bg-[color:var(--paper)] ${density.panelPadding} shadow-[var(--shadow)]`}>
          <div className="receipt-cut mb-4 h-px" />
          <header className="mb-5 text-center">
            <p className="display-font text-[11px] uppercase tracking-[.26em] text-[color:var(--ink-dim)]">
              dutchpay receipt
            </p>
            <h2 className={`${density.titleText} brand-font mt-2 leading-tight text-[color:var(--ink)]`}>
              ◈ 정 산 영 수 증 ◈
            </h2>
            <p className="display-font mt-2 text-[11px] text-[color:var(--ink-dim)]">
              {formatDate()} · {visibleMembers.length}명
            </p>
            <p className="mt-3 text-sm font-black leading-5">{title}</p>
          </header>

          <div className={`grid ${density.gap} border-y border-dashed border-[color:var(--line)] py-4`}>
            {result.rounds.map((round) => {
              const roundName = round.storeName.trim() || round.roundName;
              return (
                <div key={round.roundId} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                  <span className="truncate text-[color:var(--ink)]">{roundName}</span>
                  <span className="display-font text-sm font-medium text-[color:var(--stamp)]">
                    {compactNumber(round.total)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5">
            <div className={`grid ${density.gap}`}>
              {visibleMembers.map((member) => {
                const formula = member.breakdown.map((share) => compactNumber(share.amount)).join(" + ");
                const showFormula = member.breakdown.length > 1;
                return (
                  <div
                    key={member.memberId}
                    className={`border-b border-dashed border-[color:var(--line)] last:border-b-0 ${density.rowPadding}`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate font-bold">
                        {member.name}
                        {member.isTreasurer ? (
                          <span className="ml-2 inline-block rounded-full bg-white/[.08] px-2 py-0.5 align-middle text-[10px] text-[color:var(--text-dim)]">
                            총무
                          </span>
                        ) : null}
                      </p>
                      <span className="display-font shrink-0 font-medium text-[color:var(--stamp)]">
                        {compactNumber(member.finalAmount)}
                      </span>
                    </div>
                    {showFormula ? (
                      <p className={`${density.formulaText} display-font mt-1 text-right leading-4 text-[color:var(--ink-dim)]`}>
                        {formula} = {compactNumber(member.finalAmount)}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <footer className="mt-5 border-t-[3px] border-double border-[color:var(--ink)] pt-4 text-xs text-[color:var(--ink-dim)]">
            <div className="display-font mb-4 grid grid-cols-[1fr_auto] items-baseline text-sm">
              <span>합계</span>
              <span className="text-lg font-medium text-[color:var(--stamp)]">{formatKRW(result.grandTotal)}</span>
            </div>
            {result.shortfall > 0 ? (
              <div className="display-font mb-3 grid grid-cols-[1fr_auto] items-baseline font-black text-[color:var(--stamp)]">
                <span>미배정</span>
                <span>{formatKRW(result.shortfall)}</span>
              </div>
            ) : null}
            {account ? <p className="truncate">▶ 입금 : {account}</p> : null}
            <div className="my-4 flex h-9 items-end justify-center gap-[3px]" aria-hidden="true">
              {Array.from({ length: 28 }).map((_, index) => (
                <span
                  key={index}
                  className="block bg-[color:var(--ink)]"
                  style={{ width: index % 5 === 0 ? 3 : 1, height: index % 4 === 0 ? 32 : index % 3 === 0 ? 24 : 18 }}
                />
              ))}
            </div>
            <p className="text-center">— 오늘도 잘 마셨습니다 :) —</p>
            <MakerFooter className="mt-2" />
          </footer>
          <div className="receipt-cut mt-4 h-px" />
        </section>
      </div>
    </div>
  );
}
