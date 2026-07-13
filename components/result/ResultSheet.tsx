"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { SummaryView } from "@/components/summary/SummaryView";
import { formatKRW } from "@/lib/format";
import { createShareText } from "@/lib/share";
import type { SettlementResult } from "@/types/settlement";
import { useSettlementStore } from "@/store/useSettlementStore";

function AnimatedKRW({ value, className = "" }: { value: number; className?: string }) {
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, { stiffness: 180, damping: 24 });
  const display = useTransform(spring, (latest) => formatKRW(latest));

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  return <motion.span className={className}>{display}</motion.span>;
}

export function ResultSheet({ result }: { result: SettlementResult }) {
  const state = useSettlementStore();
  const [expanded, setExpanded] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [copied, setCopied] = useState(false);
  const collectedTotal = result.perMember.reduce((sum, member) => sum + member.finalAmount, 0);
  const memberCount = result.perMember.length;
  const suggestedAmount = result.perMember.find((member) => !member.isTreasurer)?.finalAmount ?? result.perMember[0]?.finalAmount ?? 0;
  const balanceText = result.roundedExtra > 0
    ? `올림 초과 ${formatKRW(result.roundedExtra)}`
    : result.shortfall > 0
      ? `미배정 ${formatKRW(result.shortfall)}`
      : "합계 일치";

  const copyShareText = async () => {
    const text = createShareText(state, result);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Fall back to clipboard when native share is cancelled or unavailable.
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <motion.section
        className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px] border-t-2 border-dashed border-[color:var(--line)] bg-[color:var(--paper)] p-3 shadow-[0_-8px_0_rgba(33,28,20,.05)]"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1, height: expanded ? "auto" : 94 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <div className="receipt-cut mb-2 h-px" />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <button
            type="button"
            className="focus-ring min-w-0 text-left"
            aria-expanded={expanded}
            aria-controls="settlement-details"
            onClick={() => setExpanded((value) => !value)}
          >
            <p className="display-font text-[11px] text-[color:var(--ink-dim)]">
              10원 올림 · {memberCount}명 <span aria-hidden="true">{expanded ? "▾" : "▴"}</span>
            </p>
            <p className="mt-1 truncate">
              <span className="text-sm font-bold text-[color:var(--ink-dim)]">1인당 </span>
              <AnimatedKRW
                value={suggestedAmount}
                className="display-font text-lg font-medium text-[color:var(--stamp)]"
              />
            </p>
          </button>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="px-3"
              onClick={() => setShowSummary(true)}
            >
              정산표 보기
            </Button>
            <Button className="px-3" onClick={copyShareText}>
              {copied ? "완료" : "공유"}
            </Button>
          </div>
        </div>
        <motion.div
          id="settlement-details"
          className="overflow-hidden"
          animate={{ height: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }}
          transition={{ duration: 0.22 }}
        >
          <div className="mt-4 border-t border-dashed border-[color:var(--line)] pt-3">
            <div className="mb-3 flex items-center justify-between text-xs text-[color:var(--ink-dim)]">
              <span>전체 합계 {formatKRW(collectedTotal)}</span>
              <span className={result.shortfall > 0 ? "font-black text-[color:var(--stamp)]" : ""}>
                {balanceText}
              </span>
            </div>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {result.perMember.map((member) => (
                <div
                  key={member.memberId}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-dashed border-[color:var(--line)] px-1 py-2.5 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {member.name}
                      {member.isTreasurer ? <span className="ml-2 text-xs text-[color:var(--seal)]">총무</span> : null}
                    </p>
                    {member.rawAmount !== member.finalAmount ? (
                      <p className="mt-0.5 text-xs text-[color:var(--ink-dim)]">원금 {formatKRW(member.rawAmount)}</p>
                    ) : null}
                  </div>
                  <AnimatedKRW
                    value={member.finalAmount}
                    className="display-font text-sm text-[color:var(--ink)]"
                  />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.section>
      {showSummary ? <SummaryView result={result} state={state} onClose={() => setShowSummary(false)} /> : null}
    </>
  );
}
