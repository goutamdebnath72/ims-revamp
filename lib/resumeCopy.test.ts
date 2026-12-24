import test from "node:test";
import assert from "node:assert/strict";
import { LEAVE_COPY, SAVE_ERROR_HINT, SAVE_HEADLINE, SKIP_SIGN_IN_COPY, headlineState, keepOpenHint, networkStepHint, type LeaveReason } from "./resumeCopy";
import { DRAFT_TTL_HOURS, RESTART_PASS_MINUTES } from "./raiseDraftRules";
import { RESTART_PASS_SECONDS } from "./restartPass";

test("every leaving reason says what to do, what happens on return and how long the work is kept", () => {
  for (const reason of Object.keys(LEAVE_COPY) as LeaveReason[]) {
    const c = LEAVE_COPY[reason];
    assert.ok(c.leaveLine.length > 0, reason);
    assert.match(c.comeBack, /same step/, reason);
    assert.match(c.comeBack, /sign in with your password/, reason); // coming back always needs the password pop-up of the IMS button
    assert.match(c.comeBack, new RegExp(`${DRAFT_TTL_HOURS} hours`), reason);
  }
});

test("the skip-sign-in pass is offered only after a PC restart, never after a browser close", () => {
  assert.equal(LEAVE_COPY["restart-pc"].canSkipSignIn, true);
  assert.equal(LEAVE_COPY["close-browser"].canSkipSignIn, false);
});

test("network-outage note: 'saved' only when saved; no promise when this PC cannot save", () => {
  assert.match(networkStepHint("saved"), /Your answers are saved/);
  assert.match(networkStepHint("saved"), /PC that has the problem/);
  assert.match(networkStepHint("saved"), /same sign-in/);
  assert.doesNotMatch(networkStepHint("saving"), /are saved/);
  assert.match(networkStepHint("error"), /cannot save/);
  // A server fault must not be blamed on the network, and must not promise anything either.
  assert.doesNotMatch(networkStepHint("error", "server"), /lost the network|are saved/);
  assert.match(networkStepHint("error", "server"), /do not close it/);
  assert.doesNotMatch(SAVE_ERROR_HINT.server, /network/i);
  assert.match(SAVE_ERROR_HINT.network, /network/);
  assert.doesNotMatch(networkStepHint("error"), /are saved|will not lose/i);
});

test("'saved' is promised only when the draft really is saved", () => {
  assert.equal(headlineState("saved"), "saved");
  assert.equal(headlineState("error"), "error");
  for (const s of ["idle", "pending", "saving"] as const) assert.equal(headlineState(s), "saving");
  assert.match(SAVE_HEADLINE.error, /NOT saved/);
});

test("the minutes shown to the person are the minutes the server enforces", () => {
  assert.equal(RESTART_PASS_SECONDS, RESTART_PASS_MINUTES * 60);
  assert.match(SKIP_SIGN_IN_COPY.button, new RegExp(`${RESTART_PASS_MINUTES} minutes`));
});

test("keep-open hint: no need to leave; the 'if you close it' promise only when saved", () => {
  assert.match(keepOpenHint("saved"), /do not need to close/);
  assert.match(keepOpenHint("saved"), /same step/);
  assert.doesNotMatch(keepOpenHint("error"), /same step|kept for/);
  assert.doesNotMatch(keepOpenHint("saving"), /same step|kept for/);
});
