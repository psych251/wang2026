/*
 * Phase 2 (best-practices rescue) of the Experiment 1 replication of Wang, Li & Bakkour (2026).
 * IVs: within-participant chosen/unchosen pair type and paired chosen-item outcome.
 * DVs: rating; response/choice/rt; chose_paired_reward/adaptive_choice; memory (recognition,
 *      pairing, choice and outcome memory); comprehension, attention and tab-visibility measures.
 * Trials: 24 ratings; 8 timed practice + 4 untimed decisions; 4 outcomes; 48 choices; 8 memory.
 * Randomization: seeded items, pairs, sides, order; exactly two rewarded chosen anchors.
 * Stop rule (unchanged from Phase 1): a missed practice choice is repeated once; missing the
 * repeat ends the session. All other exclusions are applied after data collection.
 *
 * Changes from Phase 1 (see the report's "Changes from Phase 1" table):
 *  - Original instruction text (supplied SVGs), split into shorter pages; spacebar advances
 *    after a 2 s delay. All deliberation instructions are shown before Practice Round 1.
 *  - Comprehension checks after the rating and deliberation instructions (one retry after
 *    re-reading; after a second failure the answers are shown and the task continues).
 *  - Attention-check practice before the final decisions.
 *  - Performance bonus per valuable final-phase pick, stated in the instructions.
 *  - Tab-visibility logging (see experiment.js on_data_update).
 *  - Memory test: cues are chosen or unchosen pictures ("seen" wording); recognized cues are
 *    followed by pairing, choice and outcome memory questions.
 */
