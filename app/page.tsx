"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AttendeeCard } from "@/components/attendee/AttendeeCard";
import { StoreTotalCard } from "@/components/input/StoreTotalCard";
import { ResultSheet } from "@/components/result/ResultSheet";
import { RoundTabs } from "@/components/round/RoundTabs";
import { SettleOptions } from "@/components/settle/SettleOptions";
import { MakerFooter } from "@/components/ui/MakerFooter";
import { calculateAll } from "@/lib/settlement/calculate";
import { formatKRW } from "@/lib/format";
import { useSettlementStore } from "@/store/useSettlementStore";

export default function Home() {
  const [hydrated, setHydrated] = useState(false);
  const state = useSettlementStore();

  useEffect(() => {
    Promise.resolve(useSettlementStore.persist.rehydrate()).finally(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return (
      <main className="app-shell">
        <div className="mb-5 border-y border-dashed border-[color:var(--line)] py-4">
          <div className="h-4 w-20 bg-[color:var(--paper-2)]" />
          <div className="mt-4 h-10 w-44 bg-[color:var(--paper-2)]" />
          <div className="mt-4 h-20 bg-[color:var(--paper-2)]" />
        </div>
        <div className="space-y-4">
          <div className="card h-32 animate-pulse" />
          <div className="card h-56 animate-pulse" />
          <div className="card h-32 animate-pulse" />
        </div>
        <MakerFooter className="mt-8" />
      </main>
    );
  }

  const result = calculateAll(state);
  const memberCount = result.perMember.length;
  const suggestedAmount = result.perMember.find((member) => !member.isTreasurer)?.finalAmount ?? result.perMember[0]?.finalAmount ?? 0;
  const activeRound = state.rounds.find((round) => round.id === state.activeRoundId) ?? state.rounds[0];
  const activeCount = activeRound?.participants.filter((participant) => participant.present).length ?? memberCount;
  const receiptNo = `No.${new Date().getMonth() + 1}${new Date().getDate()}`;

  return (
    <main className="app-shell">
      <header className="mb-4 bg-[color:var(--paper)] px-1 py-3 text-center">
        <div className="receipt-cut mb-4 h-px" />
        <div className="display-font flex items-center justify-between text-[11px] uppercase tracking-[.12em] text-[color:var(--ink-dim)]">
          <span>DUTCHPAY RECEIPT</span>
          <span>{receiptNo}</span>
        </div>
        <h1 className="brand-font mt-4 text-[42px] leading-none text-[color:var(--ink)]">
          {activeRound?.storeName.trim() || "N빵 전표"}
        </h1>
        <p className="mt-2 text-xs text-[color:var(--ink-dim)]">금액과 이름만 넣으면 바로 정산표를 만들어요</p>

        <div className="my-5 grid gap-2 border-y border-dashed border-[color:var(--line)] py-4">
          <div className="display-font grid grid-cols-[1fr_auto] text-sm">
            <span className="text-left text-[color:var(--ink-dim)]">총 결제금액</span>
            <span>{formatKRW(activeRound?.total ?? result.grandTotal)}</span>
          </div>
          <div className="display-font grid grid-cols-[1fr_auto] text-sm">
            <span className="text-left text-[color:var(--ink-dim)]">나눌 사람</span>
            <span>{activeCount}명</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-black text-[color:var(--ink-dim)]">1인당</p>
          <p className="display-font mt-1 text-[42px] font-medium leading-none text-[color:var(--stamp)]">
            {formatKRW(suggestedAmount)}
          </p>
          <p className="mt-2 text-xs text-[color:var(--ink-dim)]">
            총 {formatKRW(result.grandTotal)} · {memberCount}명 · 10원 올림
          </p>
        </div>
        <div className="receipt-cut mt-5 h-px" />
      </header>

      <motion.div
        className="space-y-4"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.06 } },
        }}
      >
        {[RoundTabs, StoreTotalCard, AttendeeCard, SettleOptions].map((Component, index) => (
          <motion.section
            key={index}
            variants={{
              hidden: { opacity: 0, y: 14 },
              show: { opacity: 1, y: 0 },
            }}
          >
            <Component />
          </motion.section>
        ))}
      </motion.div>

      <footer className="mt-8 border-t border-dashed border-[color:var(--line)] pt-4">
        <MakerFooter />
      </footer>

      <ResultSheet result={result} />
    </main>
  );
}
