"use client";

// components/raise/connectivity/DspPagesCheck.tsx
//
// "IS ANY SPECIFIC PAGE OF dsp.com NOT OPENING?" as step cards (the rules and the words of the log: lib/dsp-pages.ts), asked by the Network / DSP.COM check when every item opens.
//   3  the question: no / Universal Search does not open / another page does not open
//   Universal Search -> 4 download SAPLIFELINE (the same file the SAP GUI install check gives) and run it as administrator, 5 does it open now?
//   another page     -> 4 clear the browser history, 5 set the proxy Exceptions as per the guide, 6 (restart the PC if wished) do the pages open now?
// The steps of a remedy stand on the screen together, so they share one group: the first one not followed yet is the bright one, and closing a guide (or pressing the download) sends the glow on to the next (lib/step-flow.ts, useGuideProgress).

import { Globe, Search, SearchX } from "lucide-react";
import { OutcomeGroup } from "@/components/raise/outcome";
import { ChoiceCard } from "@/components/raise/connectivity/PowerQuestions";
import { DownloadButton } from "@/components/raise/DownloadButton";
import { StepCard } from "@/components/raise/shared/StepCard";
import { ClearHistoryStep, ProxyExceptionsStep } from "@/components/raise/shared/BrowserFixSteps";
import { ResumeAssurance } from "@/components/raise/resume/ResumeAssurance";
import { PAGES_NONE, PAGES_OTHER, PAGES_QUESTION, PAGES_UNIVERSAL, type PagesAnswer, type PagesOutcome } from "@/lib/dsp-pages";
import { SAP_HELPER_FILES, sapHelperDownloadHref } from "@/lib/sap-gui";

const REMEDY_GROUP = "dsp-pages-remedy";
const LIFELINE = SAP_HELPER_FILES.find((f) => f.id === "lifeline")!;

export interface DspPagesCheckProps {
  answer: PagesAnswer;
  onAnswer: (next: Exclude<PagesAnswer, "">) => void;
  outcome: PagesOutcome;
  onOutcome: (next: Exclude<PagesOutcome, "">) => void;
  /** The download of SAPLIFELINE has started. */
  onDownloaded: () => void;
  onOpenProxyGuide: () => void;
  onOpenHistoryGuide: () => void;
  /** Which guides the person has closed again (components/raise/shared/useGuideProgress.ts) and whether SAPLIFELINE was downloaded: those steps go quiet, the glow moves on. */
  historyDone: boolean;
  proxyDone: boolean;
  downloaded: boolean;
}

export function DspPagesCheck({ answer, onAnswer, outcome, onOutcome, onDownloaded, onOpenProxyGuide, onOpenHistoryGuide, historyDone, proxyDone, downloaded }: DspPagesCheckProps) {
  // "Does it open now?": the same two answers after either remedy
  const opensNow = (what: string) => (
    <OutcomeGroup value={outcome} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <ChoiceCard chosen={outcome === "resolved"} onClick={() => onOutcome("resolved")} icon={<Globe className="size-4" />} title={`Yes, ${what} opens now`} note="No incident is needed." />
      <ChoiceCard chosen={outcome === "still"} onClick={() => onOutcome("still")} icon={<SearchX className="size-4" />} title={`No, ${what} still does not open`} note="You can raise the incident below." />
    </OutcomeGroup>
  );

  return (
    <>
      <StepCard id="raise-anchor-dsp-pages" number={3} title={<>{PAGES_QUESTION} <span className="text-red-500">*</span></>}>
        <OutcomeGroup value={answer} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <ChoiceCard chosen={answer === "none"} onClick={() => onAnswer("none")} icon={<Globe className="size-4" />} title={PAGES_NONE.title} note={PAGES_NONE.note} />
          <ChoiceCard chosen={answer === "universal"} onClick={() => onAnswer("universal")} icon={<Search className="size-4" />} title={PAGES_UNIVERSAL.title} note={PAGES_UNIVERSAL.note} />
          <ChoiceCard chosen={answer === "other"} onClick={() => onAnswer("other")} icon={<SearchX className="size-4" />} title={PAGES_OTHER.title} note={PAGES_OTHER.note} />
        </OutcomeGroup>
      </StepCard>

      {answer === "universal" && (
        <>
          <StepCard
            id="raise-anchor-dsp-pages-lifeline"
            number={4}
            group={REMEDY_GROUP}
            done={downloaded}
            title="Download SAPLIFELINE and run it as administrator on this PC"
            note={
              <>
                Universal Search needs some addresses in the hosts file of the PC, and they are missing. <strong className="text-ink">SAPLIFELINE</strong> fills them. Download it, then right-click the file, choose <strong className="text-ink">Run as administrator</strong>, wait until it finishes, and try Universal Search again.
              </>
            }
          >
            <DownloadButton href={sapHelperDownloadHref("lifeline")} label={`Download ${LIFELINE.fileName}`} fallbackFilename={LIFELINE.fileName} onDownloaded={onDownloaded} className="block" />
            <ResumeAssurance reason="close-browser" anchorId="raise-anchor-dsp-pages-lifeline" />
          </StepCard>
          <StepCard id="raise-anchor-dsp-pages-result" number={5} group={REMEDY_GROUP} title={<>After running SAPLIFELINE, does Universal Search open? <span className="text-red-500">*</span></>}>
            {opensNow("Universal Search")}
          </StepCard>
        </>
      )}

      {answer === "other" && (
        <>
          <ClearHistoryStep
            id="raise-anchor-dsp-pages-history"
            number={4}
            group={REMEDY_GROUP}
            done={historyDone}
            onOpenGuide={onOpenHistoryGuide}
            finish={<>and open the page of <code>www.dsp.com</code> that did not open.</>}
          >
            <ResumeAssurance reason="close-browser" anchorId="raise-anchor-dsp-pages-history" />
          </ClearHistoryStep>
          <ProxyExceptionsStep id="raise-anchor-dsp-pages-proxy" number={5} group={REMEDY_GROUP} done={proxyDone} onOpenGuide={onOpenProxyGuide} />
          <StepCard
            id="raise-anchor-dsp-pages-result"
            number={6}
            group={REMEDY_GROUP}
            title={<>Restart that PC if you wish (optional), then open the page again. Does it open now? <span className="text-red-500">*</span></>}
          >
            <ResumeAssurance reason="restart-pc" anchorId="raise-anchor-dsp-pages-result" />
            {opensNow("the page")}
          </StepCard>
        </>
      )}
    </>
  );
}