(function () {
  "use strict";
  const D = window.WangDesign;
  const image = (filename, cls = "", extra = "") =>
    `<img class="object-image ${cls}" src="stimuli/${filename}" alt="Object" ${extra}>`;
  const sideBySide = (left, right, selected = null) =>
    `<div class="object-pair">${image(left, selected === "left" ? "selected" : "")}${image(right, selected === "right" ? "selected" : "")}</div>`;
  const keys = '<p class="key-hint"><kbd>J</kbd> Left <span class="key-gap"></span> Right <kbd>K</kbd></p>';
  const money = x => "$" + x.toFixed(2);
  // Original outcome images (Exp 2 code: Exemplars/coin.jpg and cross.jpg) were not archived.
  // Reward = yellow dollar sign; no reward = the same dollar sign with a red cross over it.
  const rewardIcon = rewarded => `<svg class="reward-icon" viewBox="0 0 200 200" role="img" aria-label="${rewarded ? "Reward" : "No reward"}">
    <text x="100" y="160" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="190"
      fill="#f5c400" stroke="#a07c00" stroke-width="4">$</text>
    ${rewarded ? "" : '<g stroke="#d61f1f" stroke-width="18" stroke-linecap="round"><line x1="35" y1="35" x2="165" y2="165"/><line x1="165" y1="35" x2="35" y2="165"/></g>'}</svg>`;

  // Original instruction wording, transcribed from the supplied Experiment 2 SVGs in
  // instructions/. Edits: typo and grammar fixes only, plus the Experiment 1 adaptations
  // noted inline (Phase 2 practice window is 7 s, as the original Exp 1 data suggest; outcomes follow the decision round;
  // researcher email/SONA retake text removed). Each array entry is one page.
  const TEXT = {
    overview: [
      `<p>In this study, you will act as a candidate tasked with selecting one of two items to become stamp pictures.
       You want to identify and choose the most valuable items. During the task, you will go through four phases:
       record browsing phase, deliberation phase, outcome announcement, and a final decision phase.</p>
       <p>In the record browsing phase, you will rate a list of items previously used as stamp pictures based on your intrinsic preference.
       In the deliberation phase, you will familiarize yourself with how the task works and choose one set of stamp pictures
       to be evaluated by the Board of Evaluation. Then, you will learn the values of your picks as either valuable or not
       during outcome announcement. Finally, you will prepare a portfolio of high-value stamp pictures.</p>`,
    ],
    ratings: [
      `<p>In this stage, you will look through a pile of item pictures that were once chosen as stamp pictures.
       While you have the record of the pictures, the information about their value status
       (a valuable stamp or a cheap, valueless stamp) remains unknown.</p>
       <p>Nonetheless, you can still look through each picture and rate it (on a slider bar: slide <strong>left</strong> for
       <strong>dislike</strong> and <strong>right</strong> for <strong>preference</strong>) to give yourself an overall
       impression of the item picture pool to be chosen from in the following phases.
       Your rating should reflect how much you personally like each picture.</p>`,
    ],
    deliberation: [
      `<p>During the deliberation phase, you will go through two practice rounds and one decision round of selecting an item.
       In each selection trial, you will be shown two items, and you will choose one of the items as more valuable to be made
       into a stamp picture (press <strong>J</strong> for the item on the <strong>left</strong> side and <strong>K</strong> for
       the item on the <strong>right</strong> side, and don't press both keys simultaneously).</p>
       <p>First, you will have two practice rounds to familiarize yourself with the items. Following each choice during the
       second round, you will be asked to rationalize your choice by typing the reasons into textboxes. Please notice that
       although your choices during the practice rounds won't be delivered to the Board of Evaluation, the letters of reasons
       can become affecting factors in the board's value judgement. Therefore, it's a good strategy to use the practice rounds
       as a setting stage for the official decision round.</p>`,
      `<p>After practice, you will make your decision in the third round. As a reminder, you will be shown two stamp pictures
       at a time and you will pick the more valuable one (press <strong>J</strong> for the item on the <strong>left</strong> side
       and <strong>K</strong> for the item on the <strong>right</strong> side, and don't press both keys simultaneously).</p>
       <p>It is important for you to make a cautious decision during this round, for you will only receive feedback on whether
       your choice was deemed a valuable stamp picture after you have made all the decisions to add to the high-valued
       portfolio you are collecting.</p>`,
      // Adapted from delintro4 for Experiment 1: 7 s practice window (Phase 2), untimed decision round,
      // no researcher email or SONA retake instructions.
      `<p><strong>Attention:</strong> Please pay attention to the task during the deliberation phase. Although it is encouraged
       to engage in cautious evaluation, failing to make a choice within 7 s in a practice round will prompt a warning sign,
       and failing to respond to the same trial again will end the whole task. There is no time limit in the decision round.</p>`,
    ],
    // learning2, with "first round" / "previous round" replaced by the decision round (Exp 1 Methods 2.3.3).
    outcomes: [
      `<p>The Board of Evaluation has now judged your choices from the decision round and made decisions on the value of
       your chosen items. You will only learn the value of the items you chose during the decision round.
       Please pay close attention to these values to aid in the next round of portfolio building.</p>`,
    ],
    // No original final-decision instruction was archived; Phase 1 text plus the bonus.
    final: bonus => [
      `<p>You will now choose between a different set of pictures. Use what you learned in the outcome announcement
       to choose the picture you think will appear on the more valuable stamp. For each picture pair, press
       <strong>J for left</strong> or <strong>K for right</strong> within <strong>7 seconds</strong>.</p>
       <p>Each picture you choose in this phase is added to your portfolio. You will receive a
       <strong>bonus of ${money(bonus.per_pick)} for every valuable stamp</strong> in your portfolio, up to
       ${money(bonus.per_pick * 48)}. Your bonus will be shown at the end of the study.</p>`,
      `<p>Occasionally, a letter will appear. When it does, press the matching letter on your keyboard.</p>
       <p>Let's practice this first.</p>`,
    ],
    // memory2, adapted to the Phase 2 memory test ("seen" cues and the added questions).
    memory: [
      `<p>Congratulations on finishing building up a portfolio. Let's now do a short memory test.</p>
       <p>Try to recall the items you saw during the deliberation phase. You will decide whether a certain item shown on the
       screen was one of the items you saw (<strong>1</strong> for <strong>Yes</strong>, and <strong>0</strong> for <strong>No</strong>).
       If you answer <strong>Yes</strong>, you will be asked to identify the item it was paired with among four choices
       (<strong>1</strong> for <strong>Option 1</strong>, <strong>2</strong> for <strong>Option 2</strong>,
       <strong>3</strong> for <strong>Option 3</strong>, <strong>4</strong> for <strong>Option 4</strong>),
       which of the two items you chose in the decision round (<strong>J</strong> for left, <strong>K</strong> for right),
       and whether it received a reward (<strong>1</strong> for <strong>Reward</strong>, <strong>0</strong> for <strong>No reward</strong>).</p>`,
    ],
  };

  // Comprehension questions: procedure only, never the relation between chosen/unchosen items.
  // Each correct answer is stated in the instruction text the participant just read.
  const CHECKS = {
    ratings: [
      { id: "rating_meaning", prompt: "What does your rating of each picture mean?",
        options: ["How much you personally like the picture", "How valuable you think its stamp will be", "How often you see this object in daily life"], correct: 0,
        answer: "Your rating of each picture means <strong>how much you personally like the picture</strong>." },
    ],
    deliberation: [
      { id: "submitted_round", prompt: "Which round's choices will be sent to the Board of Evaluation to judge their value?",
        options: ["The second practice round, with your written reasons", "The third round (the decision round)", "All three rounds"], correct: 1,
        answer: "<strong>Only your choices in the third round (the decision round)</strong> will be sent to the Board of Evaluation to judge their value." },
    ],
  };

  function build(jsPsych, saver, config, params) {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    const qa = params.get("qa") === "1" && (local || params.get("emulator") === "1");
    // ?short=1: shortened walkthrough for checking screens (offline; see experiment.js).
    const short = params.get("short") === "1";
    const preview = params.get("preview") === "1" || short;
    const count = (full, shortCount) => short ? Math.min(full, shortCount) : full;
    const seed = (local && params.has("seed")) ? Number(params.get("seed")) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0];
    const design = D.create(window.STIMULUS_MANIFEST, seed);
    const duration = ms => qa ? Math.min(ms, 20) : ms;
    const responseWindow = ms => qa ? 1500 : ms;
    const bonus = { per_pick: config.bonus_per_valuable_pick };
    const PAGE_DELAY = 2000;
    design.comprehension = {};
    design.attention_practice = {};
    window.__design = design;
    window.__jsPsych = jsPsych;
    const metadata = {
      design: "within-subjects", paradigm: "wang2026-experiment1", paradigm_version: "2.0.0-phase2-rescue",
      instructions_version: "original-svg-text-paginated-v1",
      random_seed: seed, stimulus_manifest: design.manifest_version, qa_run: qa, preview_run: preview, short_run: short,
      practice_stop_rule: "end_after_missed_repeat", source_protocol: "paper-exp1-and-archived-exp1-records",
      bonus_per_valuable_pick: bonus.per_pick, instruction_page_delay_ms: PAGE_DELAY,
    };
    jsPsych.data.addProperties(metadata);
    saver.updateParticipant(metadata);

    if (preview || qa) {
      const badge = document.createElement("div");
      badge.id = "preview-badge";
      badge.textContent = qa ? "AUTOMATED TEST: accelerated timing; exclude these data"
        : short ? "SHORT PREVIEW: a few trials per phase; no live database writes"
        : "PREVIEW: data download only; no live database writes";
      document.body.appendChild(badge);
    }

    // One instruction page: the text appears at once; "Press the spacebar to continue" is grayed
    // out and the spacebar disabled for PAGE_DELAY, so a double press cannot skip a page.
    // `note` (optional) is a line shown at the top of the page, e.g. after a wrong check answer.
    const page = (title, body, name, index, total, note = "") => {
      const html = ready => `<section class="instructions-screen" data-instruction-phase="${name}" data-page="${index + 1}">
        ${note ? `<p class="reread-note">${note}</p>` : ""}<h2>${title}</h2>${body}<p class="space-hint${ready ? "" : " pending"}">Press the <kbd>spacebar</kbd> to continue</p></section>`;
      return { timeline: [
        { type: jsPsychHtmlKeyboardResponse, stimulus: html(false), choices: "NO_KEYS", trial_duration: duration(PAGE_DELAY),
          data: { task: "instructions_delay", phase: name, page: index + 1 } },
        { type: jsPsychHtmlKeyboardResponse, stimulus: html(true), choices: [" "],
          data: { task: "instructions", phase: name, page: index + 1, n_pages: total, instruction_presentation: "original_text_paginated" },
          on_finish: data => { data.reading_ms = data.rt + duration(PAGE_DELAY); } },
      ] };
    };
    const pages = (title, name, bodies) => bodies.map((b, i) => page(title, b, name, i, bodies.length));
    const card = (title, body, name) => page(title, body, name, 0, 1);
    // Title slides advance on their own after 3 s, like the original enter_* screens.
    const titleSlide = (title, subtitle, name) => ({ type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS",
      trial_duration: duration(3000),
      stimulus: `<section class="title-slide" data-instruction-phase="${name}"><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</section>`,
      data: { task: "title_slide", phase: name } });

    // Comprehension check (one question): a wrong answer brings back the instruction page(s) that
    // contain the answer, with a note at the top of the page, then the question again. A second
    // wrong answer shows the correct answer for 3 s, and the task continues on its own.
    function comprehension(name, title, reviewBodies) {
      const q = CHECKS[name][0];
      const state = design.comprehension[name] = { attempt1_correct: null, attempt2_correct: null, answer_shown: false };
      const order = D.shuffle(q.options.map((_, i) => i), design.random);
      const question = n => ({ type: jsPsychHtmlButtonResponse,
        stimulus: `<div data-screen="comprehension" data-event="comp-${name}-${n}-${q.id}"><p class="phase-label">Instructions check</p><p class="comprehension-question">${q.prompt}</p></div>`,
        choices: order.map(i => q.options[i]), button_layout: "grid", grid_rows: null, grid_columns: 1,
        button_html: text => `<button class="jspsych-btn comprehension-option">${text}</button>`,
        data: { task: "comprehension", phase: name, attempt: n, question_id: q.id, correct_answer: q.options[q.correct] },
        on_finish: data => {
          data.selected_option = data.response === null ? null : q.options[order[data.response]];
          data.correct = data.response !== null && order[data.response] === q.correct;
          state["attempt" + n + "_correct"] = data.correct;
        } });
      const note = "That answer was not correct. Please read the instructions again.";
      const answerScreen = { type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(3000),
        stimulus: `<div data-screen="comprehension-answer"><p class="phase-label">Instructions check</p><p class="comprehension-answer">${q.answer}</p></div>`,
        data: { task: "comprehension_answer", phase: name } };
      return [
        question(1),
        { timeline: [...reviewBodies.map((body, i) => page(title, body, name + "_review", i, reviewBodies.length, i === 0 ? note : "")), question(2)],
          conditional_function: () => state.attempt1_correct === false },
        { timeline: [answerScreen],
          conditional_function: () => (state.answer_shown = state.attempt1_correct === false && state.attempt2_correct === false) },
      ];
    }

    const fixation = () => ({ type: jsPsychHtmlKeyboardResponse,
      stimulus: '<div class="fixation">+</div>', choices: "NO_KEYS", trial_duration: duration(750),
      data: { task: "fixation" } });
    const timeline = [{
      type: jsPsychPreload,
      images: [...new Set(window.STIMULUS_MANIFEST.categories.concat(window.STIMULUS_MANIFEST.memory_distractor_categories).flatMap(c => c.files))].map(f => "stimuli/" + f),
      message: "<h2>Loading study images</h2><p>Please keep this window open.</p>",
      max_load_time: 60000, continue_after_error: false,
      error_message: "<h2>Images could not be loaded</h2><p>Please check your connection and contact the researcher. Do not continue with missing images.</p>",
      data: { task: "preload" },
    },
    ...pages("Instructions", "welcome", TEXT.overview),
    titleSlide("Record Browsing Phase", "", "enter_ratings"),
    ...pages("Instructions - Record Browsing Phase", "ratings", TEXT.ratings),
    ...comprehension("ratings", "Instructions - Record Browsing Phase", TEXT.ratings)];

    for (const [i, item] of design.ratings.slice(0, count(design.ratings.length, 3)).entries()) {
      timeline.push({ type: jsPsychHtmlSliderResponse,
        stimulus: `<div data-screen="rating" data-event="rating-${i}"><p class="phase-label">Record Browsing Phase</p>${image(item.image)}</div>`,
        prompt: '<p class="rating-question">How much do you personally like this picture?</p>',
        labels: ["Strongly dislike", "Neutral", "Strongly like"], min: 0, max: 100, slider_start: 50,
        slider_width: 540, require_movement: true, button_label: "Continue",
        save_trial_parameters: { stimulus: false },
        data: { task: "preference_rating", trial_id: "initial_preference", category: item.category, image: item.image, rating_number: i + 1 },
        on_finish: data => { data.rating = data.response; },
      });
    }
    // All deliberation instructions come before Practice Round 1, as in the original.
    timeline.push(titleSlide("Deliberation Phase", "", "enter_deliberation"),
      ...pages("Instructions - Deliberation Phase", "deliberation", TEXT.deliberation),
      ...comprehension("deliberation", "Instructions - Deliberation Phase", TEXT.deliberation.slice(0, 2)));

    function deliberation(pair, round, order) {
      // jsPsych evaluates stimulus functions before on_start; initialize display state now.
      let [left, right] = D.shuffle([pair.a, pair.b], design.random);
      let selected = null, missed = false;
      const task = round === 3 ? "final_deliberation" : "deliberation";
      // Choice and selection-feedback screens share one layout, so nothing moves after a key press.
      const delibBody = sel => `<p class="phase-label">Deliberation Phase — ${round === 3 ? "Decision Round" : "Practice Round " + round}</p>${sideBySide(left.anchor, right.anchor, sel)}<p>Which picture will be on the more valuable stamp?</p>${keys}`;
      const choiceTrial = repeat => ({
        type: jsPsychHtmlKeyboardResponse, choices: ["j", "k"],
        trial_duration: round === 3 ? null : responseWindow(7000),
        stimulus: () => `<div data-screen="deliberation" data-event="delib-${round}-${order}${repeat ? "-repeat" : ""}">${delibBody(null)}</div>`,
        save_trial_parameters: { stimulus: false },
        data: { task: repeat ? "repeat_deliberation" : task, trial_id: repeat ? "repeat_deliberation" : task, round, pair_id: pair.id },
        on_start: trial => {
          trial.data = { ...trial.data, left_image: left.anchor, right_image: right.anchor,
            left_category: left.id, right_category: right.id, stimulus_type: pair.id };
        },
        on_finish: data => {
          Object.assign(data, { left_image: left.anchor, right_image: right.anchor,
            left_category: left.id, right_category: right.id, stimulus_type: pair.id });
          missed = data.response === null;
          data.timed_out = missed;
          data.choice = missed ? null : data.response.toLowerCase() === "j" ? "left" : "right";
          selected = data.choice;
          const chosen = selected === "left" ? left : selected === "right" ? right : null;
          data.chosen_image = chosen ? chosen.anchor : null;
          data.chosen_category = chosen ? chosen.id : null;
          data.unchosen_image = chosen ? (chosen === left ? right : left).anchor : null;
          data.unchosen_category = chosen ? (chosen === left ? right : left).id : null;
          if (round === 3 && chosen) {
            pair.chosen = chosen;
            pair.unchosen = chosen === pair.a ? pair.b : pair.a;
          }
          if (round < 3 && missed) design.practice_misses++;
          data.cumulative_practice_misses = design.practice_misses;
          // Original Exp 1 records: a missed practice choice is repeated once after a
          // warning; the session ends only when that repeated choice is also missed.
          if (repeat && missed) {
            design.terminated = true;
            jsPsych.abortExperiment();
          }
        },
      });
      const feedback = { type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(500),
        stimulus: () => `<div data-screen="selection">${delibBody(selected)}</div>`,
        save_trial_parameters: { stimulus: false }, data: { task: "selection_feedback", phase: task, pair_id: pair.id } };
      // Wording from the supplied original warning screen (trial_id deliberation_first_warning).
      const warning = { type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(3000),
        stimulus: "<p>You did not respond to the previous trial!<br>Please respond to this trial!</p>",
        data: { task: "missed_response_warning", trial_id: "deliberation_first_warning", pair_id: pair.id },
        // The repeated pair is shown with sides re-randomized, as in the original code.
        on_finish: () => { [left, right] = D.shuffle([pair.a, pair.b], design.random); } };
      // Decision Round choices are untimed, so only practice rounds can need a repeat.
      const children = [choiceTrial(false)];
      if (round < 3) children.push({ timeline: [warning, choiceTrial(true)], conditional_function: () => missed });
      children.push({ timeline: [feedback], conditional_function: () => !missed });
      if (round === 2) children.push({
        timeline: [{ type: jsPsychSurveyText,
          questions: [{ prompt: "Why did you choose that picture?", name: "reason", rows: 3, required: true }],
          data: { task: "choice_rationale", trial_id: "reasons", pair_id: pair.id },
          on_finish: data => { data.chosen_image = selected === "left" ? left.anchor : right.anchor; },
        }], conditional_function: () => !missed,
      });
      children.push(fixation());
      return { timeline: children };
    }
    // Round title cards only name the round; the instructions themselves came before round 1.
    const roundCards = {
      1: titleSlide("Practice Round 1", "Respond within 7 seconds.", "practice1"),
      2: titleSlide("Practice Round 2", "Respond within 7 seconds, then type the reasons for each choice.", "practice2"),
      3: titleSlide("Decision Round", "There is no time limit for this round.", "decision_round"),
    };
    for (let round = 1; round <= 3; round++) {
      timeline.push(roundCards[round]);
      // Short runs: two pairs per practice round; the Decision Round keeps all four pairs
      // because those choices define the chosen/unchosen items for every later phase.
      D.shuffle(design.pairs, design.random).slice(0, round === 3 ? 4 : count(4, 2))
        .forEach((p, i) => timeline.push(deliberation(p, round, i)));
    }

    timeline.push({
      timeline: [titleSlide("Outcome Announcement", "", "enter_outcomes"),
        ...pages("Instructions - Outcome Announcement", "outcomes", TEXT.outcomes)],
      on_timeline_start: () => {
        D.assignRewards(design);
        const assignments = design.pairs.map(p => ({ pair_id: p.id,
          chosen_image: p.chosen.anchor, chosen_category: p.chosen.id,
          unchosen_image: p.unchosen.anchor, unchosen_category: p.unchosen.id, chosen_reward: p.reward }));
        saver.updateParticipant({ assignments, practice_misses: design.practice_misses });
      },
    });
    for (const pair of D.shuffle(design.pairs, design.random).slice(0, count(4, 2))) {
      timeline.push({ type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(3000),
        stimulus: () => `<div data-screen="outcome" class="outcome-screen"><p class="phase-label">Outcome Announcement</p><div class="object-pair">${image(pair.chosen.anchor)}<div id="reward-reveal" class="reward-panel" style="visibility:hidden">${rewardIcon(pair.reward)}<p>${pair.reward ? "Reward" : "No reward"}</p></div></div></div>`,
        on_load: () => jsPsych.pluginAPI.setTimeout(() => {
          const panel = document.getElementById("reward-reveal");
          if (panel) panel.style.visibility = "visible";
        }, duration(1000)),
        save_trial_parameters: { stimulus: false }, data: { task: "outcome_learning", trial_id: "reward_learning", pair_id: pair.id },
        on_finish: data => Object.assign(data, { chosen_image: pair.chosen.anchor, chosen_category: pair.chosen.id,
          unchosen_image: pair.unchosen.anchor, unchosen_category: pair.unchosen.id,
          chosen_reward: pair.reward, stimulus_type: String(pair.reward), image_only_ms: 1000, outcome_visible_ms: 2000 }),
      }, fixation());
    }

    // Final decision instructions, then attention-check practice. Practice letters exclude
    // J and K so that the choice keys are never the correct answer.
    const finalTitle = "Instructions - Final Decision Phase";
    timeline.push({ timeline: [titleSlide("Final Decision Phase", "", "enter_final_choices"),
      ...pages(finalTitle, "final_choices", TEXT.final(bonus))], on_timeline_start: () => D.finalChoices(design) });
    const practiceLetters = "abcdefghilmnopqrstuvwxyz";
    const practice = design.attention_practice = { attempt1_correct: null, attempt2_correct: null, rule_shown: false };
    const practiceLetter = attemptNo => {
      let letter;
      return { type: jsPsychHtmlKeyboardResponse, choices: "ALL_KEYS", trial_duration: responseWindow(15000),
        stimulus: () => {
          letter = practiceLetters[Math.floor(design.random() * practiceLetters.length)];
          return `<div data-screen="attention" data-event="attention-practice-${attemptNo}" class="attention-letter">${letter.toUpperCase()}</div>`;
        },
        save_trial_parameters: { stimulus: false },
        data: { task: "attention_practice", trial_id: "attention_practice", attempt: attemptNo },
        on_finish: data => {
          data.letter = letter;
          data.correct = data.response !== null && data.response.toLowerCase() === letter;
          practice["attempt" + attemptNo + "_correct"] = data.correct;
        } };
    };
    const timedMessage = (html, ms, name) => ({ type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS",
      trial_duration: duration(ms), stimulus: html, data: { task: "attention_practice_feedback", phase: name } });
    const correctMessage = timedMessage('<p class="practice-feedback correct-feedback">Correct!</p>', 1500, "correct");
    timeline.push(practiceLetter(1),
      { timeline: [correctMessage], conditional_function: () => practice.attempt1_correct === true },
      { timeline: [
        timedMessage('<p class="practice-feedback incorrect-feedback">Please press the letter shown on the screen, not J or K.<br>Let\'s try once more.</p>', 3000, "reminder"),
        practiceLetter(2),
        { timeline: [correctMessage], conditional_function: () => practice.attempt2_correct === true },
        { timeline: [timedMessage('<p class="practice-feedback">When a letter appears, press <strong>that same letter</strong> on your keyboard<br>(for example, if you see <strong>R</strong>, press R).</p>', 4000, "rule")],
          conditional_function: () => (practice.rule_shown = practice.attempt2_correct === false) },
      ], conditional_function: () => practice.attempt1_correct === false },
      titleSlide("Build Your Portfolio", "The practice is over. The final decisions start now.", "final_start"));

    const finalBody = (item, sel) => `<p class="phase-label">Final Decision Phase: Build Your Portfolio</p>${sideBySide(item.left.image, item.right.image, sel)}<p>Which picture will be on the more valuable stamp?</p>${keys}`;
    for (let i = 0; i < count(48, 6); i++) {
      let item, selected, hasAttention = false, letter;
      timeline.push({ type: jsPsychHtmlKeyboardResponse, choices: ["j", "k"], trial_duration: responseWindow(7000),
        stimulus: () => {
          item = design.final_choices[i];
          return `<div data-screen="final-choice" data-event="final-${i}">${finalBody(item, null)}</div>`;
        },
        save_trial_parameters: { stimulus: false }, data: { task: "final_choice", trial_id: "value_judgement", choice_number: i + 1 },
        on_start: trial => {
          item = design.final_choices[i];
          trial.data = { ...trial.data, choice_id: item.id, pair_type: item.pair_type, stimulus_type: item.stimulus_type,
            repetition: item.repetition, left_image: item.left.image, right_image: item.right.image,
            left_category: item.left.category, right_category: item.right.category,
            left_paired_reward: item.left.reward, right_paired_reward: item.right.reward,
            left_reward_status: item.left.reward ? "reward" : "unreward",
            right_reward_status: item.right.reward ? "reward" : "unreward",
            left_source_pair: item.left.pair_id, right_source_pair: item.right.pair_id };
        },
        on_finish: data => {
          Object.assign(data, { choice_id: item.id, pair_type: item.pair_type, stimulus_type: item.stimulus_type,
            repetition: item.repetition, left_image: item.left.image, right_image: item.right.image,
            left_category: item.left.category, right_category: item.right.category,
            left_paired_reward: item.left.reward, right_paired_reward: item.right.reward,
            left_reward_status: item.left.reward ? "reward" : "unreward",
            right_reward_status: item.right.reward ? "reward" : "unreward",
            left_source_pair: item.left.pair_id, right_source_pair: item.right.pair_id });
          data.timed_out = data.response === null;
          selected = data.timed_out ? null : data.response.toLowerCase() === "j" ? "left" : "right";
          const picked = selected ? item[selected] : null;
          data.choice = selected;
          data.selected_image = picked ? picked.image : null;
          data.selected_category = picked ? picked.category : null;
          // Reward here ALWAYS means the outcome of the originally CHOSEN counterpart.
          // Unchosen images never receive direct feedback; avoid reversing these labels.
          data.chose_paired_reward = picked ? picked.reward === 1 : null;
          data.chose_inferred_high = picked && item.pair_type === "unchosen" ? picked.reward === 0 : null;
          // Bonus scoring uses this same definition of a valuable pick: the rewarded category in
          // chosen pairs, and the category whose chosen partner was unrewarded in unchosen pairs.
          data.adaptive_choice = picked ? (item.pair_type === "chosen" ? picked.reward === 1 : picked.reward === 0) : null;
          hasAttention = short ? i === 1 || i === 4
            : i >= 4 && picked !== null && design.random() < 3 / 17;
          letter = String.fromCharCode(97 + Math.floor(design.random() * 26));
        },
      }, { type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(500),
        stimulus: () => `<div data-screen="selection">${finalBody(item, selected)}</div>`,
        save_trial_parameters: { stimulus: false }, data: { task: "selection_feedback", phase: "final_choice" },
      }, {
        // Original Exp 1 records contain timed-out letter checks (answered RTs up to 14.9 s),
        // so Exp 1 had a limit; 15 s is inferred. The supplied Exp 2 code is untimed.
        timeline: [{ type: jsPsychHtmlKeyboardResponse, choices: "ALL_KEYS", trial_duration: responseWindow(15000),
          stimulus: () => `<div data-screen="attention" data-event="attention-${i}" class="attention-letter">${letter.toUpperCase()}</div>`,
          save_trial_parameters: { stimulus: false }, data: { task: "attention_check", trial_id: "attention_checker", after_choice: i + 1 },
          on_finish: data => { data.letter = letter; data.correct = data.response !== null && data.response.toLowerCase() === letter; },
        }, { type: jsPsychHtmlKeyboardResponse, choices: "NO_KEYS", trial_duration: duration(300),
          stimulus: () => `<div class="fixation ${jsPsych.data.get().last(1).values()[0].correct ? "correct-feedback" : "incorrect-feedback"}">+</div>`,
          data: { task: "attention_feedback" },
        }], conditional_function: () => hasAttention,
      }, fixation());
    }

    timeline.push({
      timeline: [titleSlide("Memory Test", "", "enter_memory"),
        ...pages("Instructions - Memory Test", "memory", TEXT.memory)],
      on_timeline_start: () => {
        D.memoryTrials(design, window.STIMULUS_MANIFEST);
        // Short runs show old, new, old so the follow-up questions appear.
        if (short) {
          const olds = design.memory_trials.filter(t => t.is_old), news = design.memory_trials.filter(t => !t.is_old);
          design.memory_trials = [olds[0], news[0], olds[1]];
        }
      },
    });
    const memoryFields = item => ({ memory_id: item.id, pair_id: item.pair_id, cue_image: item.image,
      cue_category: item.category, cue_role: item.cue_role, chosen_reward: item.chosen_reward,
      chosen_image: item.chosen_image, unchosen_image: item.unchosen_image });
    for (let i = 0; i < count(8, 3); i++) {
      let item, oldResponse = false, pairedImage = null, pairSides = null, selectedImage = null;
      timeline.push({ type: jsPsychHtmlKeyboardResponse, choices: ["1", "0"], trial_duration: qa ? 1500 : 90000,
        stimulus: () => {
          item = design.memory_trials[i];
          return `<div data-screen="item-memory" data-event="memory-${i}"><p class="phase-label">Memory Test</p>${image(item.image)}<p>Did you see this picture during the Deliberation Phase?</p><p class="key-hint"><kbd>1</kbd> Yes <span class="key-gap"></span><kbd>0</kbd> No</p></div>`;
        },
        save_trial_parameters: { stimulus: false }, data: { task: "item_memory", trial_id: "memory_test" },
        on_start: trial => {
          item = design.memory_trials[i];
          trial.data = { ...trial.data, ...memoryFields(item), image: item.image, category: item.category,
            is_old: item.is_old, answer: item.is_old ? "1" : "0", stimulus_type: item.is_old ? "100" : "101" };
        },
        on_finish: data => {
          Object.assign(data, memoryFields(item), { image: item.image, category: item.category,
            is_old: item.is_old, answer: item.is_old ? "1" : "0", stimulus_type: item.is_old ? "100" : "101" });
          oldResponse = data.response === "1";
          data.responded_old = oldResponse;
          data.timed_out = data.response === null;
          data.correct = !data.timed_out && oldResponse === item.is_old;
          data.hit = item.is_old && oldResponse;
          data.false_alarm = !item.is_old && oldResponse;
        },
      }, {
        // After any "yes": pairing, then which of the two was chosen, then reward. Wrong answers
        // never stop the sequence. The choice question shows the cue next to the picture the
        // participant paired it with, so nothing they did not select is ever revealed. After a
        // yes to a new picture (false alarm) the same questions run but are not scored.
        timeline: [{ type: jsPsychHtmlKeyboardResponse, choices: ["1", "2", "3", "4"], trial_duration: qa ? 1500 : 90000,
          stimulus: () => `<div data-screen="association-memory" data-event="association-${i}"><p class="phase-label">Memory Test</p><p>Which picture was shown alongside the picture you just recognized during the Deliberation Phase?</p><div class="memory-options">${item.options.map((o, j) => `<figure>${image(o.image)}<figcaption><kbd>${j + 1}</kbd></figcaption></figure>`).join("")}</div><p>Press the number below your choice.</p></div>`,
          save_trial_parameters: { stimulus: false }, data: { task: "associative_memory", trial_id: "pick_pair" },
          on_start: trial => {
            trial.data = { ...trial.data, ...memoryFields(item),
              option_images: item.options.map(o => o.image), option_roles: item.options.map(o => o.role),
              correct_option: item.correct_option };
          },
          on_finish: data => {
            Object.assign(data, memoryFields(item), { option_images: item.options.map(o => o.image),
              option_roles: item.options.map(o => o.role), correct_option: item.correct_option });
            data.timed_out = data.response === null;
            pairedImage = data.timed_out ? null : item.options[Number(data.response) - 1].image;
            data.paired_image = pairedImage;
            data.scored = item.is_old;
            data.correct = item.is_old ? !data.timed_out && Number(data.response) === item.correct_option : null;
          },
        }, {
          timeline: [{
            type: jsPsychHtmlKeyboardResponse, choices: ["j", "k"], trial_duration: qa ? 1500 : 90000,
            stimulus: () => {
              pairSides = D.shuffle([item.image, pairedImage], design.random);
              return `<div data-screen="choice-memory" data-event="choice-memory-${i}"><p class="phase-label">Memory Test</p>${sideBySide(pairSides[0], pairSides[1])}<p>Which of these two pictures did you choose in the Decision Round of the Deliberation Phase?</p>${keys}</div>`;
            },
            save_trial_parameters: { stimulus: false }, data: { task: "choice_memory", trial_id: "recall_choice" },
            on_finish: data => {
              Object.assign(data, memoryFields(item), { left_image: pairSides[0], right_image: pairSides[1],
                paired_image: pairedImage, pair_shown_is_true_pair: item.is_old && pairedImage === item.partner_image });
              data.timed_out = data.response === null;
              data.choice = data.timed_out ? null : data.response.toLowerCase() === "j" ? "left" : "right";
              selectedImage = data.choice === "left" ? pairSides[0] : data.choice === "right" ? pairSides[1] : null;
              data.selected_image = selectedImage;
              // Scored as a judgment about the cue: picking the cue = "I chose this picture".
              data.picked_cue = data.timed_out ? null : selectedImage === item.image;
              data.scored = item.is_old;
              data.correct = item.is_old ? !data.timed_out && data.picked_cue === (item.cue_role === "chosen") : null;
            },
          }, {
            type: jsPsychHtmlKeyboardResponse, choices: ["1", "0"], trial_duration: qa ? 1500 : 90000,
            stimulus: () => `<div data-screen="outcome-memory" data-event="outcome-memory-${i}"><p class="phase-label">Memory Test</p>${selectedImage ? image(selectedImage) : ""}<p>Did the picture you chose receive a reward?</p><p class="key-hint"><kbd>1</kbd> Reward <span class="key-gap"></span><kbd>0</kbd> No reward</p></div>`,
            save_trial_parameters: { stimulus: false }, data: { task: "outcome_memory", trial_id: "recall_outcome" },
            on_finish: data => {
              Object.assign(data, memoryFields(item), { selected_image: selectedImage });
              data.timed_out = data.response === null;
              data.responded_reward = data.timed_out ? null : data.response === "1";
              // Scored against this pair's outcome (the reward given to the pair's chosen picture).
              data.scored = item.is_old;
              data.correct = item.is_old ? !data.timed_out && data.responded_reward === (item.chosen_reward === 1) : null;
            },
          }],
          // A pairing timeout leaves no second picture to show, so the remaining two questions are skipped.
          conditional_function: () => pairedImage !== null,
        }], conditional_function: () => oldResponse,
      }, fixation());
    }
    // Optional course-template questions stay after all scientific measures.
    timeline.push({ type: jsPsychSurvey,
      survey_json: { title: "Background Questions", description: "The following questions are optional. You may skip any question you prefer not to answer.",
        showQuestionNumbers: "off", completeText: "Continue", pages: [{ elements: [
        { type: "text", name: "age", title: "How old are you? (optional)", inputType: "number", min: 18, max: 120 },
        { type: "radiogroup", name: "gender", title: "What is your gender? (optional)", choices: ["Woman", "Man", "Non-binary", "Prefer not to say"], showOtherItem: true },
        { type: "boolean", name: "native_english", title: "Is English your first language? (optional)", labelTrue: "Yes", labelFalse: "No" },
      ] }] }, data: { task: "demographics" },
    }, { type: jsPsychSurveyLikert,
      questions: [{ prompt: "How clear were the instructions? (optional)", name: "clarity", required: false,
        labels: ["Very unclear", "Unclear", "Neutral", "Clear", "Very clear"] }], data: { task: "feedback_likert" },
    }, { type: jsPsychSurveyText,
      questions: [{ prompt: "Do you have any comments about the study or problems you encountered? Please do not include your name or contact details. (optional)", name: "comments", rows: 3 }], data: { task: "feedback_text" },
    });

    // Bonus: one valuable pick = adaptive_choice true on a final choice (timeouts earn nothing).
    const computeBonus = () => {
      const picks = jsPsych.data.get().filter({ task: "final_choice" }).values().filter(t => t.adaptive_choice === true).length;
      return { picks, amount: Math.round(picks * bonus.per_pick * 100) / 100 };
    };
    let earned = { picks: 0, amount: 0 };
    // jsPsych evaluates stimulus functions before on_start, so the bonus is computed here.
    timeline.push({ type: jsPsychHtmlButtonResponse, choices: ["Finish"],
      stimulus: () => {
        earned = computeBonus();
        saver.updateParticipant({ bonus_valuable_picks: earned.picks, bonus_usd: earned.amount,
          comprehension: design.comprehension, attention_practice: design.attention_practice,
          ...(window.WangTabs ? { tab_summary: window.WangTabs.summary() } : {}) });
        return debrief();
      },
      data: { task: "debrief" },
      on_finish: data => { data.bonus_valuable_picks = earned.picks; data.bonus_usd = earned.amount; },
    });
    function debrief() {
      return `<section class="debrief-screen"><h2>Debrief</h2>
        <p class="bonus-line">You chose <strong>${earned.picks}</strong> valuable stamps in the Final Decision Phase, so your bonus is
        <strong>${money(earned.amount)}</strong>. It will be paid through Prolific after your submission is reviewed.</p>
        <p>This study asks how the outcomes of earlier choices guide later decisions about new pictures,
        including pictures related to options you did not choose. For example, learning that a stamp you chose
        was not valuable might lead you to think the alternative would have been better.
        We want to understand whether that judgment also extends to other pictures in the same category.</p>
        <p>The memory test helps us explore how remembering earlier choices and picture pairings relates to these later decisions.</p>
        <p>The stamp values were assigned for the experiment: two of your four chosen pictures were randomly assigned
        a reward, and two were assigned no reward. There was no Board of Evaluation, and your written explanations did not determine
        these outcomes. This cover story was used to encourage careful consideration of your choices. Your bonus was calculated
        from the outcomes you were shown, as described in the instructions.</p>
        <p>For questions, contact <a href="mailto:${config.contact_email}"><strong>${config.contact_email}</strong></a>.
        Select <strong>Finish</strong> to save your responses.</p></section>`;
    }
    return { timeline, design, qa, preview, short };
  }
  window.WangTask = { build };
})();
