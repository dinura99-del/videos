/**
 * ACT III (Scenes 09 – 11 · 330.216s -> 465.000s) — CLIMAX & RESOLUTION
 *  - Force 03: The List Itself + 4,000-Week Mosaic (from core.mjs)
 *  - Four Practical Shifts (12,000 diaries, Urgency, 3× Email, Sleep Lab -9m)
 *  - Peaceful Final Editorial Close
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
  drawEditorialHeader,
  drawLabelTag,
  drawMaskedLine,
  drawMattePanel,
  drawMixedHeadline,
  drawText,
  endLayer,
  lerp,
  norm,
} from './core.mjs';

// ============================================================================
// SCENE 09 (330.216 -> 376.950s) — FORCE 03: THE LIST ITSELF & 4,000 WEEKS
// ============================================================================
export function drawScene09(ctx, t, bg) {
  const l = t - S[9].start;
  const dur = S[9].slotEnd - S[9].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '08', 'CLIMAX · FORCE 03: THE LIST ITSELF', l, dur, false, PAL.lilacDeep);

  // Beat 1 (0..11.2s): The Container Myth
  if (l < 11.6) {
    const b1Out = 1 - AE.expoOut(norm(l, 10.9, 11.5));
    ctx.save();
    ctx.globalAlpha = b1Out;

    drawText(ctx, 'FORCE NUMBER THREE', 110, 165, { font: '600 18px Mono600', color: PAL.lilacDeep });
    drawMixedHeadline(
      ctx,
      [
        { text: 'We treat a list like a ' },
        { text: 'container.', serif: true, underline: PAL.lilac, hlProg: norm(l, 3.8, 5.2) },
      ],
      110,
      250,
      norm(l, 0.2, 1.8),
      { size: 74, color: PAL.ink }
    );

    // Matte vessel with tasks entering left, ticking out right, never emptying
    drawMattePanel(ctx, 110, 385, 1700, 360, PAL.paperWhite, 30, 1);
    drawText(ctx, 'IN →', 180, 565, { font: '700 28px Mono600', color: PAL.roseDeep });
    drawText(ctx, 'OUT →', 1740, 565, { font: '700 28px Mono600', color: PAL.sageDeep, align: 'right' });

    const vesselW = 860;
    const vx = W * 0.5 - vesselW * 0.5;
    drawMattePanel(ctx, vx, 435, vesselW, 260, PAL.paperWarm, 24, 1);
    for (let i = 0; i < 6; i++) {
      const slide = ((au.phase * 0.55 + i * 0.16) % 1);
      const tx = lerp(vx + 36, vx + vesselW - 220, slide);
      const ty = 472 + (i % 3) * 66;
      drawMattePanel(ctx, tx, ty, 190, 48, i % 2 === 0 ? PAL.lilacTint : PAL.roseTint, 12, 0.92);
    }
    drawText(ctx, '"ONE DAY EMPTY"', W * 0.5, 835, {
      font: 'italic 46px SerifItalic',
      color: PAL.inkMute,
      align: 'center',
      alpha: AE.expoOut(norm(l, 8.2, 9.6)),
    });
    ctx.restore();
  }

  // Beat 2 (11.2..28.9s): A Record of What You Noticed ("Noticing never ends. Your time does.")
  if (l >= 11.1 && l < 29.2) {
    const b2In = AE.expoOut(norm(l, 11.2, 12.1));
    const b2Out = 1 - AE.expoOut(norm(l, 28.5, 29.1));
    ctx.save();
    ctx.globalAlpha = b2In * b2Out;

    drawMixedHeadline(
      ctx,
      [
        { text: "It's a record of what you've " },
        { text: 'noticed.', serif: true, underline: PAL.sage, hlProg: norm(l, 14.8, 16.4) },
      ],
      110,
      205,
      norm(l, 11.5, 13.0),
      { size: 70, color: PAL.ink }
    );

    const noticed = [
      { txt: 'A shelf to fix', t0: 16.5, tint: PAL.amberTint, ink: PAL.amberDeep },
      { txt: 'A course to take', t0: 18.0, tint: PAL.lilacTint, ink: PAL.lilacDeep },
      { txt: 'A friend to call back', t0: 19.6, tint: PAL.sageTint, ink: PAL.sageDeep },
    ];
    for (let i = 0; i < 3; i++) {
      const n = noticed[i];
      const np = AE.expoOut(norm(l, n.t0, n.t0 + 0.8));
      if (np <= 0.01) continue;
      const nx = 110 + i * 574;
      drawMattePanel(ctx, nx, 325 + (1 - np) * 35, 550, 210, n.tint, 24, np);
      drawText(ctx, `0${i + 1}`, nx + 36, 382 + (1 - np) * 35, { font: '600 18px Mono600', color: n.ink, alpha: np });
      drawText(ctx, n.txt, nx + 36, 458 + (1 - np) * 35, { font: '700 36px Geist700', color: PAL.ink, alpha: np });
    }

    if (l >= 24.5) {
      const pNot = AE.expoOut(norm(l, 25.5, 26.8));
      const pTim = AE.expoOut(norm(l, 27.3, 28.4));
      drawMattePanel(ctx, 110, 610, 1080, 220, PAL.paperWhite, 28, pNot);
      drawText(ctx, 'NOTICING NEVER ENDS.', 165, 685, { font: '800 50px Geist800', color: PAL.ink, alpha: pNot });
      drawText(ctx, 'Every quiet moment adds another wish →', 165, 755, {
        font: '500 26px Geist500',
        color: PAL.inkMid,
        alpha: pNot,
      });

      drawMattePanel(ctx, 1230, 610, 580, 220, PAL.studio, 28, pTim);
      drawText(ctx, 'YOUR TIME DOES.', 1520, 720, {
        font: 'italic 54px SerifItalic',
        color: PAL.amber,
        align: 'center',
        alpha: pTim,
      });
    }
    ctx.restore();
  }

  // Beat 3 (28.9..46.7s): 4,000 Weeks Mosaic & "The Real Skill Isn't Finishing — It's Choosing"
  if (l >= 28.8) {
    const b3In = AE.expoOut(norm(l, 29.0, 30.0));
    const chooseFocus = AE.expoOut(norm(l, 41.4, 44.5));
    ctx.save();
    ctx.globalAlpha = b3In;

    drawMixedHeadline(
      ctx,
      [
        { text: 'Live to 80 — roughly ' },
        { text: '4,000 weeks.', serif: true, color: PAL.lilacDeep },
      ],
      W * 0.5,
      168,
      norm(l, 29.0, 30.8),
      { size: 68, color: PAL.ink, align: 'center' }
    );

    // Pre-rendered 4,000-week mosaic centered cleanly (1397×557)
    const mx = (W - bg.weeks.width) * 0.5;
    const my = 275;
    ctx.save();
    ctx.globalAlpha = b3In * lerp(1.0, 0.25, chooseFocus);
    ctx.drawImage(bg.weeks, mx, my);
    ctx.restore();

    // Spotlight 3 deliberately chosen weeks pulsing cleanly when "choosing" lands
    if (chooseFocus > 0.05) {
      const spots = [
        [mx + 14 * 40, my + 14 * 16, PAL.sage],
        [mx + 14 * 52, my + 14 * 20, PAL.lilacDeep],
        [mx + 14 * 66, my + 14 * 24, PAL.amber],
      ];
      for (const [sx, sy, col] of spots) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(sx - 6, sy - 6, 22, 22, 6);
        ctx.fill();
      }
    }

    if (l < 41.2) {
      drawText(ctx, 'Finishing everything was never possible for anyone.', W * 0.5, 910, {
        font: '600 34px Geist600',
        color: PAL.inkMid,
        align: 'center',
        alpha: AE.expoOut(norm(l, 33.0, 36.0)),
      });
    } else {
      drawMixedHeadline(
        ctx,
        [
          { text: "The real skill isn't finishing. It's " },
          { text: 'choosing.', serif: true, underline: PAL.sage, color: PAL.sageDeep, hlProg: norm(l, 44.3, 45.6) },
        ],
        W * 0.5,
        908,
        norm(l, 41.4, 44.8),
        { size: 62, color: PAL.ink, align: 'center' }
      );
    }
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 10 (376.950 -> 442.555s) — A DIFFERENT WAY (HABITS 1..4 + SLEEP LAB)
// ============================================================================
export function drawScene10(ctx, t, bg) {
  const l = t - S[10].start;
  const dur = S[10].slotEnd - S[10].start;
  const au = audioAt(t);

  // Smooth transition to dark studio at 41.0s for Sleep Lab chapter
  const darkP = AE.whip(norm(l, 41.0, 42.2));
  ctx.drawImage(bg.paper, 0, 0);
  if (darkP > 0.005) {
    ctx.save();
    ctx.globalAlpha = darkP;
    ctx.drawImage(bg.studio, 0, 0);
    ctx.restore();
  }

  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawEditorialHeader(ctx, '09', 'A DIFFERENT WAY · FOUR SHIFTS', l, dur, darkP > 0.5, PAL.sageDeep);

  // HABIT 01 (0..22.8s): Pick One Thing + Teresa Amabile 12,000 Diaries
  if (l < 23.1) {
    const h1Out = 1 - AE.expoOut(norm(l, 22.3, 23.0));
    ctx.save();
    ctx.globalAlpha = h1Out;

    drawText(ctx, 'SHIFT 01 OF 04 · ORDINARY TUESDAY', 110, 165, { font: '600 18px Mono600', color: PAL.sageDeep });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Pick a ' },
        { text: 'single thing', serif: true, underline: PAL.sage, hlProg: norm(l, 4.5, 6.2) },
        { text: ' that matters today.' },
      ],
      110,
      248,
      norm(l, 3.8, 5.2),
      { size: 68, color: PAL.ink }
    );

    // Left: Isolated single priority vs faded routine noise
    const tues = [
      'Finish core product proposal',
      'Clean up shared folder',
      'Order printer toner',
      'Sort archive inbox',
      'Check minor formatting',
    ];
    for (let i = 0; i < 5; i++) {
      const focus = i === 0;
      const dim = focus ? 1 : lerp(0.95, 0.28, AE.expoOut(norm(l, 4.5, 6.5)));
      const y = 375 + i * 96;
      drawMattePanel(ctx, 110, y, 810, 76, focus ? PAL.sageTint : PAL.paperWhite, 20, dim);
      drawCheckDot(ctx, 155, y + 38, 13, focus ? norm(l, 15.0, 16.5) : 0, PAL.sage, PAL.ink);
      drawText(ctx, tues[i], 195, y + 38, {
        font: focus ? '700 28px Geist700' : '500 23px Geist500',
        color: PAL.ink,
        alpha: dim,
      });
      if (focus) {
        drawLabelTag(ctx, 'CHOSEN ONE', 890, y + 38, {
          bg: PAL.sage,
          fg: PAL.ink,
          align: 'right',
          h: 34,
          alpha: AE.expoOut(norm(l, 5.2, 6.4)),
        });
      }
    }

    // Right: Teresa Amabile 12,000 Diaries Progress Gauge
    const amaIn = AE.expoOut(norm(l, 7.4, 8.6));
    drawMattePanel(ctx, 980, 375, 830, 460, PAL.paperWhite, 28, amaIn);
    drawText(ctx, 'TERESA AMABILE · WORK DIARIES', 1035, 435, { font: '600 18px Mono600', color: PAL.inkMute, alpha: amaIn });
    const nDiaries = Math.round(AE.expoOut(norm(l, 7.6, 11.8)) * 12000);
    drawText(ctx, nDiaries.toLocaleString('en-US'), 1035, 530, {
      font: '900 96px Geist900',
      color: PAL.lilacDeep,
      alpha: amaIn,
    });
    drawText(ctx, 'DAILY WORK DIARIES STUDIED', 1035, 608, { font: '600 18px Mono600', color: PAL.inkMid, alpha: amaIn });

    const liftP = AE.expoOut(norm(l, 13.0, 17.5));
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(1035, 680, 720, 38, 19);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(1035, 680, 720 * liftP, 38, 19);
    ctx.fill();
    drawText(ctx, 'Progress on meaningful work — #1 mood & drive lift', 1035, 765, {
      font: '600 24px Geist600',
      color: PAL.ink,
      alpha: AE.expoOut(norm(l, 14.5, 16.5)),
    });
    ctx.restore();
  }

  // HABIT 02 (22.8..33.7s): Be Suspicious of Urgency
  if (l >= 22.7 && l < 34.0) {
    const h2In = AE.expoOut(norm(l, 22.8, 23.6));
    const h2Out = 1 - AE.expoOut(norm(l, 33.2, 33.9));
    ctx.save();
    ctx.globalAlpha = h2In * h2Out;

    drawText(ctx, 'SHIFT 02 OF 04 · MERE URGENCY EFFECT', 110, 165, { font: '600 18px Mono600', color: PAL.amberDeep });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Be suspicious of ' },
        { text: 'urgency.', serif: true, underline: PAL.amber, hlProg: norm(l, 23.2, 24.5) },
      ],
      110,
      248,
      norm(l, 22.8, 24.0),
      { size: 74, color: PAL.ink }
    );

    drawMattePanel(ctx, 110, 375, 825, 450, PAL.paperWhite, 28, 1);
    drawText(ctx, 'LOUDEST TRAP', 165, 440, { font: '600 18px Mono600', color: PAL.roseDeep });
    drawText(ctx, 'Urgent · Low Value', 165, 512, { font: '800 44px Geist800', color: PAL.ink });
    const pulse = 1 + Math.sin(au.phase * 6) * 0.03;
    drawLabelTag(ctx, 'EXPIRES IN 04:59', 165, 610, { bg: PAL.roseTint, fg: PAL.roseDeep, h: 46, scale: pulse });
    drawText(ctx, 'Ticks loudly, pulls focus away from higher payoff.', 165, 725, {
      font: '500 25px Geist500',
      color: PAL.inkMid,
    });

    drawMattePanel(ctx, 985, 375, 825, 450, PAL.sageTint, 28, 1);
    drawText(ctx, 'HIGHEST PAYOFF', 1040, 440, { font: '600 18px Mono600', color: PAL.sageDeep });
    drawText(ctx, 'Important · Deep Work', 1040, 512, { font: '800 44px Geist800', color: PAL.ink });
    drawLabelTag(ctx, '3× LONG-TERM VALUE', 1040, 610, { bg: PAL.sage, fg: PAL.ink, h: 46 });
    drawText(ctx, 'Quiet deadline — worth protecting first.', 1040, 725, {
      font: '600 25px Geist600',
      color: PAL.sageDeep,
    });
    ctx.restore();
  }

  // HABIT 03 (33.7..41.2s): Guard Your Attention (Email 3× / Day)
  if (l >= 33.6 && l < 41.6) {
    const h3In = AE.expoOut(norm(l, 33.7, 34.4));
    const h3Out = 1 - AE.expoOut(norm(l, 40.9, 41.5));
    ctx.save();
    ctx.globalAlpha = h3In * h3Out;

    drawText(ctx, 'SHIFT 03 OF 04 · ATTENTION BOUNDARIES', 110, 165, { font: '600 18px Mono600', color: PAL.lilacDeep });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Guard your ' },
        { text: 'attention.', serif: true, underline: PAL.lilac, hlProg: norm(l, 34.0, 35.3) },
      ],
      110,
      248,
      norm(l, 33.7, 34.7),
      { size: 74, color: PAL.ink }
    );

    drawMattePanel(ctx, 110, 375, 1700, 440, PAL.paperWhite, 28, 1);
    drawText(ctx, 'CHECK EMAIL IN 3 CALM WINDOWS', 170, 445, { font: '600 19px Mono600', color: PAL.inkMute });

    const slots = [
      { time: '09:30 AM', lbl: 'Morning batch', x: 170 },
      { time: '01:00 PM', lbl: 'Midday batch', x: 715 },
      { time: '04:30 PM', lbl: 'Closing batch', x: 1260 },
    ];
    for (let i = 0; i < 3; i++) {
      const sp = AE.expoOut(norm(l, 35.6 + i * 0.45, 36.4 + i * 0.45));
      drawMattePanel(ctx, slots[i].x, 505, 490, 210, PAL.sageTint, 22, sp);
      drawText(ctx, slots[i].time, slots[i].x + 36, 575, { font: '800 44px Geist800', color: PAL.sageDeep, alpha: sp });
      drawText(ctx, slots[i].lbl, slots[i].x + 36, 645, { font: '500 26px Geist500', color: PAL.ink, alpha: sp });
    }
    drawText(ctx, 'Noticeably lower daily stress — deep focus stays intact.', 170, 765, {
      font: 'italic 34px SerifItalic',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 37.5, 39.2)),
    });
    ctx.restore();
  }

  // HABIT 04 (41.0..65.6s): Sleep Lab Study (-9 Min Faster Sleep Onset)
  if (l >= 41.0) {
    const h4In = AE.expoOut(norm(l, 41.2, 42.3));
    ctx.save();
    ctx.globalAlpha = h4In;

    drawText(ctx, 'SHIFT 04 OF 04 · BAYLOR SLEEP LAB STUDY', 110, 165, { font: '600 18px Mono600', color: PAL.lilac });
    drawMixedHeadline(
      ctx,
      [
        { text: 'Before bed, write ' },
        { text: "tomorrow's specific list.", serif: true, color: PAL.sage, underline: PAL.sage, hlProg: norm(l, 44.5, 47.0) },
      ],
      110,
      250,
      norm(l, 41.8, 43.8),
      { size: 68, color: PAL.light }
    );

    const barP = AE.expoOut(norm(l, 48.5, 54.0));
    drawMattePanel(ctx, 110, 365, 1140, 330, PAL.studioSurface, 28, 1);

    drawText(ctx, 'WROTE COMPLETED TASKS', 165, 440, { font: '600 19px Mono600', color: PAL.lightMute });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(165, 474, 1020, 28, 14);
    ctx.fill();
    ctx.fillStyle = PAL.lightMute;
    ctx.beginPath();
    ctx.roundRect(165, 474, 940 * barP, 28, 14);
    ctx.fill();

    drawText(ctx, 'WROTE TOMORROW’S SPECIFIC LIST (5 MIN)', 165, 568, { font: '600 19px Mono600', color: PAL.sage });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(165, 602, 1020, 34, 17);
    ctx.fill();
    ctx.fillStyle = PAL.sage;
    ctx.beginPath();
    ctx.roundRect(165, 602, 540 * barP, 34, 17);
    ctx.fill();

    // Right Big Metric Card (borderless matte contrast)
    drawMattePanel(ctx, 1295, 365, 515, 330, PAL.studioSurface, 28, 1);
    drawText(ctx, `-${Math.round(9 * barP)} MIN`, 1552, 505, {
      font: '900 106px Geist900',
      color: PAL.sage,
      align: 'center',
    });
    drawText(ctx, 'FASTER TO FALL ASLEEP', 1552, 605, {
      font: '600 19px Mono600',
      color: PAL.lightMid,
      align: 'center',
    });

    if (l >= 57.2) {
      drawMixedHeadline(
        ctx,
        [
          { text: "You don't have to close every loop tonight — " },
          { text: "tell your brain where it's parked.", serif: true, color: PAL.amber },
        ],
        W * 0.5,
        830,
        norm(l, 57.6, 60.2),
        { size: 52, color: PAL.light, align: 'center' }
      );
    }
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 11 (442.555 -> 465.000s) — PEACEFUL EDITORIAL RESOLUTION
// ============================================================================
export function drawScene11(ctx, t, bg) {
  const l = t - S[11].start;
  const dur = S[11].slotEnd - S[11].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.022, norm(l, 0, dur)) + au.onset * 0.003, 0, 0);
  drawEditorialHeader(ctx, '10', 'CLOSING REFLECTION', l, dur, false, PAL.sageDeep);

  // Part A (0..8.8s): "Your list will probably never be empty. And honestly, that's a good sign."
  if (l < 9.2) {
    const aOut = 1 - AE.expoOut(norm(l, 8.4, 9.1));
    ctx.save();
    ctx.globalAlpha = aOut;

    drawMixedHeadline(
      ctx,
      [
        { text: 'Your list will probably ' },
        { text: 'never be empty.', serif: true, underline: PAL.lilac, hlProg: norm(l, 0.8, 2.2) },
      ],
      W * 0.5,
      365,
      norm(l, 0.1, 1.4),
      { size: 78, color: PAL.ink, align: 'center' }
    );
    drawMaskedLine(ctx, "Honestly, that's a good sign.", W * 0.5, 488, norm(l, 2.8, 4.0), {
      font: 'italic 68px SerifItalic',
      color: PAL.sageDeep,
      align: 'center',
    });
    drawText(ctx, 'Your life holds more possibilities than time.', W * 0.5, 620, {
      font: '500 34px Geist500',
      color: PAL.inkMid,
      align: 'center',
      alpha: AE.expoOut(norm(l, 4.6, 6.2)),
    });
    ctx.restore();
  }

  // Part B (8.9..22.45s): The Better Night Question + Peaceful Final List
  if (l >= 8.8) {
    const bIn = AE.expoOut(norm(l, 8.9, 9.9));
    ctx.save();
    ctx.globalAlpha = bIn;

    // Cross out old question
    const crossP = AE.expoOut(norm(l, 10.6, 11.8));
    const qOldW = drawText(ctx, '"Did I finish everything?"', 110, 235, {
      font: '600 38px Geist600',
      color: PAL.inkMute,
      alpha: lerp(1, 0.35, crossP),
    });
    if (crossP > 0.01) {
      ctx.strokeStyle = PAL.roseDeep;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(106, 235);
      ctx.lineTo(116 + qOldW * crossP, 235);
      ctx.stroke();
    }

    drawMixedHeadline(
      ctx,
      [{ text: 'Did I spend today on something' }],
      110,
      332,
      norm(l, 12.2, 13.6),
      { size: 62, color: PAL.ink }
    );
    drawMixedHeadline(
      ctx,
      [{ text: "I'd choose again?", serif: true, color: PAL.sageDeep, underline: PAL.sage, hlProg: norm(l, 13.6, 15.4) }],
      110,
      414,
      norm(l, 13.0, 14.4),
      { size: 70, color: PAL.sageDeep }
    );

    if (l >= 16.0) {
      drawMattePanel(ctx, 110, 520, 920, 250, PAL.sageTint, 28, AE.expoOut(norm(l, 16.1, 17.5)));
      drawText(ctx, 'IF THE ANSWER IS YES', 165, 585, {
        font: '600 18px Mono600',
        color: PAL.sageDeep,
      });
      drawMixedHeadline(
        ctx,
        [
          { text: 'That was a ' },
          { text: 'good day.', serif: true, color: PAL.sageDeep },
        ],
        165,
        672,
        norm(l, 17.5, 19.2),
        { size: 80, color: PAL.ink }
      );
    }

    // Quiet, peaceful final list on right (11 items left — no stress, just calm)
    const finIn = AE.expoOut(norm(l, 14.5, 17.0));
    if (finIn > 0.01) {
      drawMattePanel(ctx, 1130, 195, 680, 695, PAL.paperWhite, 28, finIn);
      drawText(ctx, 'TONIGHT · PARKED FOR TOMORROW', 1185, 255, {
        font: '600 17px Mono600',
        color: PAL.inkMute,
        alpha: finIn,
      });
      for (let i = 0; i < 8; i++) {
        const y = 330 + i * 64;
        const done = i === 0;
        drawCheckDot(ctx, 1205, y, 13, done ? norm(l, 16.8, 17.8) : 0, PAL.sage, PAL.ink, PAL.hairline);
        drawText(ctx, done ? 'Something I would choose again' : `Parked gently for tomorrow · 0${i}`, 1240, y, {
          font: done ? '700 24px Geist700' : '500 22px Geist500',
          color: done ? PAL.ink : PAL.inkMute,
          alpha: finIn,
        });
      }
      drawText(ctx, 'Even with 11 things left.', 1185, 835, {
        font: 'italic 32px SerifItalic',
        color: PAL.lilacDeep,
        alpha: AE.expoOut(norm(l, 19.0, 20.6)),
      });
    }
    ctx.restore();
  }

  endLayer(ctx);
}
