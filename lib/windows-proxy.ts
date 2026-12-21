// lib/windows-proxy.ts
//
// THE WINDOWS PROXY EXCEPTIONS of every DSP PC, written once: the list to paste into the "Exceptions" box of the Windows proxy settings, so the DSP Intranet (10.*, 128.*, www.dsp.com, *.saildsp.co.*) is reached directly and not through the proxy.
// The screen pieces that copy it (components/raise/shared/BrowserFixSteps.tsx) read it from here.

export const PROXY_EXCEPTIONS_VALUE = "10.*;128.*;www.dsp.com;*.saildsp.co.*";
