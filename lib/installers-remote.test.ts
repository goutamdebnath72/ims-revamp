// lib/installers-remote.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/installers-remote.test.ts
// The installers on Vercel: found by the start of the name in the Release, sent on to GitHub's temporary address, the token never leaves in an answer, and the download button's first question ("?check=1") gets a tiny answer.
import test from "node:test";
import assert from "node:assert/strict";
import { findInstallerAsset, forgetInstallerList, installerDownloadUrl, installersConfig, type InstallersConfig } from "./installers-remote";
import { serveDownloadByPrefix } from "./downloadFile";

const CFG: InstallersConfig = { token: "secret-token-value", repo: "owner/repo", tag: "v1" };
const RELEASE = { assets: [{ id: 11, name: "SAPinstaller730.exe", size: 5, state: "uploaded" }, { id: 12, name: "sapgui750.rar", size: 6, state: "uploaded" }, { id: 13, name: "half-done.exe", size: 1, state: "starter" }] };

function fakeGitHub(calls: { url: string; headers: Record<string, string>; redirect?: string }[], opts: { listStatus?: number; assetStatus?: number } = {}): typeof fetch {
  return (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), headers: (init?.headers ?? {}) as Record<string, string>, redirect: init?.redirect });
    if (String(url).includes("/releases/tags/")) return new Response(JSON.stringify(RELEASE), { status: opts.listStatus ?? 200 });
    const s = opts.assetStatus ?? 302;
    return new Response(null, { status: s, headers: s === 302 ? { location: "https://objects.example/signed?x=1" } : {} });
  }) as unknown as typeof fetch;
}

test("without the token nothing is asked of GitHub (the folder downloads/ is the only source); the repository and the Release have defaults", () => {
  assert.equal(installersConfig({}), null);
  assert.equal(installersConfig({ INSTALLERS_GITHUB_TOKEN: "  " }), null);
  assert.deepEqual(installersConfig({ INSTALLERS_GITHUB_TOKEN: "t" }), { token: "t", repo: "goutamdebnath72/dsp-installers", tag: "installers-v1" });
  assert.deepEqual(installersConfig({ INSTALLERS_GITHUB_TOKEN: "t", INSTALLERS_GITHUB_REPO: "a/b", INSTALLERS_GITHUB_TAG: "v9" }), { token: "t", repo: "a/b", tag: "v9" });
});

test("a file is found by the start of its name in any case; a file that is not fully uploaded is not offered; a list is asked once and kept for ten minutes", async () => {
  forgetInstallerList();
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const f = fakeGitHub(calls);
  assert.equal((await findInstallerAsset("sapinstaller730", CFG, 1_000, f))?.id, 11);
  assert.equal((await findInstallerAsset("SAPGUI750", CFG, 2_000, f))?.name, "sapgui750.rar");
  assert.equal(await findInstallerAsset("half", CFG, 3_000, f), null);
  assert.equal(await findInstallerAsset("nothing", CFG, 4_000, f), null);
  assert.equal(calls.length, 1, "one question for four lookups");
  await findInstallerAsset("sapgui750", CFG, 1_000 + 601_000, f);
  assert.equal(calls.length, 2, "asked again after ten minutes");
  assert.match(calls[0].url, /\/repos\/owner\/repo\/releases\/tags\/v1$/);
  assert.equal(calls[0].headers.Authorization, "Bearer secret-token-value");
});

test("the temporary address is the redirect GitHub gives for the file; no address (or a failed list) is an error, and the error text never holds the token", async () => {
  const calls: { url: string; headers: Record<string, string>; redirect?: string }[] = [];
  assert.equal(await installerDownloadUrl({ id: 11, name: "x", size: 1 }, CFG, fakeGitHub(calls)), "https://objects.example/signed?x=1");
  assert.match(calls[0].url, /\/releases\/assets\/11$/);
  assert.equal(calls[0].redirect, "manual");
  assert.equal(calls[0].headers.Accept, "application/octet-stream");
  await assert.rejects(installerDownloadUrl({ id: 11, name: "x", size: 1 }, CFG, fakeGitHub([], { assetStatus: 404 })), (e: Error) => !e.message.includes(CFG.token));
  forgetInstallerList();
  await assert.rejects(findInstallerAsset("a", CFG, 0, fakeGitHub([], { listStatus: 401 })), (e: Error) => !e.message.includes(CFG.token) && /401/.test(e.message));
});

test("the route helper on a machine without downloads/: check says ok, a download is a 302 to the temporary address, a missing file is 404 in words, a GitHub failure is 502, and no token means 404", async () => {
  const realFetch = globalThis.fetch;
  const saved = { t: process.env.INSTALLERS_GITHUB_TOKEN, r: process.env.INSTALLERS_GITHUB_REPO, g: process.env.INSTALLERS_GITHUB_TAG };
  try {
    delete process.env.INSTALLERS_GITHUB_REPO; delete process.env.INSTALLERS_GITHUB_TAG;
    // 'sapgui750' is not in the local downloads/ of a test machine only when that folder lacks it, so a name that cannot exist there is used for the remote assets
    RELEASE.assets.push({ id: 99, name: "zz-remote-only-test.bin", size: 1, state: "uploaded" });
    delete process.env.INSTALLERS_GITHUB_TOKEN;
    const none = await serveDownloadByPrefix("zz-remote-only", "Not placed yet.");
    assert.equal(none.status, 404);
    assert.deepEqual(await none.json(), { error: "Not placed yet." });

    process.env.INSTALLERS_GITHUB_TOKEN = CFG.token;
    forgetInstallerList();
    globalThis.fetch = fakeGitHub([]);
    const chk = await serveDownloadByPrefix("zz-remote-only", "Not placed yet.", new Request("http://x/api/downloads/y?check=1"));
    assert.equal(chk.status, 200);
    assert.deepEqual(await chk.json(), { ok: true });
    const go = await serveDownloadByPrefix("zz-remote-only", "Not placed yet.", new Request("http://x/api/downloads/y"));
    assert.equal(go.status, 302);
    assert.equal(go.headers.get("location"), "https://objects.example/signed?x=1");
    assert.equal(go.headers.get("cache-control"), "no-store");
    const missing = await serveDownloadByPrefix("zz-not-there", "Not placed yet.", new Request("http://x/api/downloads/y"));
    assert.equal(missing.status, 404);
    forgetInstallerList();
    globalThis.fetch = fakeGitHub([], { listStatus: 500 });
    const down = await serveDownloadByPrefix("zz-remote-only", "Not placed yet.");
    assert.equal(down.status, 502);
    const text = JSON.stringify(await down.json());
    assert.ok(!text.includes(CFG.token) && /try again/i.test(text));
  } finally {
    globalThis.fetch = realFetch;
    RELEASE.assets.pop();
    forgetInstallerList();
    for (const [k, v] of [["INSTALLERS_GITHUB_TOKEN", saved.t], ["INSTALLERS_GITHUB_REPO", saved.r], ["INSTALLERS_GITHUB_TAG", saved.g]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});
