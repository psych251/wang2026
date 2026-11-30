/* Experiment 1 replication: Wang, Li & Bakkour (2026). Phase 2 (rescue) version.
 * IVs: within-person chosen vs unchosen category pairs; paired chosen-item reward.
 * DVs: preference ratings, choice/RT, old/new recognition, associative, choice and outcome
 * memory; comprehension checks, attention practice, tab visibility; bonus earned.
 * Trials: 24 ratings; 12 deliberations; 4 outcomes; 48 choices; 8 item-memory trials.
 * Seeded randomization of images, pairings, sides, order, and two rewarded chosen anchors.
 * Stop rule: a missed practice decision is repeated once; missing the repeat ends the session.
 * Details in src/task.js and src/design.js.
 */
// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
window.TEMPLATE_VERSION = "0.1.0";

const EXPERIMENT = {
  // Firestore path: experiments/<id>/participants/... Change it when you start a new study
  // so pilot data and real data never mix (e.g. "smith2016-pilot-a", "smith2016-final").
  // Phase 2 (rescue). Must match experiment_id_phase2 in writeup/replication-report.qmd.
  // Use e.g. "wang2026-phase2-pilot" for a pilot so pilot and main data never mix.
  // Phase 1 data were collected under "wang2026-exp1-main".
  // Review and piloting run under the pilot id; switch to "wang2026-phase2" for launch.
  id: "wang2026-phase2-pilot",

  // Phase 2 bonus (USD) per valuable final-decision pick; 48 picks, so at most $0.48.
  bonus_per_valuable_pick: 0.01,

  // Trials per Firestore write. 1 = save every trial the moment it finishes (dropouts leave
  // partial data). The free tier allows 20,000 writes/day: with 200 participants x 100 trials
  // you would exceed it, so raise this for long trial-based tasks (e.g. 20).
  chunk_size: 10,

  // Also store the complete jsPsych dataset on the participant document at the end.
  // Costs one extra write and makes export robust; turn off if trials are very large.
  save_full_data_at_end: true,

  // Prolific: if set, participants are redirected to Prolific when they finish.
  // Leave empty for local testing or non-Prolific samples.
  // Phase 1 code was "CB0RQRKS". Paste the Phase 2 study's own code here before launching.
  prolific_completion_code: "",

  // Contact shown in consent and debrief.
  contact_email: "yifangsl@stanford.edu",

  // Does this study need a physical keyboard? The demo does (the word task uses F and J).
  // On a phone or tablet no keyboard appears, so a participant cannot answer those trials;
  // they would time out silently and the session would still look complete. When true, such
  // devices are turned away before consent. Set to false if your study is buttons/touch only.
  requires_keyboard: true,
};

// True on anything with a mouse, trackpad, or stylus, including laptops with touchscreens.
// False on phones and tablets without a pointing device, which are also the devices with no
// physical keyboard. See docs/student-guide.md "Devices".
function hasFinePointer() {
  return !!(window.matchMedia && window.matchMedia("(any-pointer: fine)").matches);
}

// `?emulator=1` in the URL sends data to the local emulator instead of the real project.
// Used by `npm test`; handy for development too (start it with `npm run emulators`).
const URL_PARAMS = new URLSearchParams(window.location.search);
const USE_EMULATOR = URL_PARAMS.get("emulator") === "1";
// `?chunk_size=N` overrides the setting above; used by the test suite to exercise chunked writes.
const IS_EMULATOR = USE_EMULATOR;
const IS_LOCAL_QA = URL_PARAMS.get("qa") === "1" && ["localhost", "127.0.0.1"].includes(location.hostname);
// `?short=1` is a shortened walkthrough for checking the paradigm (a few trials per phase).
// It always runs as an offline preview so shortened runs never reach the live database.
const SHORT_RUN = URL_PARAMS.get("short") === "1";
const OFFLINE_PREVIEW = URL_PARAMS.get("preview") === "1" || SHORT_RUN || (IS_LOCAL_QA && !IS_EMULATOR);
const RUN_EXPERIMENT_ID = IS_LOCAL_QA || OFFLINE_PREVIEW ? "wang2026-exp1-qa" : EXPERIMENT.id;
const CHUNK_SIZE = Number(URL_PARAMS.get("chunk_size")) || EXPERIMENT.chunk_size;
// Test-only: `?cc=CODE` sets a Prolific completion code during emulator runs, so the test
// suite can check the screen a participant sees once you have set yours. Ignored in live runs.
if (USE_EMULATOR && URL_PARAMS.get("cc")) EXPERIMENT.prolific_completion_code = URL_PARAMS.get("cc");

