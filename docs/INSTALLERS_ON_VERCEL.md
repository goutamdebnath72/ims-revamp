# Installer downloads on Vercel (record of December 2026)

This file records how the big installer files (SAP GUI, Chrome, WinRAR, Java and the helper files) reach DSP users from the live IMS site on Vercel, what I tried and threw away, and exactly how to run, change or repair it later.

Last verified: 2026-12-14. On my office PC I opened the intranet on Vercel, went to IMS, opened Raise incident and downloaded WinRAR 32-bit, WinRAR 64-bit, JRE and SAP GUI 7.70. All of them came down fully and smoothly.

---

## 1. The problem

The Raise incident page has "Download" buttons. They give the person the files that C&IT used to hand over by pen drive:

| Button | Size (about) |
| --- | --- |
| SAP GUI 7.30 installer, 7.50 and 7.70 packages | 1.5 GB in all |
| Google Chrome 64-bit and 32-bit (for PCs without Internet) | 85 MB each |
| WinRAR 64-bit and 32-bit, Java JRE | small |
| Helper files: SAPUILandscape.exe, saplogon.exe, SAPLIFELINE.exe | small |

On my own PC this worked from the folder `downloads/`. On Vercel it could not work:

- A Vercel function cannot carry such files with the program. A response through a function is limited to about 4.5 MB, and the files are not part of the build.
- The GitHub repository of IMS is **public**, and the public folder `public/` is served to anybody who knows the address. The SAPLIFELINE patch is internal software and SAPUILandscape may hold server addresses. These files must never be in this repository or in `public/`.

My wish was: all installers must work from Vercel like a true server, only for signed-in users, and I will not pay for anything (Vercel free plan only).

---

## 2. What I looked at and rejected

| Idea | Why I did not take it |
| --- | --- |
| Put the files in the public IMS repository | The repository is public. The patch is internal. Chrome files are above the 50 MB warning size of GitHub. |
| Put the files in `public/` | Anything in `public/` is open to everybody without sign-in. |
| Vercel Blob (storage of Vercel) | Free plan gives only about 1 GB of storage and 10 GB of transfer a month. The 1.5 GB of SAP GUI alone does not fit, and ten downloads of it would finish the month. Files are also locked for 30 days after a change. |
| The Postgres database (Supabase) for the files | Free database is 500 MB in all and a single file may be 50 MB. Not possible for 1.5 GB. Files in a database are also a bad idea. |
| Streaming the file through a Vercel function from some other storage | The 4.5 MB response limit of Vercel makes this impossible for big files. |
| A paid storage (S3 and others) | I will not pay. |

## 3. What I chose

A **private GitHub repository with one Release** is the file store.

- Private repository: `goutamdebnath72/dsp-installers`.
- Release: `installers-v1`. All 11 installer files are attached to the Release as assets.
- A GitHub Release asset can be up to 2 GB, there is no storage fee, and nobody without access can see it.
- Even the small files were put in the private Release (not in a public place), because the IMS repository is public.

The browser never gets the file through Vercel. The flow is:

1. The signed-in person presses **Download**.
2. The button first asks the same address with `?check=1`. The server answers `{"ok":true}` when the file exists, or an error sentence in plain words. The sentence is shown under the button.
3. If the answer is OK, the button opens the real address. The route `app/api/downloads/...` checks the sign-in again.
4. The server looks in the local `downloads/` folder first (my PC). If the file is there it is streamed from there.
5. Otherwise the server asks GitHub for the Release (`GET /repos/{repo}/releases/tags/{tag}`), finds the file whose name **starts with** the wanted word (any capital letters), asks for that asset with a read-only token and `redirect: manual`, and GitHub answers `302` with a temporary signed address on `release-assets.githubusercontent.com`.
6. The server sends the browser (`302`, `Cache-Control: no-store`) to that temporary address. The browser downloads straight from GitHub with its own progress bar. The big file never passes through Vercel and the token never reaches the browser.

If something is wrong, the person sees one plain sentence:

- No token set in Vercel, or the file is not in the Release: "The file is not placed yet..." (404).
- GitHub did not answer: "The file store did not answer. Please try again in a minute." (502).

## 4. The 11 files in the Release

Files are found by the **start** of the name (not case sensitive), so a new version can replace an old one without any code change.

| Button | File name starts with | File in the Release |
| --- | --- | --- |
| SAP GUI 7.30 (Windows 7) | `sapinstaller730` | SAPinstaller730.exe |
| SAP GUI 7.50 (Windows 8, 10, 11) | `sapgui750` | sapgui750.rar |
| SAP GUI 7.70 (Windows 8, 10, 11) | `sapgui770` | sapgui770.rar |
| Helper: DSP connections | `sapuilandscape` | SAPUILandscape.exe |
| Helper: hosts file, "Logon balancing error 88" | `saplifeline` | saplifeline.exe |
| Helper: saplogon.ini for SAP GUI 7.30 only | `saplogon` | saplogon.exe |
| WinRAR 64-bit | `winrar-x64` | winrar-x64-713.exe |
| WinRAR 32-bit | `wrar` | wrar401.exe |
| Java JRE | `jre` | jre-8u111-windows-i586.exe |
| Chrome 64-bit | `ChromeStandaloneSetup64` | ChromeStandaloneSetup64.exe |
| Chrome 32-bit | `ChromeStandaloneSetup32` | ChromeStandaloneSetup32.exe |

