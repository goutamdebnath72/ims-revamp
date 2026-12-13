# downloads/

> **On Vercel this folder does not exist.** There the same files come from the private GitHub repository `goutamdebnath72/dsp-installers`, Release `installers-v1` (the 11 files below, same names). The download route checks the sign-in, asks GitHub for a temporary address of the file and sends the browser there (`lib/installers-remote.ts`, `lib/downloadFile.ts`). To make it work, set these in Vercel > Settings > Environment Variables (Production): `INSTALLERS_GITHUB_TOKEN` = a fine-grained token that may only READ "Contents" of that one repository. Optional: `INSTALLERS_GITHUB_REPO` (default `goutamdebnath72/dsp-installers`), `INSTALLERS_GITHUB_TAG` (default `installers-v1`). A new version of a file: upload it to the Release with a name that starts the same way (delete the old file there). On the development PC this folder is used first; without the token nothing is asked of GitHub.

The files the "Download" buttons of the raise-incident page send (the SAPLIFELINE patch, Google Chrome for PCs without Internet). They are NOT in Git (this repository is public, the files are large and the patch is internal), and NOT in `public/` (anything in `public/` is served to anybody who knows its address). They are sent only by `app/api/downloads/*`, which checks the session first (`lib/downloadFile.ts`).

Put the files here, on every machine that runs IMS. The file is found by the START of its name (case does not matter), so a new version can replace it without a code change:

| Button | File name starts with |
| --- | --- |
| SAPLIFELINE patch | `saplifeline` |
| Google Chrome, 64-bit | `ChromeStandaloneSetup64` |
| Google Chrome, 32-bit | `ChromeStandaloneSetup32` |

## SAP GUI Installation (added 2026-12-13)

Put these on every machine that runs IMS. Found by the START of the name (any case), so a new version can replace a file without a code change. About 1.5 GB in all.

| Button | File name starts with |
| --- | --- |
| SAP GUI 7.30 installer (Windows 7) | `sapinstaller730` (SAPinstaller730.exe) |
| SAP GUI 7.50 (Windows 10 / 11) | `sapgui750` (sapgui750.rar) |
| SAP GUI 7.70 (Windows 10 / 11) | `sapgui770` (sapgui770.rar) |
| Helper: DSP connections | `sapuilandscape` (SAPUILandscape.exe) |
| Helper: SAPLIFELINE (hosts file, "Logon balancing error 88") | `saplifeline` (already above) |
| WinRAR 64-bit (needed for 7.50 and 7.70, only if not on the PC) | `winrar-x64` (winrar-x64-713.exe) |
| WinRAR 32-bit (same, for a 32-bit Windows) | `wrar` (wrar401.exe) |
| Java JRE (needed for 7.70, only if not on the PC) | `jre` (jre-8u111-windows-i586.exe) |
| Helper: saplogon.exe (SAP GUI 7.30 only; puts saplogon.ini in `C:\sap` when the 4 options are missing) | `saplogon` (saplogon.exe) |

The three installation guides (PDF) are not here: they are in `assets/sap-gui-guides/` (in Git).