// Tab-visibility logging (Phase 2): counts how often and how long the page was hidden
// (switching tabs, minimizing the window). Brief blur without hiding is not counted.
const TAB_TRACKER = (() => {
  let hiddenCount = 0, hiddenMs = 0, hiddenSince = null;
  const events = [];
  document.addEventListener("visibilitychange", () => {
    const now = performance.now();
    if (document.visibilityState === "hidden") {
      hiddenSince = now;
      hiddenCount++;
    } else if (hiddenSince !== null) {
      const ms = Math.round(now - hiddenSince);
      hiddenMs += ms;
      const trial = window.__jsPsych && window.__jsPsych.getCurrentTrial();
      if (events.length < 200) events.push({ hidden_ms: ms, at_ms: Math.round(hiddenSince), task: trial && trial.data ? trial.data.task || null : null });
      hiddenSince = null;
    }
  });
  const openMs = () => hiddenSince === null ? 0 : Math.round(performance.now() - hiddenSince);
  return {
    snapshot: () => ({ tab_hidden_count: hiddenCount, tab_hidden_ms: hiddenMs + openMs() }),
    summary: () => ({ tab_hidden_count: hiddenCount, tab_hidden_ms: hiddenMs + openMs(), events: events.slice() }),
  };
})();
window.WangTabs = TAB_TRACKER;

