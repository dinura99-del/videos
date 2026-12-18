/**
 * ACT II (Scenes 05 – 08 · 153.716s -> 330.216s) — Pure Editorial After Effects Cinema
 *  - Zero enclosing black borders or drop shadows
 *  - Audio-reactive pacing, clean matte data graphics, 2.5D parallax
 */
import {
  AE,
  PAL,
  S,
  W,
  H,
  audioAt,
  beginLayer,
  clamp,
  drawCheckDot,
  drawCleanArrow,
  drawEditorialHeader,
  drawLabelTag,
  drawMaskedLine,
  drawMattePanel,
  drawMinimalClock,
  drawMixedHeadline,
  drawText,
  endLayer,
  lerp,
  norm,
} from './core.mjs';

// ============================================================================
// SCENE 05 (153.716 -> 166.197s) — BRIDGE: 11 LINES, 11 TUGS -> FORCE 02
// ============================================================================
export function drawScene05(ctx, t, bg) {
  const l = t - S[5].start;
  const dur = S[5].slotEnd - S[5].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '04', 'THE BRIDGE · FORCE 02', l, dur, false, PAL.amberDeep);

  // Left Editorial Narrative
  drawMixedHeadline(
    ctx,
    [
      { text: 'Look at your ' },
      { text: 'list again.', serif: true, underline: PAL.rose, hlProg: norm(l, 0.2, 1.4) },
    ],
    110,
    240,
    norm(l, 0.05, 0.8),
    { size: 78, color: PAL.ink }
  );

  // 1.5s -> "Every line is a small itch, 11 lines, 11 little tugs on your attention."
  const p11 = AE.expoOut(norm(l, 1.8, 2.8));
  if (p11 > 0.01) {
    drawText(ctx, '11', 110, 425, {
      font: '900 165px Geist900',
      tracking: -8,
      color: PAL.roseDeep,
      alpha: p11,
      dy: (1 - p11) * 40,
    });
    drawMaskedLine(ctx, 'little tugs', 310, 395, norm(l, 3.3, 4.3), {
      font: 'italic 68px SerifItalic',
      color: PAL.ink,
    });
    drawMaskedLine(ctx, 'on your attention.', 310, 466, norm(l, 4.2, 5.4), {
      font: '700 44px Geist700',
      color: PAL.inkMid,
    });
  }

  // 7.4s -> "And the tools we use to fix that, that's Force number two."
  if (l >= 7.2) {
    const f2 = AE.expoOut(norm(l, 7.3, 8.4));
    drawMattePanel(ctx, 110, 625, 760, 225, PAL.studio, 28, f2);
    drawText(ctx, 'NEXT CHAPTER', 160, 682, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.amber,
      alpha: f2,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Force 02: ' },
        { text: 'The Tools', serif: true, color: PAL.amber },
      ],
      160,
      768,
      norm(l, 8.0, 9.4),
      { size: 64, color: PAL.light, alpha: f2 }
    );
  }

  // Right: 11 Matte Horizontal Strips with Gentle Audio-Reactive Pull Waves
  const items11 = [
    'Reply to client email',
    'Finish quarterly report',
    'Schedule dentist visit',
    'Organize project files',
    'Review team presentation',
    'Pay utility invoice',
    'Fix sudden calendar clash',
    'Follow up on open thread',
    'Update sprint notes',
    'Prep slides for tomorrow',
    'Replace kitchen light',
  ];
  const f2Shift = AE.expoOut(norm(l, 7.4, 9.0));
  for (let i = 0; i < 11; i++) {
    const rowIn = AE.expoOut(norm(l, 0.25 + i * 0.14, 0.8 + i * 0.14));
    if (rowIn <= 0.01) continue;
    const ry = 148 + i * 74;
    const tug = Math.sin(au.phase * 4.8 + i * 0.72) * (6 + au.env * 8) * (1 - f2Shift * 0.55);
    const rx = 980 + tug + (1 - rowIn) * 60;
    const tint = i === 10 || i === 6 ? PAL.roseTint : PAL.paperWhite;

    drawMattePanel(ctx, rx, ry, 830, 58, tint, 16, rowIn);
    ctx.save();
    ctx.globalAlpha = rowIn;
    ctx.fillStyle = i >= 7 ? PAL.roseDeep : PAL.lilacDeep;
    ctx.beginPath();
    ctx.arc(rx + 32, ry + 29, 6.5, 0, Math.PI * 2);
    ctx.fill();
    drawText(ctx, `${String(i + 1).padStart(2, '0')}  ${items11[i]}`, rx + 58, ry + 29, {
      font: '500 22px Geist500',
      color: PAL.ink,
    });
    drawText(ctx, 'OPEN', rx + 795, ry + 29, {
      font: '600 14px Mono600',
      align: 'right',
      color: i >= 7 ? PAL.roseDeep : PAL.inkMute,
    });
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 06 (166.197 -> 229.417s) — EFFICIENCY TRAP & 2025 AI STUDY
// ============================================================================
export function drawScene06(ctx, t, bg) {
  const l = t - S[6].start;
  const dur = S[6].slotEnd - S[6].start;
  const au = audioAt(t);

  const darkTrans = AE.whip(norm(l, 35.3, 36.1));
  ctx.drawImage(bg.paper, 0, 0);
  if (darkTrans > 0.005) {
    ctx.save();
    ctx.globalAlpha = darkTrans;
    ctx.drawImage(bg.studio, 0, 0);
    ctx.restore();
  }

  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '05', 'FORCE 02 · THE EFFICIENCY TRAP', l, dur, darkTrans > 0.5, PAL.amberDeep);

  // BEAT 1 (0..21.6s): Ruth Schwartz Cowan — Appliances Raised Standards
  if (l < 22.0) {
    const b1Out = 1 - AE.expoOut(norm(l, 21.1, 21.8));
    ctx.save();
    ctx.globalAlpha = b1Out;

    drawText(ctx, 'HISTORIAN RUTH SCHWARTZ COWAN', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.amberDeep,
      alpha: AE.expoOut(norm(l, 5.5, 6.6)),
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Machines made ' },
        { text: 'work easier —', serif: true, underline: PAL.amber, hlProg: norm(l, 1.2, 3.0) },
      ],
      110,
      248,
      norm(l, 0.1, 1.2),
      { size: 70, color: PAL.ink }
    );
    drawMaskedLine(ctx, 'so standards went up.', 110, 336, norm(l, 9.8, 11.2), {
      font: '800 66px Geist800',
      color: PAL.ink,
    });

    // Left: Minimal Matte Washer Drum Graphic (clean geometric arcs, zero heavy borders)
    const drumIn = AE.expoOut(norm(l, 0.5, 1.6));
    const cx = 390;
    const cy = 670;
    drawMattePanel(ctx, 110, 445, 560, 450, PAL.amberTint, 28, drumIn);
    ctx.save();
    ctx.globalAlpha = drumIn;
    ctx.strokeStyle = PAL.amberDeep;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();

    const spin = au.phase * lerp(1.5, 5.5, norm(l, 10, 18));
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 86, spin, spin + Math.PI * 1.15);
    ctx.stroke();
    ctx.strokeStyle = PAL.amber;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -spin * 1.3, -spin * 1.3 + Math.PI * 0.9);
    ctx.stroke();
    drawText(ctx, 'WASH CYCLE', cx, 495, { font: '600 17px Mono600', color: PAL.amberDeep, align: 'center' });
    ctx.restore();

    // Right: Expected Drop vs Actual Surge ("1 wear, not 1 week")
    const rightIn = AE.expoOut(norm(l, 3.0, 4.5));
    drawMattePanel(ctx, 730, 445, 1080, 450, PAL.paperWhite, 28, rightIn);

    const dropBar = AE.expoOut(norm(l, 3.8, 5.5));
    drawText(ctx, 'EXPECTED HOUSEWORK', 790, 515, { font: '600 18px Mono600', color: PAL.inkMute, alpha: rightIn });
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(790, 548, 920, 32, 16);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(790, 548, lerp(820, 240, dropBar), 32, 16);
    ctx.fill();
    drawText(ctx, 'Once a week', 1710, 515, { font: '600 22px Geist600', color: PAL.sageDeep, align: 'right', alpha: rightIn });

    const surgeIn = AE.expoOut(norm(l, 11.2, 14.5));
    if (surgeIn > 0.01) {
      drawText(ctx, 'ACTUAL STANDARD', 790, 668, { font: '600 18px Mono600', color: PAL.roseDeep, alpha: surgeIn });
      ctx.fillStyle = PAL.paperWarm;
      ctx.beginPath();
      ctx.roundRect(790, 700, 920, 42, 21);
      ctx.fill();
      ctx.fillStyle = PAL.rose;
      ctx.beginPath();
      ctx.roundRect(790, 700, 890 * surgeIn, 42, 21);
      ctx.fill();
      drawText(ctx, 'After ONE wear (7× volume)', 1710, 668, {
        font: '700 24px Geist700',
        color: PAL.roseDeep,
        align: 'right',
        alpha: surgeIn,
      });
      drawText(ctx, 'Faster tools invite higher volume — not free time.', 790, 815, {
        font: 'italic 38px SerifItalic',
        color: PAL.ink,
        alpha: AE.expoOut(norm(l, 15.5, 17.5)),
      });
    }
    ctx.restore();
  }

  // BEAT 2 (21.6..35.6s): Oliver Burkeman — Email Loop (The Efficiency Trap)
  if (l >= 21.5 && l < 36.0) {
    const b2In = AE.expoOut(norm(l, 21.6, 22.4));
    const b2Out = 1 - AE.expoOut(norm(l, 35.1, 35.8));
    ctx.save();
    ctx.globalAlpha = b2In * b2Out;

    drawText(ctx, 'OLIVER BURKEMAN · EMAIL FEEDBACK LOOP', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.lilacDeep,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'The faster you reply, the faster ' },
        { text: 'it fills back up.', serif: true, underline: PAL.rose, hlProg: norm(l, 25.0, 27.5) },
      ],
      110,
      250,
      norm(l, 22.0, 23.4),
      { size: 64, color: PAL.ink }
    );

    // Two clean matte nodes with accelerating bezier packets cycling between them
    const fastFactor = lerp(1.0, 3.0, norm(l, 24.5, 31.5));
    drawMattePanel(ctx, 110, 395, 500, 380, PAL.paperWhite, 28, 1);
    drawText(ctx, 'YOUR OUTBOX', 360, 465, { font: '600 19px Mono600', color: PAL.lilacDeep, align: 'center' });
    drawText(ctx, 'Quick reply', 360, 560, { font: '800 44px Geist800', color: PAL.ink, align: 'center' });
    drawLabelTag(ctx, `${fastFactor.toFixed(1)}× SPEED`, 360, 645, {
      bg: PAL.lilacTint,
      fg: PAL.lilacDeep,
      align: 'center',
      h: 40,
    });

    const inboxCount = l < 28.8 ? 0 : Math.min(99, Math.round(AE.expoOut(norm(l, 28.8, 32.5)) * 99));
    drawMattePanel(ctx, 1310, 395, 500, 380, inboxCount > 10 ? PAL.roseTint : PAL.sageTint, 28, 1);
    drawText(ctx, 'YOUR INBOX', 1560, 465, {
      font: '600 19px Mono600',
      color: inboxCount > 10 ? PAL.roseDeep : PAL.sageDeep,
      align: 'center',
    });
    drawText(ctx, inboxCount === 0 ? '0' : `${inboxCount}+`, 1560, 585, {
      font: '900 120px Geist900',
      color: inboxCount > 10 ? PAL.roseDeep : PAL.sageDeep,
      align: 'center',
    });
    drawText(ctx, inboxCount === 0 ? 'Clean — for a second' : 'Filled faster than ever', 1560, 695, {
      font: '600 24px Geist600',
      color: PAL.inkMid,
      align: 'center',
    });

    // Upper & Lower Curved Bezier Arrows + Flying Packets
    ctx.strokeStyle = PAL.lilacDeep;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(630, 500);
    ctx.bezierCurveTo(840, 380, 1080, 380, 1290, 500);
    ctx.stroke();

    ctx.strokeStyle = PAL.roseDeep;
    ctx.beginPath();
    ctx.moveTo(1290, 670);
    ctx.bezierCurveTo(1080, 790, 840, 790, 630, 670);
    ctx.stroke();

    for (let k = 0; k < 3; k++) {
      const u1 = ((au.phase * 0.42 * fastFactor + k / 3) % 1);
      const px1 = lerp(630, 1290, u1);
      const py1 = 500 - Math.sin(u1 * Math.PI) * 90;
      ctx.fillStyle = PAL.lilacDeep;
      ctx.beginPath();
      ctx.arc(px1, py1, 10, 0, Math.PI * 2);
      ctx.fill();

      const u2 = ((au.phase * 0.42 * fastFactor + k / 3 + 0.16) % 1);
      const px2 = lerp(1290, 630, u2);
      const py2 = 670 + Math.sin(u2 * Math.PI) * 90;
      ctx.fillStyle = PAL.roseDeep;
      ctx.beginPath();
      ctx.arc(px2, py2, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    if (l >= 32.8) {
      drawMixedHeadline(
        ctx,
        [{ text: 'The ' }, { text: 'Efficiency Trap.', serif: true, color: PAL.roseDeep }],
        W * 0.5,
        895,
        norm(l, 33.0, 34.0),
        { size: 68, color: PAL.ink, align: 'center' }
      );
    }
    ctx.restore();
  }

  // BEAT 3 (35.6..63.2s): 2025 AI Developer Study (Felt +20% vs Clock -19%) on Espresso Dark
  if (l >= 35.6) {
    const b3In = AE.expoOut(norm(l, 35.8, 36.8));
    ctx.save();
    ctx.globalAlpha = b3In;

    drawText(ctx, '2025 RANDOMIZED STUDY · EXPERIENCED DEVELOPERS', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.amber,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Feeling productive vs. ' },
        { text: 'being productive.', serif: true, color: PAL.rose },
      ],
      110,
      250,
      norm(l, 36.2, 38.2),
      { size: 68, color: PAL.light }
    );

    // Diverging Center-Datum Chart (Zero Borders)
    const pFelt = AE.expoOut(norm(l, 40.5, 45.8));
    const pClock = AE.expoOut(norm(l, 47.4, 50.6));

    drawMattePanel(ctx, 110, 365, 825, 360, PAL.studioSurface, 28, 1);
    drawText(ctx, 'DEVELOPERS FELT', 165, 425, { font: '600 19px Mono600', color: PAL.sage });
    drawText(ctx, `+${Math.round(pFelt * 20)}%`, 165, 535, {
      font: '900 120px Geist900',
      color: PAL.sage,
    });
    drawText(ctx, 'FASTER WITH AI TOOLS', 165, 635, { font: '600 24px Geist600', color: PAL.light });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(530, 515, 345, 22, 11);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(530, 515, 345 * pFelt, 22, 11);
    ctx.fill();

    drawMattePanel(ctx, 985, 365, 825, 360, PAL.studioSurface, 28, 1);
    drawText(ctx, 'ACTUAL CLOCK MEASURED', 1040, 425, { font: '600 19px Mono600', color: PAL.rose });
    drawText(ctx, `-${Math.round(pClock * 19)}%`, 1040, 535, {
      font: '900 120px Geist900',
      color: PAL.rose,
    });
    drawText(ctx, 'SLOWER TO COMPLETE', 1040, 635, { font: '600 24px Geist600', color: PAL.light });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(1405, 515, 345, 22, 11);
    ctx.fill();
    ctx.fillStyle = PAL.rose;
    ctx.beginPath();
    ctx.roundRect(1405 + 345 * (1 - pClock), 515, 345 * pClock, 22, 11);
    ctx.fill();

    // Closing Principle (58.8..62.4s)
    if (l >= 57.8) {
      drawMixedHeadline(
        ctx,
        [
          { text: 'The tools speed us up. ' },
          { text: 'Then work speeds up to match.', serif: true, color: PAL.amber },
        ],
        W * 0.5,
        850,
        norm(l, 58.2, 60.0),
        { size: 58, color: PAL.light, align: 'center' }
      );
    }
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 07 (229.417 -> 278.466s) — PARKINSON'S LAW & PLANNING FALLACY
// ============================================================================
export function drawScene07(ctx, t, bg) {
  const l = t - S[7].start;
  const dur = S[7].slotEnd - S[7].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '06', "PARKINSON'S LAW · 1955", l, dur, false, PAL.amberDeep);

  // Beat 0 (0..3.0s): "So maybe we just need more time?"
  if (l < 3.4) {
    const qOut = 1 - AE.expoOut(norm(l, 2.7, 3.3));
    drawMixedHeadline(
      ctx,
      [{ text: 'Maybe we just need ' }, { text: 'more time?', serif: true, underline: PAL.lilac, hlProg: norm(l, 0.8, 1.8) }],
      W * 0.5,
      H * 0.5,
      norm(l, 0.05, 0.9),
      { size: 84, color: PAL.ink, align: 'center', alpha: qOut }
    );
  }

  // Beat 1 (3.0..31.3s): 1955 Law + Elastic Expansion + Postcard Timeline
  if (l >= 2.9 && l < 31.8) {
    const b1In = AE.expoOut(norm(l, 3.0, 4.0));
    const b1Out = 1 - AE.expoOut(norm(l, 31.0, 31.7));
    ctx.save();
    ctx.globalAlpha = b1In * b1Out;

    drawText(ctx, 'CYRIL NORTHCOTE PARKINSON · 1955 ESSAY', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.amberDeep,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Work ' },
        { text: 'expands', serif: true, color: PAL.roseDeep, underline: PAL.rose, hlProg: norm(l, 16.2, 18.2) },
        { text: ' to fill the time available.' },
      ],
      110,
      250,
      norm(l, 14.8, 16.5),
      { size: 66, color: PAL.ink }
    );

    // Expanding Matte Bar demonstrating Work Expanding to Fill Container
    const expP = AE.expoOut(norm(l, 16.0, 20.0));
    drawMattePanel(ctx, 110, 355, 1700, 120, PAL.paperWarm, 24, 1);
    drawMattePanel(ctx, 126, 371, lerp(340, 1668, expP), 88, PAL.amber, 16, 1);
    drawText(ctx, 'ONE POSTCARD', 175, 415, { font: '800 28px Geist800', color: PAL.ink });
    drawText(ctx, expP > 0.65 ? 'ENTIRE DAY CONSUMED' : 'AVAILABLE TIME', 1745, 415, {
      font: '600 18px Mono600',
      color: PAL.ink,
      align: 'right',
    });

    // 4 Staggered Breakdown Blocks (Audio-Synced: 20.5s, 23.0s, 25.5s, 28.0s)
    const steps = [
      { dur: '60 MIN', title: 'Find the postcard', t0: 20.0, col: PAL.amberTint, ink: PAL.amberDeep, w: 460 },
      { dur: '60 MIN', title: 'Find her glasses', t0: 22.8, col: PAL.lilacTint, ink: PAL.lilacDeep, w: 460 },
      { dur: '30 MIN', title: 'Look up address', t0: 25.4, col: PAL.sageTint, ink: PAL.sageDeep, w: 380 },
      { dur: '20 MIN', title: 'Umbrella check', t0: 27.6, col: PAL.roseTint, ink: PAL.roseDeep, w: 340 },
    ];
    let sx = 110;
    for (let i = 0; i < 4; i++) {
      const s = steps[i];
      const sp = AE.expoOut(norm(l, s.t0, s.t0 + 0.9));
      if (sp > 0.01) {
        const yOff = (1 - sp) * 44;
        drawMattePanel(ctx, sx, 540 + yOff, s.w, 290, s.col, 24, sp);
        drawText(ctx, s.dur, sx + 32, 600 + yOff, { font: '800 42px Geist800', color: s.ink, alpha: sp });
        drawText(ctx, s.title, sx + 32, 745 + yOff, { font: '600 26px Geist600', color: PAL.ink, alpha: sp });
      }
      sx += s.w + 20;
    }
    ctx.restore();
  }

  // Beat 2 (31.4..49.0s): Planning Fallacy — 34 Days Expected vs 55 Days Actual
  if (l >= 31.3) {
    const b2In = AE.expoOut(norm(l, 31.5, 32.5));
    ctx.save();
    ctx.globalAlpha = b2In;

    drawText(ctx, 'THE PLANNING FALLACY · THESIS STUDY', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.roseDeep,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: "We're consistently " },
        { text: 'too optimistic.', serif: true, underline: PAL.rose, hlProg: norm(l, 32.0, 33.4) },
      ],
      110,
      250,
      norm(l, 31.5, 32.8),
      { size: 70, color: PAL.ink }
    );

    const pExp = AE.expoOut(norm(l, 34.0, 38.0));
    const pAct = AE.expoOut(norm(l, 38.7, 41.2));

    drawMattePanel(ctx, 110, 370, 1700, 340, PAL.paperWhite, 28, 1);

    // Expected 34 days
    drawText(ctx, 'EXPECTED', 170, 465, { font: '600 20px Mono600', color: PAL.sageDeep });
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(380, 440, 1140, 48, 24);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(380, 440, Math.max(48, (34 / 60) * 1140 * pExp), 48, 24);
    ctx.fill();
    drawText(ctx, `${Math.round(34 * pExp)} DAYS`, 1745, 465, {
      font: '800 38px Geist800',
      color: PAL.sageDeep,
      align: 'right',
    });

    // Actual 55 days (overshoots)
    drawText(ctx, 'ACTUAL', 170, 600, { font: '600 20px Mono600', color: PAL.roseDeep });
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(380, 575, 1140, 48, 24);
    ctx.fill();
    ctx.fillStyle = PAL.rose;
    ctx.beginPath();
    ctx.roundRect(380, 575, Math.max(48, (55 / 60) * 1140 * pAct), 48, 24);
    ctx.fill();
    drawText(ctx, `${Math.round(55 * pAct)} DAYS`, 1745, 600, {
      font: '800 38px Geist800',
      color: PAL.roseDeep,
      align: 'right',
    });

    // Worst-case reference line (~48d)
    const wcX = 380 + (48 / 60) * 1140;
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = PAL.inkMute;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wcX, 415);
    ctx.lineTo(wcX, 650);
    ctx.stroke();
    ctx.restore();
    drawText(ctx, 'WORST-CASE GUESS', wcX, 680, {
      font: '600 14px Mono600',
      color: PAL.inkMute,
      align: 'center',
    });

    // Final takeaway (43.7..48.7s)
    if (l >= 43.6) {
      drawMixedHeadline(
        ctx,
        [
          { text: 'Time was never ' },
          { text: 'the real problem.', serif: true, underline: PAL.amber, hlProg: norm(l, 46.2, 47.8) },
        ],
        W * 0.5,
        835,
        norm(l, 45.8, 47.0),
        { size: 68, color: PAL.ink, align: 'center' }
      );
    }
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 08 (278.466 -> 330.216s) — YOUR DAY IN SLIVERS (ATTENTION RESIDUE)
// ============================================================================
export function drawScene08(ctx, t, bg) {
  const l = t - S[8].start;
  const dur = S[8].slotEnd - S[8].start;
  const au = audioAt(t);

  ctx.drawImage(bg.studio, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '07', 'YOUR DAY IN SLIVERS', l, dur, true, PAL.rose);

  // Beat 1 (0..7.8s): Continuous 24h Bar Fracturing into Attention Slivers
  if (l < 8.1) {
    const b1Out = 1 - AE.expoOut(norm(l, 7.5, 8.05));
    ctx.save();
    ctx.globalAlpha = b1Out;

    const split = AE.whip(norm(l, 4.4, 6.2));
    drawMixedHeadline(
      ctx,
      split < 0.5
        ? [{ text: 'As 24 hours: ' }, { text: 'plenty of room.', serif: true, color: PAL.sage }]
        : [{ text: 'As attention: ' }, { text: 'shattered in slivers.', serif: true, color: PAL.rose }],
      110,
      245,
      norm(l, 0.1, 1.2),
      { size: 74, color: PAL.light }
    );

    const nBars = 24;
    const totalW = 1700;
    const gap = lerp(0, 18, split);
    const barW = (totalW - gap * (nBars - 1)) / nBars;
    for (let i = 0; i < nBars; i++) {
      const bx = 110 + i * (barW + gap);
      const jitter = split * Math.sin(i * 1.9 + au.phase * 2.5) * 14;
      drawMattePanel(ctx, bx, 460 + jitter, barW + (split < 0.05 ? 2 : 0), 170, split > 0.45 ? PAL.rose : PAL.sage, split > 0.45 ? 10 : 0, 1);
    }
    drawText(ctx, split < 0.45 ? '24 HOURS CONTINUOUS' : 'FRAGMENTED ATTENTION SLIVERS', 110, 710, {
      font: '600 20px Mono600',
      color: split > 0.45 ? PAL.rose : PAL.sage,
    });
    ctx.restore();
  }

  // Beat 2 (7.8..34.1s): Gloria Mark (2.5 min -> 47 sec) + Microsoft 2-Min Pings
  if (l >= 7.7 && l < 34.4) {
    const b2In = AE.expoOut(norm(l, 7.8, 8.7));
    const b2Out = 1 - AE.expoOut(norm(l, 33.7, 34.3));
    ctx.save();
    ctx.globalAlpha = b2In * b2Out;

    drawText(ctx, 'GLORIA MARK · SCREEN ATTENTION SPAN', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.lilac,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Before switching screens: ' },
        { text: 'down to 47s.', serif: true, color: PAL.rose },
      ],
      110,
      250,
      norm(l, 8.2, 10.0),
      { size: 68, color: PAL.light }
    );

    const shrink = AE.expoOut(norm(l, 15.0, 20.5));
    drawMattePanel(ctx, 110, 355, 825, 290, PAL.studioSurface, 26, 1);
    drawText(ctx, 'EARLY 2000s', 165, 415, { font: '600 18px Mono600', color: PAL.sage });
    drawText(ctx, '150s', 165, 515, { font: '900 104px Geist900', color: PAL.sage });
    drawText(ctx, '2.5 minutes per screen', 165, 595, { font: '500 24px Geist500', color: PAL.lightMid });

    drawMattePanel(ctx, 985, 355, 825, 290, PAL.studioSurface, 26, 1);
    drawText(ctx, 'RECENT STUDIES', 1040, 415, { font: '600 18px Mono600', color: PAL.rose });
    const secVal = Math.round(lerp(150, 47, shrink));
    drawText(ctx, `${secVal}s`, 1040, 515, { font: '900 104px Geist900', color: PAL.rose });
    drawText(ctx, 'Less than one minute', 1040, 595, { font: '500 24px Geist500', color: PAL.lightMid });

    // 22.3s -> Microsoft Workday Ping Strip (~every 2 minutes)
    if (l >= 22.2) {
      const mIn = AE.expoOut(norm(l, 22.3, 23.4));
      drawMattePanel(ctx, 110, 700, 1700, 210, PAL.studioSurface, 26, mIn);
      drawText(ctx, 'MICROSOFT WORKDAY DATA · PING EVERY ~2 MINUTES', 165, 755, {
        font: '600 18px Mono600',
        color: PAL.amber,
        alpha: mIn,
      });

      const pings = ['MEETING', 'EMAIL', 'CHAT', 'PING', 'ALERT', 'MENTION', 'EMAIL', 'CHAT'];
      for (let i = 0; i < 8; i++) {
        const pp = AE.expoOut(norm(l, 24.0 + i * 0.65, 24.6 + i * 0.65));
        if (pp <= 0.01) continue;
        drawLabelTag(ctx, pings[i], 165 + i * 198, 830, {
          bg: i % 2 === 0 ? 'rgba(240, 164, 78, 0.16)' : 'rgba(235, 127, 184, 0.16)',
          fg: i % 2 === 0 ? PAL.amber : PAL.rose,
          h: 44,
          padX: 18,
          alpha: pp,
          scale: lerp(1.18, 1, pp),
        });
      }
    }
    ctx.restore();
  }

  // Beat 3 (34.1..51.7s): Sophie Leroy — Attention Residue
  if (l >= 34.0) {
    const b3In = AE.expoOut(norm(l, 34.1, 35.1));
    ctx.save();
    ctx.globalAlpha = b3In;

    drawText(ctx, 'SOPHIE LEROY · ATTENTION RESIDUE', 110, 165, {
      font: '600 18px Mono600',
      tracking: 1.4,
      color: PAL.lilac,
    });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Part of your mind stays ' },
        { text: 'stuck behind.', serif: true, color: PAL.rose },
      ],
      110,
      250,
      norm(l, 34.4, 36.4),
      { size: 70, color: PAL.light }
    );

    const resFlow = AE.expoOut(norm(l, 38.0, 44.5));
    drawMattePanel(ctx, 110, 380, 680, 330, PAL.studioSurface, 28, 1);
    drawText(ctx, 'TASK A · UNFINISHED', 165, 445, { font: '600 19px Mono600', color: PAL.rose });
    drawText(ctx, 'Left halfway open', 165, 515, { font: '700 36px Geist700', color: PAL.light });
    drawText(ctx, '38% attention held hostage', 165, 635, { font: '600 24px Geist600', color: PAL.rose });

    drawCleanArrow(ctx, 820, 545, 1100, 545, norm(l, 39.5, 42.0), PAL.lightMute, 3);

    drawMattePanel(ctx, 1130, 380, 680, 330, PAL.studioSurface, 28, 1);
    drawText(ctx, 'TASK B · RIGHT NOW', 1185, 445, { font: '600 19px Mono600', color: PAL.sage });
    drawText(ctx, 'Never fully present', 1185, 515, { font: '700 36px Geist700', color: PAL.light });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(1185, 615, 560, 26, 13);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(1185, 615, 560 * lerp(1.0, 0.62, resFlow), 26, 13);
    ctx.fill();

    // Flowing matte particles stuck inside Task A
    for (let k = 0; k < 5; k++) {
      const px = 490 + Math.cos(au.phase * 2.2 + k * 1.25) * 62;
      const py = 545 + Math.sin(au.phase * 2.6 + k * 1.25) * 42;
      ctx.fillStyle = PAL.rose;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (l >= 45.8) {
      drawMixedHeadline(
        ctx,
        [
          { text: 'You run out of ' },
          { text: 'whole pieces of attention.', serif: true, color: PAL.amber },
        ],
        W * 0.5,
        835,
        norm(l, 46.5, 48.2),
        { size: 62, color: PAL.light, align: 'center' }
      );
    }
    ctx.restore();
  }

  endLayer(ctx);
}