After uploading, every size in the Release was compared with the size of the same file in the local `downloads/` folder. All 11 were equal.

## 5. The code

| File | What it does |
| --- | --- |
| `lib/installers-remote.ts` | Reads the settings (`installersConfig`), finds the Release file by name start (`findInstallerAsset`, list cached 10 minutes, only fully uploaded assets), and gets GitHub's temporary address (`installerDownloadUrl`). The token only goes in a request header to `api.github.com`. It is never in an address, a log line, an error text or an answer to the browser. |
| `lib/downloadFile.ts` | `serveDownloadByPrefix(prefix, notYetMessage, request)`: `?check=1` answer, local file first, then the remote Release, with the three answers (302, 404, 502). |
| `app/api/downloads/{chrome,sap-gui,sap-gui-helper,sap-gui-prereq,saplifeline}/route.ts` | The five routes. Each checks the session, then calls `serveDownloadByPrefix`. |
| `components/raise/DownloadButton.tsx` | The button. Always asks `?check=1` first, shows the error sentence, otherwise clicks a hidden link so the browser downloads by itself. The old `large` option was removed because it is now the only way. |
| `lib/installers-remote.test.ts` | 4 tests with a fake GitHub (302, 404, 502, and a check that the token is never leaked). |
| `downloads/README.md` | The same story for the next developer, plus the table of names. |

Quality checks when it was built: TypeScript clean, ESLint clean, all 454 tests passing (4 new). The GitHub steps were first proven on a public test Release (list 200, asset 302 to the signed address, signed address 200 with a file name header). The final proof was my real download test on the live site (see the top of this file).

## 6. Settings in Vercel (Production)

Set in Vercel, project `ims-revamp`, Settings, Environment Variables. **Never** put them in Git or in a `.env` file that is committed.

| Name | Meaning |
| --- | --- |
| `INSTALLERS_GITHUB_TOKEN` | A fine-grained personal access token that can only READ. Without it, this feature does nothing and only the local `downloads/` folder is used. |
| `INSTALLERS_GITHUB_REPO` | Optional. Default `goutamdebnath72/dsp-installers`. |
| `INSTALLERS_GITHUB_TAG` | Optional. Default `installers-v1`. |

How the token was made (GitHub, my profile picture, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token):

- Name: `ims-installers-read`.
- Expiration: **No expiration**. If it expires, downloads stop. The menu offers 7, 30, 60, 90 days and Custom. "No expiration" is under Custom.
- Repository access: **Only select repositories**, and only `dsp-installers`.
- Permissions: Contents **Read-only** (Metadata Read-only is added by itself). Nothing else.
- Copy the token once, paste it in Vercel as `INSTALLERS_GITHUB_TOKEN`, then **redeploy**. A new Environment Variable is read only by deployments made after it was saved.

## 7. How to change things later

- **New version of a file:** open the Release `installers-v1` in `dsp-installers`, delete the old file, upload the new one with a name that starts the same way. No redeploy needed (the list is cached for at most 10 minutes).
- **A new file (new button):** upload it to the Release, add the button and route in IMS, and add its name start to the table in `downloads/README.md`.
- **Token expired or lost:** make a new token the same way, replace the value in Vercel, redeploy.
- **Change repository or Release name:** set `INSTALLERS_GITHUB_REPO` / `INSTALLERS_GITHUB_TAG` in Vercel.
- **Running IMS on another server (not Vercel):** put the files in `downloads/` on that machine. They are used first.

## 8. If a download fails (checklist)

1. The error sentence says the file is not placed: the token is missing or has the wrong name in Vercel (Production), or the Release has no file with that name start.
2. The sentence says the file store did not answer: the token has no access to `dsp-installers`, or has expired, or GitHub is down.
3. Nothing happens at all: the person is probably signed out; sign in again.
4. A new deployment was not built after changing a Vercel setting: press Redeploy.
5. The token must be Contents **Read-only** on `dsp-installers`. Check the repository name in the token page.

## 9. Things that went wrong on the way (lessons)

- **Vercel redeploy before the push.** I pressed Redeploy in Vercel before the new code was on GitHub, so that deployment did not contain the feature. The push of commit `ab01e50` made Vercel build the real one by itself. Lesson: first push, then check the Deployments page for the commit id.
- **The empty repository.** GitHub refused to create a Release in an empty repository ("Repository is empty"). A README was added first, then the Release and the files.
- **A tool I installed myself signed out my saved Git sign-in.** Signing out of the GitHub command line tool also removed my saved Git password from the Mac keychain, so a push failed. Fixed by signing in again and storing the sign-in once more. Lesson: never sign out of that tool without checking.
- **A token printed in a working log.** A check command printed more than it should and showed an access token. The token was removed (revoked) at GitHub, a new sign-in was made, and the new token was stored without printing. Lesson: never print the output of the credential helper; only count lines.
- **Slow hotspot pushes failing with HTTP 408.** Retried with HTTP/1.1 and finally pushed on home Wi-Fi.
- **The large upload from a weak network.** The 1.6 GB upload was kept for the home Wi-Fi.

## 10. Rules that came out of this

- The repository is public: no installer, no server address, no user name or password in a picture, text or file.
- Secrets stay in Vercel settings only.
- Everything common (colours, texts, lists) lives once in a shared module; the file names here live once in `downloads/README.md`, `lib/downloadFile.ts` and the Release.
