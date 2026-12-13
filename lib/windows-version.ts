// lib/windows-version.ts
//
// THE WINDOWS VERSION QUESTION, written once for every self-check that asks it (Biometric, SAP GUI Installation): the three answers and the sentence people read about the keyboard shortcut.
// The screen is components/raise/shared/WindowsVersionQuestion.tsx.

export type WindowsVersion = "" | "win10_11" | "win8" | "win7";

export const WINDOWS_VERSION_CHOICES: ReadonlyArray<{ value: Exclude<WindowsVersion, "">; label: string; old?: boolean }> = [
  { value: "win10_11", label: "Windows 10 / Windows 11" },
  { value: "win8", label: "Windows 8 / 8.1" },
  { value: "win7", label: "Windows 7", old: true },
];

export const WINDOWS_VERSION_LABEL: Record<Exclude<WindowsVersion, "">, string> = {
  win10_11: "Windows 10 / Windows 11",
  win8: "Windows 8 / 8.1",
  win7: "Windows 7",
};

/** The way to find out: the Windows key and Pause/Break together show the version and whether it is 32 or 64 bit. */
export const WINDOWS_VERSION_HINT = "(top-right of keyboard) to view OS & 32/64-bit";