// ---------------------------------------------------------------------------
// Boot: connect the saver first so even a crash in the first trial gets logged.
// ---------------------------------------------------------------------------
(async function main() {
  const deviceSupported = !EXPERIMENT.requires_keyboard || hasFinePointer();

  const saver = await DataSaver.init({
    experiment_id: RUN_EXPERIMENT_ID,
    chunk_size: CHUNK_SIZE,
    save_full_data_at_end: EXPERIMENT.save_full_data_at_end,
    use_emulator: USE_EMULATOR,
    firebase_config: OFFLINE_PREVIEW && !USE_EMULATOR ? null : window.FIREBASE_CONFIG,
    contact_email: EXPERIMENT.contact_email,
  });
  window.__saver = saver; // for debugging and the automated test

  // Record the device verdict on the participant document before anything else, so a
  // participant turned away below is still visible in the data rather than simply absent.
  saver.updateParticipant({ device_supported: deviceSupported, requires_keyboard: EXPERIMENT.requires_keyboard });

  if (!deviceSupported) {
    document.body.innerHTML =
      '<div id="device-unsupported" class="jspsych-content" style="max-width:640px;margin:15vh auto;font:16px/1.6 system-ui,sans-serif;">' +
      "<h2>Please use a computer</h2>" +
      "<p>This study needs a computer with a physical keyboard, because part of it is answered " +
      "by pressing keys. Phones and tablets cannot be used.</p>" +
      "<p>Please reopen this link on a laptop or desktop computer. If you were sent here from " +
      "Prolific, you can return the study and take it later on a computer; nothing has been recorded " +
      "against you.</p>" +
      "<p>Questions: <a href=\"mailto:" + EXPERIMENT.contact_email + "\">" + EXPERIMENT.contact_email + "</a></p></div>";
    return;
  }

  const jsPsych = initJsPsych({
    show_progress_bar: true,
    auto_update_progress_bar: true,
    // Phase 2: every saved trial row carries the cumulative tab-visibility counts so far.
    on_data_update: (trial) => saver.onTrial(Object.assign(trial, TAB_TRACKER.snapshot())),
    on_finish: async () => {
      const el = jsPsych.getDisplayElement();
      el.innerHTML = '<div id="finish-message"><p class="thanks">Saving your responses…</p></div>';
      // finish() flushes remaining trials, marks the participant complete, and (only if
      // saving failed) appends a download-fallback box to the display element.
      const debriefed = jsPsych.data.get().filter({ task: "debrief" }).count() === 1;
      const reason = window.__design && window.__design.terminated ? "missed_repeated_practice_response" : debriefed ? null : "declined_consent";
      const result = await saver.finish(jsPsych, { completed: debriefed, termination_reason: reason });
      const consentRow = jsPsych.data.get().filter({ task: "consent" }).values()[0];
      const consented = !consentRow || consentRow.consented !== false;
      const msg = document.getElementById("finish-message");

      if (!consented) {
        msg.innerHTML = "<h2 class='thanks'>Thank you</h2><p class='thanks'>You chose not to participate. " +
          "You may close this window" + (EXPERIMENT.prolific_completion_code ? " and return the study on Prolific" : "") + ".</p>";
        return;
      }
      if (window.__design && window.__design.terminated) {
        msg.innerHTML = "<h2 class='thanks'>Task ended</h2><p>A repeated practice response was missed, so the task has ended. You may close this window.</p>";
        return;
      }
      if (result.ok && EXPERIMENT.prolific_completion_code && !USE_EMULATOR && !OFFLINE_PREVIEW) {
        msg.innerHTML = "<p class='thanks'>Saved. Returning you to Prolific…</p>";
        window.location.href =
          "https://app.prolific.com/submissions/complete?cc=" + EXPERIMENT.prolific_completion_code;
        return;
      }
      // In emulator/offline-preview runs we stay on the page instead of navigating to Prolific, so that
      // setting a completion code can never turn `npm test` or CI red. Live runs redirect above.
      msg.innerHTML =
        "<h2 class='thanks'>All done</h2>" +
        (result.ok ? "<p class='thanks'>Your responses were saved. Thank you for participating!</p>" : "") +
        (EXPERIMENT.prolific_completion_code
          ? "<p class='thanks'>Your completion code is <strong>" + EXPERIMENT.prolific_completion_code + "</strong>.</p>"
          : "");
    },
  });

  // Record the participant id and URL parameters on every trial row.
  jsPsych.data.addProperties({
    // Must be the run-scoped document id, so trial rows join to participants.csv on export.
    participant_id: saver.docId,
    prolific_pid: saver.params.PROLIFIC_PID || null,
    experiment_id: RUN_EXPERIMENT_ID,
  });


  const consent = {
    type: jsPsychHtmlButtonResponse,
    stimulus: `
      <div class="consent">
        <h2>Consent</h2>
        <p>By answering the following questions, you are participating in a study being performed by
        cognitive scientists in the Stanford Department of Psychology. If you have questions about
        this research, please contact us at <a href="mailto:${EXPERIMENT.contact_email}">${EXPERIMENT.contact_email}</a>.
        In addition to the base payment, you can earn a performance bonus of up to
        $${(EXPERIMENT.bonus_per_valuable_pick * 48).toFixed(2)}, depending on your choices during the task.
        You must be at least 18 years old to participate. Your participation in this research is
        voluntary. You may decline to answer any or all of the following questions. You may decline
        further participation, at any time, without adverse consequences. Your anonymity is assured;
        the researchers who have requested your participation will not receive any personal
        information about you. We also record whether this page stays open and in view during the
        study; nothing else about your device is recorded.</p>
      </div>`,
    choices: ["I agree to participate", "I do not agree"],
    data: { task: "consent" },
    on_finish: (data) => {
      data.consented = data.response === 0;
      if (!data.consented) {
        // No end message here: jsPsych would paint it over the screen that on_finish renders.
        jsPsych.abortExperiment();
      }
    },
  };


  const task = WangTask.build(jsPsych, saver, EXPERIMENT, URL_PARAMS);
  await jsPsych.run([consent, ...task.timeline]);
})().catch((error) => {
  window.__startupError = error.stack || String(error);
  console.error(error);
  document.body.insertAdjacentHTML("beforeend", '<p class="startup-error">The study could not start. Please contact the researcher.</p>');
});
