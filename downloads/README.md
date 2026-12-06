# downloads/

The files the "Download" buttons of the raise-incident page send (the SAPLIFELINE patch, Google Chrome for PCs without Internet). They are NOT in Git (this repository is public, the files are large and the patch is internal), and NOT in `public/` (anything in `public/` is served to anybody who knows its address). They are sent only by `app/api/downloads/*`, which checks the session first (`lib/downloadFile.ts`).

Put the files here, on every machine that runs IMS. The file is found by the START of its name (case does not matter), so a new version can replace it without a code change:

| Button | File name starts with |
| --- | --- |
| SAPLIFELINE patch | `saplifeline` |
| Google Chrome, 64-bit | `ChromeStandaloneSetup64` |
| Google Chrome, 32-bit | `ChromeStandaloneSetup32` |
