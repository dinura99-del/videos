/**
 * ACT II (Scenes 05 – 08 · 153.716s -> 330.216s)
 *  - Scene 05: Bridge (11 Tugs -> Force #02)
 *  - Scene 06: Productivity Tools Trap (Washing Machine -> Burkeman Email Loop -> 2025 AI Dev Study)
 *  - Scene 07: Parkinson's Law (1955 Ribbon -> Postcard Day Journey -> Thesis 34 vs 55 Days)
 *  - Scene 08: Your Day in Slivers (Dark Studio -> 24h Shatter -> Gloria Mark 47s -> Residue)
 */
import {
  AE,
  PAL,
  S,
  W,
  audioAt,
  beginCamera,
  clamp,
  drawArrow,
  drawChapterHeader,
  drawClock,
  drawEditorialLine,
  drawGeometricAsterisk,
  drawMaskedText,
  drawShintaCard,
  drawStickerBadge,
  drawText,
  endCamera,
  lerp,
  norm,
} from './core.mjs';

// ============================================================================
// SCENE 05 (153.716 -> 166.197s) — THE BRIDGE (11 TUGS -> FORCE 02)
// ============================================================================
export function drawScene05(ctx, t, bg) {
  const l = t - S[5].start;
  const dur = S[5].slotEnd - S[5].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.035, norm(l, 0, dur)) + au.onset * 0.006, 0, 0);
  drawChapterHeader(ctx, '04', 'THE BRIDGE', l, dur, false, PAL.amberDeep);

  const wipeToF2 = AE.snapInOut(norm(l, 7.2, 8.1));

  // Left: 11 Tension Lines pulling on Attention Center
  if (wipeToF2 < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - wipeToF2;

    drawEditorialLine(
      ctx,
      [{ text: '11 lines. ' }, { text: '11 little tugs', serif: true, color: PAL.plum }],
      110,
      175,
      norm(l, 0.2, 1.6),
      { size: 68, color: PAL.ink }
    );
    drawText(ctx, 'pulling quietly on your attention.', 110, 245, {
      font: '500 32px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 1.6, 2.8)),
    });

    const hubX = 1480;
    const hubY = 585;
    // 11 lines curving smoothly from left list nodes to focus hub
    for (let i = 0; i < 11; i++) {
      const p = AE.expoOut(norm(l, 1.8 + i * 0.22, 2.7 + i * 0.22));
      if (p <= 0.01) continue;
      const ly = 330 + i * 54;
      const lx = 130;
      ctx.save();
      ctx.strokeStyle = i >= 7 ? PAL.plum : PAL.lilacDeep;
      ctx.lineWidth = i >= 7 ? 3.5 : 2.2;
      ctx.globalAlpha *= clamp(p * 1.4);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      const ex = lerp(lx, hubX - 110, p);
      const ey = lerp(ly, hubY, p);
      ctx.bezierCurveTo(lx + 420 * p, ly, ex - 260 * p, hubY, ex, ey);
      ctx.stroke();

      ctx.fillStyle = i >= 7 ? PAL.pink : PAL.lilac;
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Focus Target Hub reacting to tension
    const pulse = 1 + Math.sin(au.phase * 6) * 0.04 + au.onset * 0.05;
    drawShintaCard(ctx, hubX - 105, hubY - 105, 210, 210, {
      radius: 105,
      fill: PAL.pinkSoft,
      border: PAL.ink,
      borderW: 3,
    });
    drawText(ctx, '11×', hubX, hubY - 12, {
      font: '900 72px Geist900',
      color: PAL.ink,
      align: 'center',
      scale: pulse,
    });
    drawText(ctx, 'TUGS', hubX, hubY + 42, {
      font: '600 18px Mono600',
      color: PAL.plum,
      align: 'center',
    });

    ctx.restore();
  }

  // Right/Full-Bleed Reveal: FORCE #02
  if (l >= 7.1) {
    const f2In = AE.expoOut(norm(l, 7.25, 8.2));
    const cardW = lerp(600, 1700, f2In);
    drawShintaCard(ctx, 110, 165, cardW, 770, {
      radius: 36,
      fill: PAL.amberSoft,
      border: PAL.ink,
      borderW: 3,
      offsetShadow: 10,
      shadowCol: PAL.ink,
      alpha: f2In,
    });

    if (f2In > 0.3) {
      drawStickerBadge(ctx, 'HIDDEN FORCE 02', 180, 260, {
        bg: PAL.amber,
        fg: PAL.ink,
        h: 44,
        padX: 22,
        align: 'left',
      });
      drawEditorialLine(
        ctx,
        [{ text: 'The tools we use ' }, { text: 'to go faster.', serif: true, highlight: PAL.amber, hlProg: norm(l, 8.4, 9.8) }],
        180,
        435,
        norm(l, 7.8, 9.0),
        { size: 88, color: PAL.ink }
      );
      drawGeometricAsterisk(ctx, 1600, 750, 72, au.phase * 1.4, PAL.amber, 6, 1);
    }
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 06 (166.197 -> 229.417s) — THE EFFICIENCY TRAP
// ============================================================================
export function drawScene06(ctx, t, bg) {
  const l = t - S[6].start;
  const dur = S[6].slotEnd - S[6].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawChapterHeader(ctx, '05', 'FORCE 02 · THE EFFICIENCY TRAP', l, dur, false, PAL.amberDeep);

  // Beat 1 (0..19.1s): Washing Machine & Vacuum Cleaners (Ruth Schwartz Cowan)
  if (l < 19.6) {
    const bOut = 1 - AE.expoOut(norm(l, 18.8, 19.5));
    ctx.save();
    ctx.globalAlpha = bOut;

    drawStickerBadge(ctx, 'HISTORIAN RUTH SCHWARTZ COWAN', 110, 160, {
      bg: PAL.amber,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Machines made work easier — ' },
        { text: 'so we did more.', serif: true, highlight: PAL.pink, hlProg: norm(l, 15.5, 17.5) },
      ],
      110,
      250,
      norm(l, 0.3, 1.8),
      { size: 62, color: PAL.ink }
    );

    // Left Card: Illustrated Spinning Washer Drum (1x/week -> 1 wear)
    drawShintaCard(ctx, 110, 345, 820, 560, {
      radius: 30,
      fill: PAL.white,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawText(ctx, 'EXPECTATION VS REALITY', 155, 405, { font: '600 19px Mono600', color: PAL.inkMute });

    // Vector Washer Body
    const wx = 310;
    const wy = 650;
    drawShintaCard(ctx, wx - 135, wy - 165, 270, 320, {
      radius: 26,
      fill: PAL.stoneSoft,
      border: PAL.ink,
      borderW: 3,
    });
    // Door Drum spinning faster as standards rise!
    const spinSpeed = l < 10.0 ? 1.8 : 5.4;
    const drumRot = au.phase * spinSpeed;
    ctx.save();
    ctx.translate(wx, wy + 10);
    ctx.fillStyle = PAL.white;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(drumRot);
    ctx.fillStyle = l >= 10.0 ? PAL.pink : PAL.lilac;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 42, Math.sin(a) * 42, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Folded Laundry Stack climbing right next to washer
    const stackCount = l < 10.0 ? 2 : Math.round(lerp(2, 7, AE.expoOut(norm(l, 10.0, 14.5))));
    for (let s = 0; s < stackCount; s++) {
      const sy = 775 - s * 42;
      drawShintaCard(ctx, 515, sy, 340, 34, {
        radius: 10,
        fill: s % 2 === 0 ? PAL.lilacSoft : PAL.amberSoft,
        border: PAL.ink,
        borderW: 2,
      });
    }
    drawText(ctx, l < 10.0 ? 'Washed 1× / week' : 'Washed after 1 wear', 515, 485, {
      font: '800 32px Geist800',
      color: l < 10.0 ? PAL.inkMid : PAL.plum,
    });

    // Right Card: Total Housework Bar staying full
    drawShintaCard(ctx, 970, 345, 840, 560, {
      radius: 30,
      fill: PAL.amberSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawText(ctx, 'STANDARDS ROSE INSTEAD', 1020, 415, { font: '700 22px Mono600', color: PAL.amberDeep });
    drawText(ctx, 'Total housework', 1020, 495, { font: '800 54px Geist800', color: PAL.ink });
    drawText(ctx, "didn't shrink.", 1020, 562, { font: 'italic 64px SerifItalic', color: PAL.plum });

    const riseP = AE.expoOut(norm(l, 10.2, 14.5));
    ctx.fillStyle = 'rgba(28,25,23,0.12)';
    ctx.beginPath();
    ctx.roundRect(1020, 675, 720, 48, 24);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.roundRect(1020, 675, lerp(410, 690, riseP), 48, 24);
    ctx.fill();
    drawText(ctx, riseP > 0.5 ? 'MORE WORK GENERATED' : 'EXPECTED SAVINGS', 1020, 760, {
      font: '600 20px Mono600',
      color: PAL.inkMid,
    });

    ctx.restore();
  }

  // Beat 2 (19.1..35.6s): Oliver Burkeman's Email Ping-Pong Loop
  if (l >= 19.0 && l < 36.2) {
    const bIn = AE.expoOut(norm(l, 19.1, 19.9));
    const bOut = 1 - AE.expoOut(norm(l, 35.4, 36.1));
    ctx.save();
    ctx.globalAlpha = bIn * bOut;

    drawStickerBadge(ctx, 'OLIVER BURKEMAN · EMAIL LOOP', 110, 160, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'The faster you reply, ' },
        { text: 'the faster replies come back.', serif: true, highlight: PAL.amber, hlProg: norm(l, 24.5, 27.5) },
      ],
      110,
      250,
      norm(l, 19.5, 21.0),
      { size: 58, color: PAL.ink }
    );

    // Circular Flywheel of 3 Nodes spinning & accelerating!
    const fCX = 560;
    const fCY = 605;
    const fR = 215;
    ctx.strokeStyle = PAL.stoneBorder;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(fCX, fCY, fR, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting envelope dot driven by audio phase
    const orbAngle = au.phase * 3.8;
    const ox = fCX + Math.cos(orbAngle) * fR;
    const oy = fCY + Math.sin(orbAngle) * fR;
    ctx.fillStyle = PAL.plum;
    ctx.beginPath();
    ctx.arc(ox, oy, 22, 0, Math.PI * 2);
    ctx.fill();

    const nodes = [
      { ang: -Math.PI * 0.5, lbl: 'CLEAR INBOX FAST', bg: PAL.mint },
      { ang: Math.PI * 0.17, lbl: 'FASTER REPLIES', bg: PAL.amber },
      { ang: Math.PI * 0.83, lbl: 'INBOX FILLS FASTER', bg: PAL.pink },
    ];
    for (const nd of nodes) {
      const nx = fCX + Math.cos(nd.ang) * fR;
      const ny = fCY + Math.sin(nd.ang) * fR;
      drawStickerBadge(ctx, nd.lbl, nx, ny, {
        bg: nd.bg,
        fg: PAL.ink,
        border: PAL.ink,
        h: 48,
        padX: 20,
      });
    }

    // Right Trap Conclusion Card @ 28.8..35.5s
    drawShintaCard(ctx, 1020, 375, 790, 440, {
      radius: 34,
      fill: PAL.darkBg,
      border: PAL.amber,
      borderW: 3,
      alpha: AE.expoOut(norm(l, 28.5, 29.8)),
    });
    drawText(ctx, 'CLEAN INBOX ≠ FREE TIME', 1080, 460, {
      font: '600 22px Mono600',
      color: PAL.amber,
    });
    drawMaskedText(ctx, 'THE', 1080, 560, norm(l, 32.8, 33.8), {
      font: '900 72px Geist900',
      color: PAL.lightText,
    });
    drawEditorialLine(
      ctx,
      [{ text: 'EFFICIENCY TRAP', color: PAL.pink, highlight: 'rgba(255,168,242,0.16)', hlProg: norm(l, 33.4, 34.8) }],
      1080,
      660,
      norm(l, 33.2, 34.2),
      { size: 68, color: PAL.pink }
    );

    ctx.restore();
  }

  // Beat 3 (35.6..63.2s): 2025 AI Developer Study (+20% Felt vs -19% Clock!)
  if (l >= 35.5) {
    const bIn = AE.expoOut(norm(l, 35.6, 36.5));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawStickerBadge(ctx, '2025 EXPERIENCED DEVELOPERS STUDY', 110, 160, {
      bg: PAL.ink,
      fg: PAL.mint,
      h: 40,
      padX: 20,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Feeling productive ' },
        { text: 'vs.', serif: true, color: PAL.plum },
        { text: ' being productive.' },
      ],
      110,
      250,
      norm(l, 36.0, 38.0),
      { size: 64, color: PAL.ink }
    );

    // Dual Side-by-Side Diverging Cards
    const feltP = AE.expoOut(norm(l, 40.5, 45.5));
    const clockP = AE.expoOut(norm(l, 47.0, 50.5));

    // Left: FELT +20% FASTER
    drawShintaCard(ctx, 110, 345, 820, 490, {
      radius: 32,
      fill: PAL.lilacSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawStickerBadge(ctx, 'PERCEPTION · WITH AI TOOLS', 160, 415, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
    });
    drawText(ctx, `+${Math.round(20 * feltP)}%`, 160, 560, {
      font: '900 132px Geist900',
      color: PAL.lilacDeep,
    });
    drawText(ctx, 'FELT FASTER', 160, 680, { font: '800 42px Geist800', color: PAL.ink });
    drawText(ctx, 'Smooth prompts · effortless flow', 160, 745, { font: '500 26px Geist500', color: PAL.inkMid });

    // Right: REAL CLOCK -19% SLOWER
    drawShintaCard(ctx, 990, 345, 820, 490, {
      radius: 32,
      fill: PAL.pinkSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
      alpha: AE.expoOut(norm(l, 46.8, 47.8)),
    });
    drawStickerBadge(ctx, 'REALITY · ACTUAL CLOCK TIME', 1040, 415, {
      bg: PAL.pink,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
      alpha: AE.expoOut(norm(l, 46.8, 47.8)),
    });
    drawText(ctx, `-${Math.round(19 * clockP)}%`, 1040, 560, {
      font: '900 132px Geist900',
      color: PAL.plum,
      alpha: AE.expoOut(norm(l, 46.8, 47.8)),
    });
    drawText(ctx, 'ACTUALLY SLOWER', 1040, 680, {
      font: '800 42px Geist800',
      color: PAL.ink,
      alpha: AE.expoOut(norm(l, 46.8, 47.8)),
    });
    drawText(ctx, 'Reviewing · fixing · steering output', 1040, 745, {
      font: '500 26px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 47.4, 49.0)),
    });

    if (l >= 57.5) {
      drawText(ctx, 'The tools speed us up — then the work speeds up to match.', W * 0.5, 925, {
        font: 'italic 44px SerifItalic',
        color: PAL.ink,
        align: 'center',
        alpha: AE.expoOut(norm(l, 58.0, 59.5)),
      });
    }
    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 07 (229.417 -> 278.466s) — PARKINSON'S LAW (1955)
// ============================================================================
export function drawScene07(ctx, t, bg) {
  const l = t - S[7].start;
  const dur = S[7].slotEnd - S[7].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawChapterHeader(ctx, '06', "PARKINSON'S LAW · 1955", l, dur, false, PAL.amberDeep);

  // Beat 1 (0..16.0s): "So maybe we just need more time? ... Work expands to fill the time."
  if (l < 16.4) {
    const out1 = 1 - AE.expoOut(norm(l, 15.6, 16.3));
    ctx.save();
    ctx.globalAlpha = out1;

    drawText(ctx, '1955', 1500, 410, {
      font: '900 310px Geist900',
      color: 'rgba(255, 169, 82, 0.25)',
      align: 'center',
      tracking: -10,
    });

    drawEditorialLine(
      ctx,
      [{ text: 'So maybe we just need ' }, { text: 'more time?', serif: true, highlight: PAL.amber, hlProg: norm(l, 0.8, 2.0) }],
      110,
      235,
      norm(l, 0.1, 1.2),
      { size: 68, color: PAL.ink }
    );

    if (l >= 3.0) {
      drawStickerBadge(ctx, 'CYRIL NORTHCOTE PARKINSON', 110, 360, {
        bg: PAL.ink,
        fg: PAL.amber,
        h: 42,
        padX: 20,
        align: 'left',
        alpha: AE.expoOut(norm(l, 3.0, 4.2)),
      });

      const ribbonW = lerp(420, 1660, AE.expoOut(norm(l, 9.0, 15.0)));
      drawShintaCard(ctx, 110, 435, ribbonW, 250, {
        radius: 32,
        fill: PAL.amberSoft,
        border: PAL.ink,
        borderW: 3,
        offsetShadow: 8,
        shadowCol: PAL.ink,
      });
      drawText(ctx, '"Work expands to fill', 165, 520, {
        font: '800 58px Geist800',
        color: PAL.ink,
      });
      drawText(ctx, 'the time available."', 165, 600, {
        font: 'italic 68px SerifItalic',
        color: PAL.plum,
      });
    }
    ctx.restore();
  }

  // Beat 2 (16.0..31.4s): The Elderly Lady Sending One Postcard (Entire Day)
  if (l >= 15.9 && l < 31.8) {
    const bIn = AE.expoOut(norm(l, 16.0, 16.8));
    const bOut = 1 - AE.expoOut(norm(l, 31.0, 31.7));
    ctx.save();
    ctx.globalAlpha = bIn * bOut;

    drawEditorialLine(
      ctx,
      [{ text: 'An entire day — ' }, { text: 'to send one postcard.', serif: true, highlight: PAL.lilac, hlProg: norm(l, 18.0, 20.0) }],
      110,
      175,
      norm(l, 16.2, 17.5),
      { size: 64, color: PAL.ink }
    );

    const steps = [
      { time: '60 MIN', label: 'Find the card', bg: PAL.lilacSoft, t0: 21.0 },
      { time: '60 MIN', label: 'Find glasses', bg: PAL.amberSoft, t0: 23.0 },
      { time: '30 MIN', label: 'Find address', bg: PAL.pinkSoft, t0: 25.0 },
      { time: '20 MIN', label: 'Umbrella?', bg: PAL.mintSoft, t0: 27.0 },
    ];

    for (let i = 0; i < 4; i++) {
      const s = steps[i];
      const pop = AE.springPop(norm(l, s.t0, s.t0 + 0.7));
      if (pop <= 0.01) continue;
      const sx = 110 + i * 365;
      drawShintaCard(ctx, sx, 340, 315, 360, {
        radius: 28,
        fill: s.bg,
        border: PAL.ink,
        borderW: 2.5,
        offsetShadow: 6,
        shadowCol: PAL.ink,
        alpha: clamp(pop * 1.5),
      });
      drawStickerBadge(ctx, s.time, sx + 28, 395, {
        bg: PAL.ink,
        fg: PAL.white,
        h: 36,
        padX: 14,
        align: 'left',
      });
      drawText(ctx, s.label, sx + 28, 520, { font: '800 34px Geist800', color: PAL.ink });
      if (i < 3) drawArrow(ctx, sx + 324, 520, sx + 356, 520, norm(l, s.t0 + 0.5, s.t0 + 1.0), PAL.ink, 3);
    }

    // Final Postbox Node
    const boxPop = AE.springPop(norm(l, 28.5, 29.6));
    if (boxPop > 0.01) {
      drawShintaCard(ctx, 1575, 340, 235, 360, {
        radius: 28,
        fill: PAL.amber,
        border: PAL.ink,
        borderW: 3,
        alpha: clamp(boxPop * 1.4),
      });
      drawText(ctx, 'POSTBOX', 1692, 495, { font: '800 30px Geist800', color: PAL.ink, align: 'center' });
      drawText(ctx, '1 CARD SENT', 1692, 545, { font: '600 18px Mono600', color: PAL.inkMid, align: 'center' });
    }
    ctx.restore();
  }

  // Beat 3 (31.4..49.0s): Thesis Forecast 34 Days -> 55 Days Reality
  if (l >= 31.3) {
    const bIn = AE.expoOut(norm(l, 31.4, 32.2));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawEditorialLine(
      ctx,
      [{ text: "We're also " }, { text: 'bad at guessing.', serif: true, highlight: PAL.pink, hlProg: norm(l, 31.6, 33.0) }],
      110,
      180,
      norm(l, 31.4, 32.6),
      { size: 68, color: PAL.ink }
    );

    const g1 = AE.expoOut(norm(l, 34.0, 37.5));
    const g2 = AE.expoOut(norm(l, 38.5, 41.0));

    drawShintaCard(ctx, 110, 310, 1700, 440, {
      radius: 32,
      fill: PAL.white,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });

    drawText(ctx, 'STUDENTS EXPECTED', 170, 415, { font: '700 24px Mono600', color: PAL.inkMute });
    ctx.fillStyle = PAL.stoneTrack;
    ctx.beginPath();
    ctx.roundRect(530, 385, 1180, 58, 29);
    ctx.fill();
    ctx.fillStyle = PAL.lilac;
    ctx.beginPath();
    ctx.roundRect(530, 385, 620 * g1, 58, 29);
    ctx.fill();
    drawText(ctx, `${Math.round(34 * g1)} DAYS`, 530 + 620 * g1 + 26, 415, {
      font: '900 34px Geist900',
      color: PAL.lilacDeep,
    });

    drawText(ctx, 'ACTUAL TIME TAKEN', 170, 565, { font: '700 24px Mono600', color: PAL.plum });
    ctx.fillStyle = PAL.stoneTrack;
    ctx.beginPath();
    ctx.roundRect(530, 535, 1180, 58, 29);
    ctx.fill();
    ctx.fillStyle = PAL.pink;
    ctx.beginPath();
    ctx.roundRect(530, 535, 1005 * g2, 58, 29);
    ctx.fill();
    drawText(ctx, `${Math.round(55 * g2)} DAYS`, 530 + 1005 * g2 + 24, 565, {
      font: '900 34px Geist900',
      color: PAL.plum,
      alpha: norm(l, 38.5, 39.2),
    });

    drawText(ctx, 'Even their worst-case guesses were too short.', 170, 675, {
      font: '500 28px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 40.8, 42.2)),
    });

    if (l >= 43.8) {
      drawEditorialLine(
        ctx,
        [{ text: 'Time was never ' }, { text: 'the real problem.', serif: true, highlight: PAL.amber, hlProg: norm(l, 46.2, 47.8) }],
        W * 0.5,
        870,
        norm(l, 44.0, 45.5),
        { size: 62, color: PAL.ink, align: 'center' }
      );
    }
    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 08 (278.466 -> 330.216s) — YOUR DAY IN SLIVERS (ESPRESSO DARK)
// ============================================================================
export function drawScene08(ctx, t, bg) {
  const l = t - S[8].start;
  const dur = S[8].slotEnd - S[8].start;
  const au = audioAt(t);

  ctx.drawImage(bg.dark, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.032, norm(l, 0, dur)) + au.onset * 0.006, 0, 0);
  drawChapterHeader(ctx, '07', 'ATTENTION FRAGMENTATION', l, dur, true, PAL.pink);

  // Top Bar: 24 HOURS solid ribbon shattering into slivers @ 4.4s!
  const shatterP = AE.expoOut(norm(l, 4.4, 6.8));
  drawText(ctx, shatterP < 0.4 ? '24 HOURS ON PAPER — LOOKS LIKE PLENTY' : 'AS ATTENTION — SHATTERED INTO SLIVERS', 110, 152, {
    font: '600 22px Mono600',
    color: shatterP < 0.4 ? PAL.mint : PAL.pink,
  });

  if (shatterP < 0.15) {
    const barW = 1700 * AE.expoOut(norm(l, 0.2, 2.2));
    ctx.fillStyle = PAL.mint;
    ctx.beginPath();
    ctx.roundRect(110, 190, Math.max(40, barW), 72, 20);
    ctx.fill();
  } else {
    const nSlivers = 22;
    const sw = 1700 / nSlivers;
    for (let i = 0; i < nSlivers; i++) {
      const gap = shatterP * 16;
      const sx = 110 + i * sw + gap * 0.5;
      const w = Math.max(8, sw - gap);
      const jitter = Math.sin(au.phase * 4 + i * 0.9) * 5 * shatterP;
      ctx.fillStyle = i % 3 === 0 ? PAL.pink : i % 3 === 1 ? PAL.lilac : PAL.amber;
      ctx.beginPath();
      ctx.roundRect(sx, 190 + jitter, w, 72, 10);
      ctx.fill();
    }
  }

  // Middle Section (7.8..34.1s): Gloria Mark 2m30s -> 47s + Microsoft pings
  if (l >= 7.7) {
    const midIn = AE.expoOut(norm(l, 7.8, 9.0));
    ctx.save();
    ctx.globalAlpha = midIn;

    // Left Card: Gloria Mark Screen Focus Countdown
    drawShintaCard(ctx, 110, 310, 820, 480, {
      radius: 32,
      fill: PAL.darkCard,
      border: l >= 18.0 ? PAL.pink : PAL.lilac,
      borderW: 2.5,
    });
    drawStickerBadge(ctx, 'GLORIA MARK · SCREEN FOCUS', 155, 375, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 36,
      padX: 16,
      align: 'left',
    });

    const dropP = AE.expoOut(norm(l, 17.5, 20.5));
    const secs = Math.round(lerp(150, 47, dropP));
    const disp = secs >= 60 ? `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s` : `${secs} sec`;
    drawText(ctx, disp, 155, 535, {
      font: '900 132px Geist900',
      color: dropP > 0.5 ? PAL.pink : PAL.lightText,
      scale: 1 + au.onset * 0.025,
    });
    drawText(ctx, dropP > 0.5 ? 'Recent studies: -68% focus window' : 'Early 2000s average before switching', 155, 655, {
      font: '500 28px Geist500',
      color: PAL.lightSoft,
    });

    // Right Card: Microsoft 2-min interruptions OR Attention Residue
    if (l < 34.0) {
      const mIn = AE.expoOut(norm(l, 22.3, 23.6));
      drawShintaCard(ctx, 980, 310, 830, 480, {
        radius: 32,
        fill: PAL.darkCard,
        border: PAL.amber,
        borderW: 2.5,
        alpha: mIn,
      });
      drawStickerBadge(ctx, 'WORKPLACE TELEMETRY', 1025, 375, {
        bg: PAL.amber,
        fg: PAL.ink,
        h: 36,
        padX: 16,
        align: 'left',
        alpha: mIn,
      });
      drawText(ctx, 'EVERY 2 MIN', 1025, 495, {
        font: '900 84px Geist900',
        color: PAL.amber,
        alpha: mIn,
      });
      const pings = [
        { tag: 'MEETING PING', col: PAL.pink, t0: 25.0 },
        { tag: 'NEW EMAIL', col: PAL.lilac, t0: 26.8 },
        { tag: 'CHAT MESSAGE', col: PAL.mint, t0: 28.6 },
      ];
      for (let i = 0; i < 3; i++) {
        const pp = AE.springPop(norm(l, pings[i].t0, pings[i].t0 + 0.6));
        if (pp <= 0.01) continue;
        drawStickerBadge(ctx, pings[i].tag, 1025 + i * 255, 650, {
          bg: pings[i].col,
          fg: PAL.ink,
          h: 48,
          padX: 20,
          align: 'left',
          scale: lerp(0.8, 1, pp),
        });
      }
    } else {
      // 34.1..51.7s: Sophie Leroy — Attention Residue bleeding across tasks
      const rIn = AE.expoOut(norm(l, 34.1, 35.3));
      drawShintaCard(ctx, 980, 310, 830, 480, {
        radius: 32,
        fill: PAL.darkCard,
        border: PAL.pink,
        borderW: 2.5,
        alpha: rIn,
      });
      drawStickerBadge(ctx, 'SOPHIE LEROY · ATTENTION RESIDUE', 1025, 375, {
        bg: PAL.pink,
        fg: PAL.ink,
        h: 36,
        padX: 16,
        align: 'left',
      });

      // Task A -> Residue trail -> Task B partially occupied
      drawShintaCard(ctx, 1030, 455, 280, 165, { radius: 22, fill: PAL.lilac, border: PAL.ink, borderW: 2 });
      drawText(ctx, 'TASK A', 1170, 520, { font: '800 30px Geist800', color: PAL.ink, align: 'center' });
      drawText(ctx, 'Left unfinished', 1170, 565, { font: '600 18px Geist600', color: PAL.inkMid, align: 'center' });

      const bleedP = AE.expoOut(norm(l, 38.0, 42.0));
      drawArrow(ctx, 1320, 537, 1445, 537, bleedP, PAL.pink, 4);

      drawShintaCard(ctx, 1455, 455, 305, 165, { radius: 22, fill: PAL.darkCardAlt, border: PAL.pink, borderW: 2 });
      // Residue filling left 45% of Task B!
      ctx.save();
      ctx.fillStyle = 'rgba(255, 168, 242, 0.35)';
      ctx.beginPath();
      ctx.roundRect(1457, 457, 150 * bleedP, 161, [20, 0, 0, 20]);
      ctx.fill();
      ctx.restore();
      drawText(ctx, 'TASK B', 1608, 520, { font: '800 30px Geist800', color: PAL.lightText, align: 'center' });
      drawText(ctx, 'Split focus', 1608, 565, { font: '600 18px Geist600', color: PAL.pink, align: 'center' });

      drawText(ctx, 'You never fully arrive at the next one.', 1030, 710, {
        font: 'italic 40px SerifItalic',
        color: PAL.lightText,
        alpha: AE.expoOut(norm(l, 43.2, 44.8)),
      });
    }
    ctx.restore();
  }

  if (l >= 45.8) {
    drawEditorialLine(
      ctx,
      [
        { text: 'We run out of ' },
        { text: 'whole pieces of attention.', serif: true, color: PAL.mint },
      ],
      W * 0.5,
      890,
      norm(l, 46.0, 48.5),
      { size: 60, color: PAL.lightText, align: 'center' }
    );
  }

  endCamera(ctx);
}
