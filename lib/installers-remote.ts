// lib/installers-remote.ts
//
// Where the large installers live when IMS runs on Vercel: a PRIVATE GitHub repository with one Release whose files are the installers (SAP GUI, Chrome, WinRAR, Java, the helper programs). Vercel has no downloads/ folder and cannot send a file over about 4.5 MB itself,
// so the download route checks the session, asks GitHub for a temporary address of the file (it works for a few minutes, and needs no token) and sends the person there: the big file never passes through Vercel.
// Settings (Vercel > Settings > Environment Variables; never in the code, never in Git): INSTALLERS_GITHUB_TOKEN (a fine-grained token that may only READ the contents of that one repository), INSTALLERS_GITHUB_REPO (default goutamdebnath72/dsp-installers),
// INSTALLERS_GITHUB_TAG (default installers-v1, the Release). Without the token this module does nothing, and downloads/ on the machine is the only source (the development PC).
// The file is found by the START of its name, like in lib/downloadFile.ts, so a new version can be uploaded to the Release without a code change.
// The token is only sent to api.github.com in a header; it is never put in an address, a log line, an error text or an answer to the browser.
// Exports: installersConfig, findInstallerAsset, installerDownloadUrl. Read by: lib/downloadFile.ts. Tested by lib/installers-remote.test.ts.

export interface InstallersConfig { token: string; repo: string; tag: string }
export interface InstallerAsset { id: number; name: string; size: number }
type Fetch = typeof fetch;

const API = "https://api.github.com";
const HEADERS = { "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "ims-installers" };
const LIST_SECONDS = 600; // the list of files is asked of GitHub at most once in ten minutes by one running copy of the server

/** The settings from the environment, or null when the token is not set (then only the local downloads/ folder is used). */
export function installersConfig(env: Record<string, string | undefined> = process.env): InstallersConfig | null {
  const token = env.INSTALLERS_GITHUB_TOKEN?.trim();
  if (!token) return null;
  return { token, repo: env.INSTALLERS_GITHUB_REPO?.trim() || "goutamdebnath72/dsp-installers", tag: env.INSTALLERS_GITHUB_TAG?.trim() || "installers-v1" };
}

const cache = new Map<string, { at: number; assets: InstallerAsset[] }>();

/** The file of the Release whose name starts with `prefix` (any case); null when there is none. Throws when GitHub cannot be asked (so the caller can say "try again" instead of "not placed yet"). */
export async function findInstallerAsset(prefix: string, cfg: InstallersConfig, now: number = Date.now(), fetchImpl: Fetch = fetch): Promise<InstallerAsset | null> {
  const key = `${cfg.repo}@${cfg.tag}`;
  let hit = cache.get(key);
  if (!hit || now - hit.at > LIST_SECONDS * 1000) {
    const res = await fetchImpl(`${API}/repos/${cfg.repo}/releases/tags/${encodeURIComponent(cfg.tag)}`, { headers: { ...HEADERS, Accept: "application/vnd.github+json", Authorization: `Bearer ${cfg.token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`The file store answered ${res.status} to the list of files.`);
    const body = (await res.json()) as { assets?: { id: number; name: string; size: number; state?: string }[] };
    hit = { at: now, assets: (body.assets ?? []).filter((a) => a.state === undefined || a.state === "uploaded").map((a) => ({ id: a.id, name: a.name, size: a.size })) };
    cache.set(key, hit);
  }
  const p = prefix.toLowerCase();
  return hit.assets.find((a) => a.name.toLowerCase().startsWith(p)) ?? null;
}

/** The temporary address from which the browser downloads the file (GitHub answers the asset request with a redirect to it). Throws when GitHub gives none. */
export async function installerDownloadUrl(asset: InstallerAsset, cfg: InstallersConfig, fetchImpl: Fetch = fetch): Promise<string> {
  const res = await fetchImpl(`${API}/repos/${cfg.repo}/releases/assets/${asset.id}`, { headers: { ...HEADERS, Accept: "application/octet-stream", Authorization: `Bearer ${cfg.token}` }, redirect: "manual", cache: "no-store" });
  const where = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && where) return where;
  throw new Error(`The file store gave no address for the file (answer ${res.status}).`);
}

/** For the tests: forget the list of files. */
export function forgetInstallerList(): void {
  cache.clear();
}
