/**
 * ACT I (Scenes 01 – 04 · 0.000s -> 153.716s) — Pure Editorial After Effects Cinema
 *  - Zero enclosing black borders or drop shadows
 *  - Iris morph transitions, masked kinetic headlines, 2.5D layered depth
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
// SCENE 01 (0.000 -> 35.442s) — KINETIC HOOK & IRIS REVEAL
// ============================================================================
export function drawScene01(ctx, t, bg) {
  const l = t - S[1].start;
  const dur = S[1].slotEnd - S[1].start;
  const au = audioAt(t);

  // Subtle camera push-in (2.5D depth)
  const camA = lerp(1.0, 1.032, norm(l, 0, 16.6));

  // Iris Expansion Transition into Espresso Dark at 8.9s ("So why does the list now have 11?")
  const irisOpen = AE.whip(norm(l, 8.75, 9.45));
  const irisClose = AE.whip(norm(l, 16.55, 17.25));

  ctx.drawImage(bg.paper, 0, 0);

  if (irisOpen > 0.005 && irisClose < 0.995) {
    ctx.save();
    if (irisOpen < 0.995 || irisClose > 0.005) {
      const r = irisClose > 0.005 ? lerp(2300, 0, irisClose) : lerp(0, 2300, irisOpen);
      ctx.beginPath();
      ctx.arc(380, 480, Math.max(1, r), 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.drawImage(bg.studio, 0, 0);
    ctx.restore();
  }

  // PHASE A (0.00 -> 17.15s)
  const phaseAOut = 1 - AE.expoOut(norm(l, 16.6, 17.15));
  if (phaseAOut > 0.01) {
    const isDark = irisOpen > 0.55 && irisClose < 0.5;
    const ink = isDark ? PAL.light : PAL.ink;
    const mute = isDark ? PAL.lightMute : PAL.inkMute;

    // Background 2.5D Watermark Numeral (0.3x parallax)
    beginLayer(ctx, lerp(0.98, 1.02, norm(l, 0, 16.6)), 0, 0);
    const bigNum = l < 8.95 ? '07' : '11';
    drawText(ctx, bigNum, 155, 760, {
      font: '900 360px Geist900',
      tracking: -16,
      color: isDark ? 'rgba(235, 127, 184, 0.07)' : 'rgba(23, 22, 21, 0.04)',
      alpha: phaseAOut,
    });
    endLayer(ctx);

    // Foreground Scene Stage
    beginLayer(ctx, camA, 0, 0);
    ctx.save();
    ctx.globalAlpha = phaseAOut;

    // Top Time Header (8:00 AM -> 9:00 PM)
    const clockProg = AE.whip(norm(l, 5.75, 7.6));
    const timeStr = clockProg < 0.5 ? '8:00 AM' : '9:00 PM';
    const clockCol = isDark ? PAL.rose : PAL.ink;
    drawMinimalClock(ctx, 132, 128, 22, lerp(240, 270 + 360, clockProg), clockProg * 720, clockCol, clockCol);
    drawText(ctx, timeStr, 174, 129, {
      font: '600 28px Mono600',
      tracking: -0.4,
      color: clockCol,
    });

    // Left Editorial Typography
    if (l < 8.95) {
      drawMixedHeadline(
        ctx,
        [
          { text: 'You make ' },
          { text: 'a list.', serif: true, underline: PAL.lilac, hlProg: norm(l, 0.7, 1.5) },
        ],
        112,
        295,
        norm(l, 0.08, 0.85),
        { size: 84, color: PAL.ink }
      );

      // Oversized "7 things."
      const p7 = AE.expoOut(norm(l, 2.15, 2.9));
      if (p7 > 0.01) {
        drawText(ctx, '7', 112, 445, {
          font: '900 132px Geist900',
          color: PAL.lilacDeep,
          alpha: p7,
          dy: (1 - p7) * 35,
        });
        drawMaskedLine(ctx, 'things.', 205, 460, norm(l, 2.3, 3.0), {
          font: 'italic 82px SerifItalic',
          color: PAL.ink,
          tracking: -0.4,
        });
      }

      // Clear · Simple · Doable (clean kinetic typographic sequence on baseline, NO pill clutter!)
      const words = [
        { txt: 'Clear.', t0: 3.35, col: PAL.sageDeep },
        { txt: 'Simple.', t0: 4.10, col: PAL.lilacDeep },
        { txt: 'Doable.', t0: 4.90, col: PAL.amberDeep },
      ];
      let wx = 112;
      for (const w of words) {
        const wp = AE.expoOut(norm(l, w.t0, w.t0 + 0.5));
        if (wp > 0.01) {
          const tw = drawMaskedLine(ctx, w.txt, wx, 595, wp, {
            font: '700 38px Geist700',
            color: w.col,
            bandH: 56,
          });
          wx += tw + 34;
        }
      }

      // 6 of 7 clean hairline bar @ 6.0..8.8s
      if (l >= 5.95) {
        const p6 = AE.expoOut(norm(l, 6.0, 8.4));
        const a6 = AE.expoOut(norm(l, 5.95, 6.4));
        drawText(ctx, `${Math.round(p6 * 6)} of 7 completed`, 112, 725, {
          font: '700 32px Geist700',
          color: PAL.sageDeep,
          alpha: a6,
        });
        ctx.fillStyle = PAL.hairline;
        ctx.beginPath();
        ctx.roundRect(112, 770, 560, 10, 5);
        ctx.fill();
        ctx.fillStyle = PAL.sage;
        ctx.beginPath();
        ctx.roundRect(112, 770, 560 * (p6 * (6 / 7)), 10, 5);
        ctx.fill();
      }
    } else {
      // Dark Contrast Turn (8.95..17.15s)
      drawText(ctx, 'AT 9:00 PM', 112, 240, {
        font: '600 19px Mono600',
        tracking: 1.5,
        color: PAL.rose,
        alpha: AE.expoOut(norm(l, 8.95, 9.5)),
      });
      drawMaskedLine(ctx, 'Why does the list', 112, 325, norm(l, 9.0, 9.6), {
        font: '800 68px Geist800',
        color: PAL.light,
      });
      drawMixedHeadline(
        ctx,
        [
          { text: 'now have ' },
          { text: '11', color: PAL.rose, font: '900 102px Geist900' },
          { text: '?', serif: true, color: PAL.amber },
        ],
        112,
        428,
        norm(l, 9.35, 10.1),
        { size: 84, color: PAL.light }
      );

      // 11.9s: "You didn't waste the day. You worked — and it grew."
      const wIn = AE.expoOut(norm(l, 11.9, 12.7));
      if (wIn > 0.01) {
        drawText(ctx, "You didn't waste the day.", 112, 595, {
          font: '700 36px Geist700',
          color: PAL.light,
          alpha: wIn,
        });
        drawMixedHeadline(
          ctx,
          [
            { text: 'You worked — and ' },
            { text: 'it grew.', serif: true, color: PAL.sage, underline: PAL.sage, hlProg: norm(l, 14.0, 14.9) },
          ],
          112,
          658,
          norm(l, 12.8, 13.7),
          { size: 36, color: PAL.lightMid, alpha: wIn }
        );

        const eFill = AE.expoOut(norm(l, 13.0, 15.0));
        drawText(ctx, 'EFFORT', 112, 745, { font: '600 16px Mono600', color: PAL.lightMute, alpha: wIn });
        ctx.fillStyle = PAL.studioHairline;
        ctx.beginPath();
        ctx.roundRect(235, 740, 440, 8, 4);
        ctx.fill();
        ctx.fillStyle = PAL.sage;
        ctx.beginPath();
        ctx.roundRect(235, 740, 440 * eFill, 8, 4);
        ctx.fill();

        drawText(ctx, 'LIST', 112, 785, { font: '600 16px Mono600', color: PAL.rose, alpha: wIn });
        ctx.fillStyle = PAL.studioHairline;
        ctx.beginPath();
        ctx.roundRect(235, 780, 440, 8, 4);
        ctx.fill();
        ctx.fillStyle = PAL.rose;
        ctx.beginPath();
        ctx.roundRect(235, 780, 440 * lerp(0.58, 1.0, eFill), 8, 4);
        ctx.fill();
      }
    }

    // RIGHT: Borderless Matte Paper List Sheet (floating cleanly with subtle tonal separation!)
    const tasks7 = [
      'Reply to client proposal',
      'Finish quarterly report',
      'Buy groceries & milk',
      'Review team deck',
      'Call dentist for checkup',
      'Organize project folder',
      'Pay utility invoice',
    ];
    const added4 = [
      'Fix sudden calendar clash',
      'Answer 4 follow-up emails',
      'Replace kitchen bulb',
      'Prep slides for tomorrow',
    ];

    const listIn = AE.expoOut(norm(l, 0.35, 1.15));
    const growH = AE.expoOut(norm(l, 9.0, 10.0));
    const lx = 970;
    const ly = lerp(128, 92, growH);
    const lw = 830;
    const lh = lerp(630, 896, growH);

    drawMattePanel(ctx, lx, ly, lw, lh, isDark ? PAL.studioSurface : PAL.paperWhite, 28, listIn);

    const shownNum = l < 9.0 ? 7 : Math.round(lerp(7, 11, norm(l, 9.1, 10.6)));
    drawText(ctx, "TODAY'S LIST", lx + 48, ly + 52, {
      font: '600 18px Mono600',
      tracking: 1.2,
      color: mute,
      alpha: listIn,
    });
    drawText(ctx, `${shownNum} ITEMS`, lx + lw - 48, ly + 52, {
      font: '700 20px Mono600',
      align: 'right',
      color: isDark ? PAL.rose : PAL.lilacDeep,
      alpha: listIn,
    });

    ctx.save();
    ctx.globalAlpha = listIn;
    ctx.strokeStyle = isDark ? PAL.studioHairline : PAL.hairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx + 48, ly + 88);
    ctx.lineTo(lx + lw - 48, ly + 88);
    ctx.stroke();
    ctx.restore();

    const rStart = ly + 132;
    const rStep = lerp(68, 65, growH);
    for (let i = 0; i < 7; i++) {
      const rIn = AE.expoOut(norm(l, 0.7 + i * 0.14, 1.35 + i * 0.14));
      if (rIn <= 0.01) continue;
      const ry = rStart + i * rStep;
      const tickP = i < 6 ? AE.expoOut(norm(l, 6.0 + i * 0.37, 6.45 + i * 0.37)) : 0;

      ctx.save();
      ctx.globalAlpha = listIn * rIn;
      drawCheckDot(ctx, lx + 68, ry, 13, tickP, PAL.sage, PAL.ink, isDark ? PAL.lightMute : '#C6C2BA');
      const tCol = tickP > 0.5 ? mute : ink;
      const tw = drawText(ctx, `${i + 1}.  ${tasks7[i]}`, lx + 106, ry + 1, {
        font: '500 26px Geist500',
        tracking: -0.3,
        color: tCol,
        dx: (1 - rIn) * 28,
      });
      if (tickP > 0.15) {
        ctx.strokeStyle = mute;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(lx + 106, ry + 1);
        ctx.lineTo(lx + 106 + tw * clamp((tickP - 0.15) / 0.85), ry + 1);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (l >= 9.05) {
      for (let j = 0; j < 4; j++) {
        const addP = AE.expoOut(norm(l, 9.15 + j * 0.32, 9.85 + j * 0.32));
        if (addP <= 0.01) continue;
        const ry = rStart + (7 + j) * rStep;
        ctx.save();
        ctx.globalAlpha = addP;
        drawMattePanel(ctx, lx + 36, ry - 23, lw - 72, 46, 'rgba(235, 127, 184, 0.10)', 12, addP);
        drawCheckDot(ctx, lx + 68, ry, 13, 0, PAL.rose, PAL.ink, PAL.rose);
        drawText(ctx, `${8 + j}.  ${added4[j]}`, lx + 106, ry + 1, {
          font: '600 26px Geist600',
          tracking: -0.3,
          color: PAL.rose,
          dx: (1 - addP) * 32,
        });
        drawText(ctx, '+ NEW', lx + lw - 54, ry + 1, {
          font: '600 14px Mono600',
          align: 'right',
          color: PAL.rose,
        });
        ctx.restore();
      }
    }

    ctx.restore();
    endLayer(ctx);
  }

  // PHASE B (16.65 -> 35.442s): 3 Editorial Color Columns + Sleep Lab Curtain
  if (l >= 16.65) {
    const bIn = AE.expoOut(norm(l, 16.7, 17.4));
    beginLayer(ctx, lerp(0.99, 1.025, norm(l, 16.7, 35.4)) + au.onset * 0.004, 0, 0);
    ctx.save();
    ctx.globalAlpha = bIn;

    drawEditorialHeader(ctx, '00', 'THE THESIS', l, dur, false, PAL.lilacDeep);

    drawText(ctx, "IT'S NOT A YOU PROBLEM", W * 0.5, 135, {
      font: '600 19px Mono600',
      tracking: 2.0,
      color: PAL.sageDeep,
      align: 'center',
      alpha: AE.expoOut(norm(l, 16.8, 17.6)),
    });

    drawMixedHeadline(
      ctx,
      [
        { text: 'Three hidden forces ' },
        { text: 'quietly grow', serif: true, underline: PAL.lilac, hlProg: norm(l, 20.0, 21.0) },
        { text: ' your list.' },
      ],
      W * 0.5,
      218,
      norm(l, 19.2, 20.1),
      { size: 66, color: PAL.ink, align: 'center' }
    );

    const pillars = [
      { num: '01', title: 'OPEN LOOPS', sub: 'Unfinished tasks tug on attention.', tint: PAL.lilacTint, ink: PAL.lilacDeep, t0: 19.8 },
      { num: '02', title: 'EFFICIENCY TRAP', sub: 'Faster tools invite faster work.', tint: PAL.amberTint, ink: PAL.amberDeep, t0: 21.0 },
      { num: '03', title: 'THE LIST ITSELF', sub: 'A record of all you notice.', tint: PAL.sageTint, ink: PAL.sageDeep, t0: 22.8, strangest: true },
    ];

    const sleepWipe = AE.expoOut(norm(l, 26.2, 27.1));
    const colTop = lerp(310, 295, sleepWipe);
    const colH = lerp(520, 275, sleepWipe);

    for (let i = 0; i < 3; i++) {
      const p = pillars[i];
      const enter = AE.expoOut(norm(l, p.t0, p.t0 + 0.65));
      if (enter <= 0.01) continue;
      const cx = 110 + i * 574;
      const cw = 550;
      const yOff = (1 - enter) * 60;

      // Borderless color-washed editorial panel
      drawMattePanel(ctx, cx, colTop + yOff, cw, colH, p.tint, 26, enter);

      // Top thin accent bar inside column
      ctx.fillStyle = p.ink;
      ctx.fillRect(cx + 40, colTop + yOff + 40, 48, 4);

      drawText(ctx, `FORCE ${p.num}`, cx + 40, colTop + yOff + 76, {
        font: '600 18px Mono600',
        color: p.ink,
      });
      if (p.strangest && sleepWipe < 0.6) {
        drawLabelTag(ctx, 'THE STRANGEST', cx + cw - 38, colTop + yOff + 76, {
          bg: PAL.ink,
          fg: PAL.sage,
          align: 'right',
          h: 32,
          alpha: 1 - sleepWipe * 1.6,
        });
      }
      drawText(ctx, p.title, cx + 40, colTop + yOff + (sleepWipe > 0.5 ? 148 : 230), {
        font: '800 38px Geist800',
        color: PAL.ink,
        tracking: -1.0,
      });
      drawText(ctx, p.sub, cx + 40, colTop + yOff + (sleepWipe > 0.5 ? 202 : 292), {
        font: '500 24px Geist500',
        color: PAL.inkMid,
        tracking: -0.3,
      });
    }

    // 26.2s -> Sleep Lab Twilight Dock (borderless dark slate band)
    if (l >= 26.15) {
      const sIn = AE.expoOut(norm(l, 26.2, 27.15));
      const dockY = lerp(1085, 622, sIn);
      drawMattePanel(ctx, 110, dockY, 1700, 355, PAL.studio, 30, 1);

      drawText(ctx, 'AT THE END · SLEEP LAB TEST', 168, dockY + 66, {
        font: '600 18px Mono600',
        tracking: 1.5,
        color: PAL.lilac,
      });

      drawMixedHeadline(
        ctx,
        [
          { text: '5 minutes before bed ' },
          { text: '→ a lighter mind.', serif: true, color: PAL.sage },
        ],
        168,
        dockY + 150,
        norm(l, 27.0, 28.5),
        { size: 52, color: PAL.light }
      );
      drawText(ctx, 'Tested in a sleep lab to make unfinished lists feel lighter.', 168, dockY + 235, {
        font: '500 27px Geist500',
        color: PAL.lightMid,
        alpha: norm(l, 28.0, 29.5),
      });

      // Right metric block (flat tonal contrast, zero border)
      drawMattePanel(ctx, 1340, dockY + 52, 415, 250, PAL.studioSurface, 22, 1);
      const mp = AE.expoOut(norm(l, 29.5, 32.5));
      drawText(ctx, '-9 MIN', 1548, dockY + 148, {
        font: '900 76px Geist900',
        color: PAL.sage,
        align: 'center',
        alpha: mp,
      });
      drawText(ctx, 'FASTER TO FALL ASLEEP', 1548, dockY + 224, {
        font: '600 17px Mono600',
        color: PAL.lightMid,
        align: 'center',
        alpha: mp,
      });
    }

    ctx.restore();
    endLayer(ctx);
  }
}

// ============================================================================
// SCENE 02 (35.442 -> 60.442s) — ROLES + 1->3 FLOW + SPEED TRAP -> BERLIN
// ============================================================================
export function drawScene02(ctx, t, bg) {
  const l = t - S[2].start;
  const dur = S[2].slotEnd - S[2].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)), 0, 0);
  drawEditorialHeader(ctx, '01', 'THE PATTERN', l, dur, false, PAL.lilacDeep);

  // Phase A (0..10.5s): 4 Beat-Synced Borderless Color Bands -> Compress -> 1->3 Bezier Branching
  const compP = AE.whip(norm(l, 5.2, 6.2));
  const hideA = AE.expoOut(norm(l, 10.35, 10.85));

  if (hideA < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - hideA;

    drawMixedHeadline(
      ctx,
      [{ text: 'No matter ' }, { text: 'who you are', serif: true, underline: PAL.sage, hlProg: norm(l, 0.2, 1.2) }],
      110,
      152,
      norm(l, 0.0, 0.7),
      { size: 64, color: PAL.ink }
    );

    const roles = [
      { label: 'Student', sub: 'Deadlines & exams', t0: 0.0, tint: PAL.lilacTint, ink: PAL.lilacDeep, num: '01' },
      { label: 'Freelancer', sub: 'Clients & invoices', t0: 0.5, tint: PAL.sageTint, ink: PAL.sageDeep, num: '02' },
      { label: 'Small business', sub: 'Ops & hiring', t0: 1.1, tint: PAL.amberTint, ink: PAL.amberDeep, num: '03' },
      { label: 'Household', sub: 'Everything at once', t0: 2.3, tint: PAL.roseTint, ink: PAL.roseDeep, num: '04' },
    ];

    const gridW = lerp(1700, 720, compP);
    const cellW = (gridW - 20) * 0.5;
    const cellH = lerp(310, 260, compP);
    const startY = 248;

    for (let i = 0; i < 4; i++) {
      const r = roles[i];
      const enter = AE.expoOut(norm(l, r.t0, r.t0 + 0.55));
      if (enter <= 0.01) continue;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 110 + col * (cellW + 20);
      const y = startY + row * (cellH + 20) + (1 - enter) * 40;
      drawMattePanel(ctx, x, y, cellW, cellH, r.tint, 24, enter);
      drawText(ctx, r.num, x + 32, y + 48, { font: '600 18px Mono600', color: r.ink });
      drawText(ctx, r.label, x + 32, y + cellH - 86, {
        font: `800 ${Math.round(lerp(46, 32, compP))}px Geist800`,
        color: PAL.ink,
      });
      drawText(ctx, r.sub, x + 32, y + cellH - 40, {
        font: `500 ${Math.round(lerp(22, 18, compP))}px Geist500`,
        color: PAL.inkMid,
      });
    }

    // Right side (5.3..10.5s): Flowing 1 -> 3 Bezier multiplier directly on clean canvas surface
    if (l >= 5.3) {
      const fIn = AE.expoOut(norm(l, 5.4, 6.2));
      drawMattePanel(ctx, 890, 248, 920, 540, PAL.paperWhite, 28, fIn);
      drawText(ctx, 'THE DAILY MULTIPLIER', 945, 304, { font: '600 18px Mono600', color: PAL.inkMute, alpha: fIn });

      drawMattePanel(ctx, 945, 448, 245, 136, PAL.sageTint, 20, fIn);
      drawCheckDot(ctx, 990, 496, 15, norm(l, 6.2, 6.9), PAL.sage, PAL.ink);
      drawText(ctx, 'FINISH 1', 1020, 497, { font: '800 25px Geist800', color: PAL.ink, alpha: fIn });
      drawText(ctx, 'Task closed', 990, 544, { font: '500 19px Geist500', color: PAL.sageDeep, alpha: fIn });

      const ys = [368, 516, 664];
      const labels = ['Follow-up task', 'Side request', 'New ripple'];
      for (let k = 0; k < 3; k++) {
        const aP = AE.expoOut(norm(l, 7.15 + k * 0.35, 8.15 + k * 0.35));
        if (aP > 0.01) {
          ctx.save();
          ctx.strokeStyle = PAL.roseDeep;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(1205, 516);
          ctx.bezierCurveTo(1285, 516, 1280, ys[k], lerp(1205, 1340, aP), ys[k]);
          ctx.stroke();
          ctx.restore();
        }
        const bIn = AE.expoOut(norm(l, 7.45 + k * 0.35, 8.2 + k * 0.35));
        if (bIn > 0.01) {
          drawMattePanel(ctx, 1355, ys[k] - 50, 405, 100, PAL.roseTint, 18, bIn);
          drawText(ctx, `+${k + 1}  ${labels[k]}`, 1390, ys[k], {
            font: '700 25px Geist700',
            color: PAL.ink,
            alpha: bIn,
          });
        }
      }
    }
    ctx.restore();
  }

  // Phase B (10.7..18.2s): Kinetic Typography Stack (No boxy stickers!)
  if (l >= 10.6 && l < 18.6) {
    const bOut = 1 - AE.expoOut(norm(l, 17.8, 18.5));
    ctx.save();
    ctx.globalAlpha = bOut;

    drawText(ctx, 'MOST ADVICE SAYS:', 110, 185, {
      font: '600 20px Mono600',
      color: PAL.inkMute,
      alpha: AE.expoOut(norm(l, 10.7, 11.4)),
    });

    const advices = [
      { text: 'Get faster.', t0: 12.1, y: 295 },
      { text: 'Get organized.', t0: 12.95, y: 425 },
      { text: 'Get a better app.', t0: 13.85, y: 555 },
    ];
    for (let i = 0; i < 3; i++) {
      const a = advices[i];
      const ap = AE.expoOut(norm(l, a.t0, a.t0 + 0.5));
      if (ap <= 0.01) continue;
      const cross = AE.expoOut(norm(l, 15.2 + i * 0.14, 15.8 + i * 0.14));
      const tw = drawMaskedLine(ctx, a.text, 110, a.y, ap, {
        font: '800 72px Geist800',
        color: PAL.ink,
        alpha: lerp(1, 0.25, cross),
      });
      if (cross > 0.01) {
        ctx.strokeStyle = PAL.roseDeep;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(106, a.y);
        ctx.lineTo(116 + tw * cross, a.y);
        ctx.stroke();
      }
    }

    if (l >= 15.2) {
      const qIn = AE.expoOut(norm(l, 15.25, 16.05));
      drawMattePanel(ctx, 890, 210, 920, 560, PAL.studio, 32, qIn);
      drawMixedHeadline(
        ctx,
        [{ text: 'But what if ' }, { text: 'speed', serif: true, color: PAL.amber }],
        960,
        390,
        norm(l, 15.35, 16.1),
        { size: 78, color: PAL.light }
      );
      drawMaskedLine(ctx, 'is part of the', 960, 492, norm(l, 15.65, 16.4), {
        font: '800 72px Geist800',
        color: PAL.light,
      });
      drawMixedHeadline(
        ctx,
        [{ text: 'problem?', serif: true, color: PAL.rose, underline: PAL.rose, hlProg: norm(l, 16.3, 17.2) }],
        960,
        595,
        norm(l, 16.0, 16.8),
        { size: 96, color: PAL.rose }
      );
    }
    ctx.restore();
  }

  // Phase C (18.1..25.0s): "Inside your head — In a cafe in Berlin, about 100 years ago..."
  if (l >= 18.0) {
    const cIn = AE.expoOut(norm(l, 18.1, 18.9));
    ctx.save();
    ctx.globalAlpha = cIn;

    drawMattePanel(ctx, 110, 145, 1700, 790, PAL.amberTint, 34, cIn);
    drawText(ctx, 'ORIGIN STORY · ~1927', 180, 230, {
      font: '600 20px Mono600',
      tracking: 1.5,
      color: PAL.amberDeep,
    });
    drawMixedHeadline(
      ctx,
      [{ text: 'Inside ' }, { text: 'your head', serif: true, underline: PAL.lilac, hlProg: norm(l, 19.2, 20.4) }],
      180,
      365,
      norm(l, 18.4, 19.4),
      { size: 92, color: PAL.ink }
    );
    drawMixedHeadline(
      ctx,
      [{ text: 'A café in ' }, { text: 'Berlin,', serif: true, color: PAL.roseDeep }, { text: ' 100 years ago.' }],
      180,
      485,
      norm(l, 21.1, 22.4),
      { size: 74, color: PAL.ink }
    );

    // Clean matte espresso cup illustration (borderless silhouette + rising aromatic curves)
    const cupPop = AE.expoOut(norm(l, 21.0, 22.0));
    ctx.save();
    ctx.translate(1480, 560);
    ctx.scale(cupPop, cupPop);
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.ellipse(0, 94, 158, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.paperWhite;
    ctx.beginPath();
    ctx.roundRect(-102, -48, 204, 140, [14, 14, 80, 80]);
    ctx.fill();
    ctx.strokeStyle = PAL.paperWhite;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(105, 12, 34, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(0, -48, 96, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 3; s++) {
      const sx = -38 + s * 38;
      const sway = Math.sin(au.phase * 2.4 + s * 1.4) * 14;
      ctx.strokeStyle = PAL.amberDeep;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, -85);
      ctx.quadraticCurveTo(sx + sway, -135, sx - sway * 0.6, -188);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 03 (60.442 -> 101.550s) — BERLIN WAITER & OPEN BROWSER TABS
// ============================================================================
export function drawScene03(ctx, t, bg) {
  const l = t - S[3].start;
  const dur = S[3].slotEnd - S[3].start;
  const au = audioAt(t);

  ctx.drawImage(bg.paper, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.028, norm(l, 0, dur)), 0, 0);
  drawEditorialHeader(ctx, '02', 'FORCE 01 · THE BERLIN WAITER', l, dur, false, PAL.lilacDeep);

  // Part 1 (0..14.1s): Floating Order Slips -> Paid -> Gone!
  const p1Out = 1 - AE.expoOut(norm(l, 13.8, 14.3));
  if (p1Out > 0.01) {
    ctx.save();
    ctx.globalAlpha = p1Out;

    drawMixedHeadline(
      ctx,
      [{ text: 'Psychologist ' }, { text: 'Kurt Lewin', serif: true, underline: PAL.amber, hlProg: norm(l, 0.8, 2.0) }],
      110,
      162,
      norm(l, 0.1, 0.9),
      { size: 64, color: PAL.ink }
    );
    drawText(ctx, 'watched a waiter hold long, messy orders in memory.', 110, 232, {
      font: '500 30px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 1.8, 2.8)),
    });

    const orders = [
      { tbl: 'TABLE 02', item: '2× Schnitzel, Rye, Pilsner', col: PAL.lilacTint, ink: PAL.lilacDeep },
      { tbl: 'TABLE 05', item: 'Goulash, Strudel, Black Coffee', col: PAL.amberTint, ink: PAL.amberDeep },
      { tbl: 'TABLE 07', item: '4× Pretzel, Roast Duck, Tea', col: PAL.sageTint, ink: PAL.sageDeep },
      { tbl: 'TABLE 09', item: 'Sauerbraten, Tart, Espresso', col: PAL.roseTint, ink: PAL.roseDeep },
    ];
    const paidP = AE.expoOut(norm(l, 9.4, 10.1));
    const goneP = AE.expoOut(norm(l, 10.9, 12.6));

    for (let i = 0; i < 4; i++) {
      const o = orders[i];
      const oIn = AE.expoOut(norm(l, 3.8 + i * 0.45, 4.5 + i * 0.45));
      if (oIn <= 0.01) continue;
      const x = 110 + i * 432;
      const y = 320 + Math.sin(au.phase * 1.4 + i) * 5 * (1 - goneP) + goneP * 44;
      const alpha = oIn * (1 - goneP * 0.88);

      drawMattePanel(ctx, x, y, 404, 460, o.col, 24, alpha);
      drawText(ctx, o.tbl, x + 32, y + 48, { font: '600 18px Mono600', color: o.ink, alpha });
      drawText(ctx, o.item, x + 32, y + 128, { font: '700 24px Geist700', color: PAL.ink, alpha });

      ctx.save();
      ctx.globalAlpha = alpha * 0.22;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      for (let ln = 0; ln < 4; ln++) {
        ctx.beginPath();
        ctx.moveTo(x + 32, y + 205 + ln * 40);
        ctx.lineTo(x + 365 - (ln % 2) * 55, y + 205 + ln * 40);
        ctx.stroke();
      }
      ctx.restore();

      if (paidP > 0.01) {
        drawLabelTag(ctx, 'PAID · GONE', x + 202, y + 365, {
          bg: PAL.sage,
          fg: PAL.ink,
          h: 46,
          padX: 22,
          align: 'center',
          scale: lerp(1.25, 1, paidP),
          alpha: paidP,
        });
      }
    }

    if (l >= 10.6) {
      drawText(ctx, "Once the bill was paid — he couldn't recall a thing.", W * 0.5, 895, {
        font: 'italic 48px SerifItalic',
        color: PAL.ink,
        align: 'center',
        alpha: AE.expoOut(norm(l, 10.6, 11.4)),
      });
    }
    ctx.restore();
  }

  // Part 2 (14.1..29.8s): Bluma Zeigarnik's Experiment (Borderless Split Tracks)
  if (l >= 14.0 && l < 30.2) {
    const p2In = AE.expoOut(norm(l, 14.1, 14.8));
    const p2Out = 1 - AE.expoOut(norm(l, 29.4, 30.1));
    ctx.save();
    ctx.globalAlpha = p2In * p2Out;

    drawMixedHeadline(
      ctx,
      [
        { text: 'Student ' },
        { text: 'Bluma Zeigarnik', serif: true, underline: PAL.lilac, hlProg: norm(l, 15.0, 16.4) },
        { text: ' tested it.' },
      ],
      110,
      168,
      norm(l, 14.2, 15.1),
      { size: 68, color: PAL.ink }
    );
    drawText(ctx, 'She stopped people halfway through small tasks.', 110, 240, {
      font: '500 32px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 18.8, 19.8)),
    });

    const bar1P = AE.expoOut(norm(l, 19.6, 22.0));
    const bar2P = AE.expoOut(norm(l, 23.0, 25.6));

    drawMattePanel(ctx, 110, 325, 1700, 210, PAL.paperWhite, 26, 1);
    drawText(ctx, 'COMPLETED TASKS', 165, 388, { font: '600 20px Mono600', color: PAL.inkMute });
    drawText(ctx, 'Quietly forgotten', 165, 434, { font: '600 32px Geist600', color: PAL.inkMid });
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(560, 405, 1180, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#B8B3AA';
    ctx.beginPath();
    ctx.roundRect(560, 405, Math.max(34, 410 * bar1P), 34, 17);
    ctx.fill();

    drawMattePanel(ctx, 110, 575, 1700, 235, PAL.lilacTint, 26, 1);
    drawText(ctx, 'ZEIGARNIK EFFECT', 165, 635, { font: '600 18px Mono600', color: PAL.lilacDeep });
    drawText(ctx, 'STOPPED HALFWAY', 165, 690, { font: '800 36px Geist800', color: PAL.ink });
    drawText(ctx, 'Stayed active in mind', 165, 738, { font: '500 24px Geist500', color: PAL.lilacDeep });
    ctx.fillStyle = 'rgba(79, 60, 184, 0.14)';
    ctx.beginPath();
    ctx.roundRect(560, 668, 1180, 44, 22);
    ctx.fill();
    const wActive = 1040 * bar2P + Math.sin(au.phase * 4) * 6 * bar2P;
    ctx.fillStyle = PAL.lilacDeep;
    ctx.beginPath();
    ctx.roundRect(560, 668, Math.max(44, wActive), 44, 22);
    ctx.fill();

    ctx.restore();
  }

  // Part 3 (29.8..41.1s): Open Browser Tabs (CLEAN FULL-SPAN STRIP, ZERO CLIPPING!)
  if (l >= 29.7) {
    const bIn = AE.expoOut(norm(l, 29.8, 30.6));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawMattePanel(ctx, 110, 160, 1700, 770, PAL.paperWhite, 30, 1);
    ctx.fillStyle = PAL.paperWarm;
    ctx.beginPath();
    ctx.roundRect(110, 160, 1700, 88, [30, 30, 0, 0]);
    ctx.fill();

    const tabs = ['Reply email', 'Fix bug', 'Dentist', 'Report', 'Groceries', 'UNFINISHED'];
    for (let i = 0; i < 6; i++) {
      const tP = AE.expoOut(norm(l, 30.2 + i * 0.25, 30.8 + i * 0.25));
      if (tP <= 0.01) continue;
      const isFocus = i === 5;
      const tx = 148 + i * 272;
      const vib = isFocus ? Math.sin(au.phase * 8) * 2.5 : 0;
      drawMattePanel(ctx, tx + vib, 180, 256, 68, isFocus ? PAL.roseTint : PAL.paperWhite, 16, tP);
      drawText(ctx, tabs[i], tx + 24 + vib, 214, {
        font: isFocus ? '700 19px Geist700' : '500 18px Geist500',
        color: isFocus ? PAL.roseDeep : PAL.ink,
      });
      drawText(ctx, '×', tx + 226 + vib, 213, {
        font: '600 22px Geist600',
        color: isFocus ? PAL.roseDeep : PAL.inkMute,
      });
    }

    drawMixedHeadline(
      ctx,
      [
        { text: 'Like an ' },
        { text: 'open browser tab', serif: true, underline: PAL.rose, hlProg: norm(l, 33.0, 34.4) },
      ],
      W * 0.5,
      465,
      norm(l, 31.8, 32.8),
      { size: 84, color: PAL.ink, align: 'center', bandH: 130 }
    );
    drawMaskedLine(ctx, "you can't close.", W * 0.5, 578, norm(l, 34.0, 34.9), {
      font: '800 84px Geist800',
      color: PAL.ink,
      align: 'center',
      bandH: 130,
    });

    if (l >= 36.2) {
      drawText(ctx, "HERE'S THE PART MOST PEOPLE SKIP →", W * 0.5, 745, {
        font: '700 26px Mono600',
        color: PAL.lilacDeep,
        align: 'center',
        alpha: AE.expoOut(norm(l, 36.2, 37.0)),
      });
    }
    ctx.restore();
  }

  endLayer(ctx);
}

// ============================================================================
// SCENE 04 (101.550 -> 153.716s) — 2025 META-ANALYSIS TWIST (ESPRESSO STUDIO)
// ============================================================================
export function drawScene04(ctx, t, bg) {
  const l = t - S[4].start;
  const dur = S[4].slotEnd - S[4].start;
  const au = audioAt(t);

  ctx.drawImage(bg.studio, 0, 0);
  beginLayer(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawEditorialHeader(ctx, '03', '2025 META-ANALYSIS · THE TWIST', l, dur, true, PAL.rose);

  // Beat 1 (0..11.4s): Memory claim drops cleanly ("Mostly didn't.")
  const b1Out = 1 - AE.expoOut(norm(l, 11.2, 11.8));
  if (b1Out > 0.01) {
    ctx.save();
    ctx.globalAlpha = b1Out;

    drawText(ctx, '2025', 1420, 440, {
      font: '900 320px Geist900',
      color: 'rgba(159, 141, 247, 0.07)',
      align: 'center',
      tracking: -12,
    });

    drawText(ctx, 'DECADES OF STUDIES RE-EXAMINED', 110, 175, {
      font: '600 18px Mono600',
      color: PAL.lilac,
    });
    drawMixedHeadline(
      ctx,
      [{ text: 'Does better memory ' }, { text: 'actually hold up?', serif: true, color: PAL.lilac }],
      110,
      275,
      norm(l, 1.8, 3.2),
      { size: 68, color: PAL.light }
    );

    const dropP = AE.expoOut(norm(l, 9.1, 10.1));
    drawMattePanel(ctx, 110, 395, 1120, 175, PAL.studioSurface, 24, 1);
    drawText(ctx, 'MEMORY ADVANTAGE CLAIM', 158, 446, { font: '600 19px Mono600', color: PAL.lightMute });
    ctx.fillStyle = PAL.studioHairline;
    ctx.beginPath();
    ctx.roundRect(158, 495, 760, 22, 11);
    ctx.fill();
    ctx.fillStyle = dropP > 0.3 ? PAL.lightMute : PAL.lilac;
    ctx.beginPath();
    ctx.roundRect(158, 495, lerp(680, 130, dropP), 22, 11);
    ctx.fill();

    if (l >= 8.95) {
      drawText(ctx, 'MOSTLY DIDN’T.', 955, 506, {
        font: '700 28px Geist700',
        color: PAL.rose,
        alpha: AE.expoOut(norm(l, 9.1, 9.8)),
      });
    }
    if (l >= 10.2) {
      drawMixedHeadline(
        ctx,
        [{ text: 'But ' }, { text: 'something else', serif: true, color: PAL.sage }, { text: ' did.' }],
        110,
        700,
        norm(l, 10.25, 11.0),
        { size: 78, color: PAL.light }
      );
    }
    ctx.restore();
  }

  // Beat 2 (11.5..37.8s): 2/3 Pull Ring + Focus Cost (balanced composition!)
  if (l >= 11.4 && l < 38.2) {
    const b2In = AE.expoOut(norm(l, 11.45, 12.2));
    const b2Out = 1 - AE.expoOut(norm(l, 37.5, 38.2));
    ctx.save();
    ctx.globalAlpha = b2In * b2Out;

    const ringCX = 430;
    const ringCY = 520;
    const ringR = 230;
    const arcP = AE.expoOut(norm(l, 12.2, 18.0));

    ctx.strokeStyle = PAL.studioHairline;
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.rose;
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * 0.67 * arcP);
    ctx.stroke();

    drawText(ctx, `${Math.round(67 * arcP)}%`, ringCX, ringCY - 16, {
      font: '900 104px Geist900',
      color: PAL.light,
      align: 'center',
    });
    drawText(ctx, 'RETURNED TO FINISH', ringCX, ringCY + 64, {
      font: '600 18px Mono600',
      color: PAL.rose,
      align: 'center',
    });

    drawText(ctx, 'THE REAL MECHANISM', 790, 220, { font: '600 18px Mono600', color: PAL.lilac });
    drawMixedHeadline(
      ctx,
      [{ text: 'Not better memory — ' }, { text: 'a pull.', serif: true, color: PAL.rose }],
      790,
      305,
      norm(l, 18.5, 22.8),
      { size: 68, color: PAL.light }
    );
    drawMaskedLine(ctx, 'An itch to close the loop.', 790, 405, norm(l, 22.8, 24.8), {
      font: '800 58px Geist800',
      color: PAL.amber,
    });

    // Subtle right summary track before 27.0s, morphing into Focus Cost at 27.0s
    if (l < 27.0) {
      drawMattePanel(ctx, 790, 505, 1000, 175, PAL.studioSurface, 24, AE.expoOut(norm(l, 15.0, 17.5)));
      drawText(ctx, 'INTERRUPTED TASKS', 835, 565, { font: '600 18px Mono600', color: PAL.lightMute });
      drawText(ctx, 'About two-thirds went straight back to finish.', 835, 622, {
        font: '600 32px Geist600',
        color: PAL.light,
      });
    } else {
      const fCostIn = AE.expoOut(norm(l, 27.1, 28.4));
      drawMattePanel(ctx, 790, 505, 1000, 300, PAL.studioSurface, 26, fCostIn);
      drawText(ctx, 'CURRENT TASK FOCUS QUALITY', 835, 562, {
        font: '600 19px Mono600',
        color: PAL.lightMute,
        alpha: fCostIn,
      });
      const drag = AE.expoOut(norm(l, 33.0, 36.5));
      ctx.fillStyle = PAL.studioHairline;
      ctx.beginPath();
      ctx.roundRect(835, 610, 910, 26, 13);
      ctx.fill();
      ctx.fillStyle = drag > 0.4 ? PAL.amber : PAL.sage;
      ctx.beginPath();
      ctx.roundRect(835, 610, lerp(860, 450, drag), 26, 13);
      ctx.fill();

      const pops = ['Unfinished goal', 'Open loop', 'Still pending'];
      for (let i = 0; i < 3; i++) {
        const pp = AE.expoOut(norm(l, 28.5 + i * 1.4, 29.3 + i * 1.4));
        if (pp <= 0.01) continue;
        drawLabelTag(ctx, pops[i], 835 + i * 265, 712 + Math.sin(au.phase * 3.5 + i) * 5, {
          bg: 'rgba(235, 127, 184, 0.16)',
          fg: PAL.rose,
          h: 42,
          padX: 20,
          align: 'left',
          alpha: pp,
        });
      }
    }
    ctx.restore();
  }

  // Beat 3 (37.8..52.1s): Plan Resolution ("Make a specific plan -> Loop snaps shut")
  if (l >= 37.7) {
    const b3In = AE.expoOut(norm(l, 37.8, 38.7));
    ctx.save();
    ctx.globalAlpha = b3In;

    drawText(ctx, 'THE RELEASE VALVE', 110, 175, { font: '600 18px Mono600', color: PAL.sage });
    drawMixedHeadline(
      ctx,
      [{ text: 'Make a ' }, { text: 'specific plan.', serif: true, color: PAL.sage, underline: PAL.sage, hlProg: norm(l, 38.5, 40.0) }],
      110,
      270,
      norm(l, 37.9, 39.0),
      { size: 80, color: PAL.light }
    );

    const dockSnap = AE.expoOut(norm(l, 39.8, 41.2));
    drawMattePanel(ctx, 110, 385, 1020, 350, PAL.studioSurface, 28, dockSnap);
    drawText(ctx, 'WHEN', 165, 455, { font: '600 20px Mono600', color: PAL.sage });
    drawText(ctx, 'Tomorrow · 09:00 AM', 330, 455, { font: '700 38px Geist700', color: PAL.light });

    ctx.strokeStyle = PAL.studioHairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(165, 515);
    ctx.lineTo(1070, 515);
    ctx.stroke();

    drawText(ctx, 'HOW', 165, 580, { font: '600 20px Mono600', color: PAL.lilac });
    drawText(ctx, 'Draft first two pages at desk', 330, 580, { font: '700 34px Geist700', color: PAL.light });
    drawText(ctx, 'Intrusive thoughts quieted', 165, 672, {
      font: '600 24px Geist600',
      color: PAL.sage,
      alpha: AE.expoOut(norm(l, 42.5, 43.8)),
    });

    // Right Loop Closing Smoothly
    const closeP = AE.expoOut(norm(l, 44.5, 48.5));
    const rCX = 1480;
    const rCY = 560;
    ctx.strokeStyle = PAL.studioHairline;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(rCX, rCY, 188, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = closeP > 0.85 ? PAL.sage : PAL.lilac;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(rCX, rCY, 188, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * lerp(0.67, 1.0, closeP));
    ctx.stroke();

    if (l >= 46.2) {
      drawCheckDot(ctx, rCX, rCY - 18, 38, norm(l, 46.3, 47.8), PAL.sage, PAL.ink);
      drawText(ctx, 'DECIDED', rCX, rCY + 58, {
        font: '600 24px Mono600',
        color: PAL.sage,
        align: 'center',
        alpha: norm(l, 46.8, 48.0),
      });
    } else {
      drawText(ctx, 'OPEN', rCX, rCY, {
        font: '600 26px Mono600',
        color: PAL.lilac,
        align: 'center',
      });
    }

    if (l >= 49.0) {
      drawText(ctx, "Keep that in mind — we'll need it later.", 110, 855, {
        font: 'italic 44px SerifItalic',
        color: PAL.amber,
        alpha: AE.expoOut(norm(l, 49.0, 50.0)),
      });
    }
    ctx.restore();
  }

  endLayer(ctx);
}
