/**
 * ACT I (Scenes 01 – 04 · 0.000s -> 153.716s)
 *  - Scene 01: Opening Hook (8 AM -> 9 PM 7->11 flip + 3 Forces + Sleep Lab teaser)
 *  - Scene 02: Story Setup (4 Roles Grid -> 1-to-3 Domino -> Speed Slam -> Berlin 1927)
 *  - Scene 03: The Waiter & Zeigarnik Effect (Berlin Cafe Tickets -> Paid Wipe -> Browser Tabs)
 *  - Scene 04: 2025 Meta-Analysis Twist (Espresso Dark -> 2/3 Pull Ring -> Residue -> Plan Dock)
 */
import {
  AE,
  PAL,
  S,
  W,
  H,
  audioAt,
  beginCamera,
  clamp,
  drawArrow,
  drawChapterHeader,
  drawCheckMark,
  drawClock,
  drawEditorialLine,
  drawGeometricAsterisk,
  drawHighlighter,
  drawMaskedText,
  drawShintaCard,
  drawStickerBadge,
  drawText,
  endCamera,
  lerp,
  norm,
} from './core.mjs';

// ============================================================================
// SCENE 01 (0.000 -> 35.442s) — KINETIC HOOK
// ============================================================================
export function drawScene01(ctx, t, bg) {
  const l = t - S[1].start;
  const dur = S[1].slotEnd - S[1].start;
  const au = audioAt(t);

  // Flip from Warm Stone (#F4F4F3) -> Espresso Dark (#1C1917) cleanly at 8.9s ("So why does...")
  const flipP = AE.snapInOut(norm(l, 8.75, 9.25));
  const backToLight = AE.snapInOut(norm(l, 16.5, 17.05));
  const isDarkPhase = flipP * (1 - backToLight);

  ctx.drawImage(bg.stone, 0, 0);
  if (isDarkPhase > 0.01) {
    ctx.save();
    ctx.globalAlpha = isDarkPhase;
    ctx.drawImage(bg.dark, 0, 0);
    ctx.restore();
  }

  // Phase A: 0.0 -> 17.2s (8 AM 7 tasks -> 9 PM 11 tasks)
  const phaseAVis = 1 - AE.expoOut(norm(l, 16.55, 17.15));
  if (phaseAVis > 0.01) {
    const camScale = lerp(1.0, 1.032, norm(l, 0, 17)) + au.onset * 0.006;
    beginCamera(ctx, camScale, 0, 0);
    ctx.save();
    ctx.globalAlpha = phaseAVis;

    // Subtle Shinta geometric pinwheel behind right panel reacting to audio phase
    drawGeometricAsterisk(
      ctx,
      920,
      200,
      58,
      au.phase * 0.9,
      isDarkPhase > 0.5 ? 'rgba(255,168,242,0.18)' : 'rgba(170,148,255,0.28)',
      6,
      1
    );

    // Top-left Time Pill (8:00 AM -> 9:00 PM)
    const clockProg = AE.snapInOut(norm(l, 5.7, 7.6));
    const hourDeg = lerp(240, 270 + 360, clockProg);
    const minDeg = clockProg * 720;
    const timeStr = clockProg < 0.5 ? '8:00 AM' : '9:00 PM';
    const inkNow = isDarkPhase > 0.5 ? PAL.lightText : PAL.ink;
    const cardBg = isDarkPhase > 0.5 ? PAL.darkCard : PAL.white;
    const cardBorder = isDarkPhase > 0.5 ? PAL.pink : PAL.stoneBorder;

    drawShintaCard(ctx, 110, 108, 300, 78, {
      radius: 39,
      fill: cardBg,
      border: cardBorder,
      borderW: 2.2,
    });
    drawClock(ctx, 155, 147, 22, hourDeg, minDeg, isDarkPhase > 0.5 ? PAL.pink : PAL.ink, cardBg, isDarkPhase > 0.5 ? PAL.pink : PAL.ink);
    drawText(ctx, timeStr, 198, 148, {
      font: '600 30px Mono600',
      tracking: -0.5,
      color: isDarkPhase > 0.5 ? PAL.pink : PAL.ink,
    });

    // Left Story Copy
    if (l < 9.0) {
      drawEditorialLine(
        ctx,
        [
          { text: 'You make ' },
          { text: 'a list.', serif: true, highlight: PAL.lilac, hlProg: norm(l, 0.8, 1.5) },
        ],
        110,
        295,
        norm(l, 0.1, 0.9),
        { size: 84, color: PAL.ink }
      );

      // Oversized "7" + "things." synced to 2.2s
      const sevenPop = AE.springPop(norm(l, 2.15, 2.85));
      if (sevenPop > 0.01) {
        drawText(ctx, '7', 110, 445, {
          font: '900 138px Geist900',
          color: PAL.lilacDeep,
          scale: lerp(0.7, 1.0, sevenPop),
          alpha: clamp(sevenPop * 2),
        });
        drawMaskedText(ctx, 'things.', 212, 462, norm(l, 2.35, 3.0), {
          font: 'italic 84px SerifItalic',
          color: PAL.ink,
          tracking: -0.5,
        });
      }

      // "Clear. Simple. Doable." staggered on exact 3.5..5.6 beats
      const pills = [
        { label: 'Clear.', t0: 3.4, col: PAL.mint, rot: -0.03 },
        { label: 'Simple.', t0: 4.1, col: PAL.lilac, rot: 0.02 },
        { label: 'Doable.', t0: 4.9, col: PAL.amber, rot: -0.02 },
      ];
      let px = 110;
      for (const p of pills) {
        const pp = AE.springPop(norm(l, p.t0, p.t0 + 0.55));
        if (pp > 0.01) {
          const bw = drawStickerBadge(ctx, p.label, px, 610, {
            font: '700 28px Geist700',
            bg: p.col,
            fg: PAL.ink,
            h: 58,
            padX: 28,
            align: 'left',
            rot: p.rot,
            scale: lerp(0.8, 1.0, pp),
            alpha: clamp(pp * 2),
          });
          px += bw + 18;
        }
      }

      // 6 of 7 progress ribbon @ 6.0..8.8s
      if (l >= 5.95) {
        const p6 = AE.expoOut(norm(l, 6.0, 8.4));
        drawShintaCard(ctx, 110, 720, 620, 148, {
          radius: 26,
          fill: PAL.mintSoft,
          border: PAL.mintDeep,
          borderW: 2,
          alpha: AE.expoOut(norm(l, 5.95, 6.4)),
        });
        drawText(ctx, `${Math.round(p6 * 6)} of 7 ticked off`, 148, 768, {
          font: '800 38px Geist800',
          color: PAL.ink,
          alpha: AE.expoOut(norm(l, 5.95, 6.4)),
        });
        // Progress track
        ctx.fillStyle = 'rgba(28,25,23,0.12)';
        ctx.beginPath();
        ctx.roundRect(148, 814, 540, 18, 9);
        ctx.fill();
        ctx.fillStyle = PAL.mintDeep;
        ctx.beginPath();
        ctx.roundRect(148, 814, 540 * (p6 * (6 / 7)), 18, 9);
        ctx.fill();
      }
    } else {
      // Dark Shock Phase (8.9 -> 17.0s): "So why does the list now have 11?"
      const pop11 = AE.springPop(norm(l, 8.95, 9.75));
      drawStickerBadge(ctx, 'THE PARADOX', 110, 245, {
        bg: PAL.pink,
        fg: PAL.ink,
        h: 40,
        padX: 20,
        align: 'left',
        rot: -0.025,
        scale: lerp(0.8, 1, pop11),
      });
      drawMaskedText(ctx, 'Why does the list', 110, 336, norm(l, 9.0, 9.6), {
        font: '800 68px Geist800',
        color: PAL.lightText,
      });
      drawEditorialLine(
        ctx,
        [
          { text: 'now have ' },
          { text: '11', color: PAL.pink, font: '900 96px Geist900' },
          { text: '?', serif: true, color: PAL.amber },
        ],
        110,
        438,
        norm(l, 9.4, 10.1),
        { size: 84, color: PAL.lightText }
      );

      // 11.9s -> "You didn't waste the day. You worked."
      const workedIn = AE.expoOut(norm(l, 11.85, 12.6));
      if (workedIn > 0.01) {
        drawShintaCard(ctx, 110, 565, 680, 260, {
          radius: 28,
          fill: PAL.darkCard,
          border: PAL.darkBorder,
          borderW: 2,
          alpha: workedIn,
        });
        drawText(ctx, "You didn't waste the day.", 150, 628, {
          font: '700 34px Geist700',
          color: PAL.lightText,
          alpha: workedIn,
        });
        drawEditorialLine(
          ctx,
          [
            { text: 'You worked — and ' },
            { text: 'it grew.', serif: true, color: PAL.mint, highlight: 'rgba(158,244,131,0.18)', hlProg: norm(l, 14.0, 14.9) },
          ],
          150,
          692,
          norm(l, 12.8, 13.7),
          { size: 34, color: PAL.lightSoft, alpha: workedIn }
        );
        // Effort output meter vs Task count meter
        const eFill = AE.expoOut(norm(l, 13.0, 14.8));
        drawText(ctx, 'EFFORT SPENT', 150, 756, { font: '600 16px Mono600', color: PAL.lightMute, tracking: 0.6, alpha: workedIn });
        ctx.fillStyle = PAL.darkBorder;
        ctx.beginPath();
        ctx.roundRect(330, 748, 410, 14, 7);
        ctx.fill();
        ctx.fillStyle = PAL.mint;
        ctx.beginPath();
        ctx.roundRect(330, 748, 410 * eFill, 14, 7);
        ctx.fill();

        drawText(ctx, 'LIST LENGTH', 150, 792, { font: '600 16px Mono600', color: PAL.pink, tracking: 0.6, alpha: workedIn });
        ctx.fillStyle = PAL.darkBorder;
        ctx.beginPath();
        ctx.roundRect(330, 784, 410, 14, 7);
        ctx.fill();
        ctx.fillStyle = PAL.pink;
        ctx.beginPath();
        ctx.roundRect(330, 784, 410 * lerp(0.55, 1.0, eFill), 14, 7);
        ctx.fill();
      }
    }

    // RIGHT PANEL: Tactile Live Checklist Card (930..1810)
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

    const cIn = AE.expoOut(norm(l, 0.35, 1.15));
    const growH = AE.expoOut(norm(l, 9.0, 9.95));
    const cardX = 940;
    const cardY = lerp(125, 86, growH);
    const cardW = 870;
    const cardH = lerp(640, 908, growH);

    drawShintaCard(ctx, cardX, cardY, cardW, cardH, {
      radius: 30,
      fill: isDarkPhase > 0.5 ? PAL.darkCard : PAL.white,
      border: isDarkPhase > 0.5 ? PAL.pink : PAL.stoneBorder,
      borderW: isDarkPhase > 0.5 ? 2.5 : 2,
      offsetShadow: isDarkPhase > 0.5 ? 0 : 8,
      shadowCol: 'rgba(28,25,23,0.06)',
      alpha: cIn,
    });

    const shownNum = l < 9.0 ? 7 : Math.round(lerp(7, 11, norm(l, 9.1, 10.6)));
    drawText(ctx, "TODAY'S LIST", cardX + 44, cardY + 50, {
      font: '700 20px Mono600',
      tracking: 1.0,
      color: isDarkPhase > 0.5 ? PAL.lightMute : PAL.inkMute,
      alpha: cIn,
    });
    drawStickerBadge(ctx, `${shownNum} ITEMS`, cardX + cardW - 44, cardY + 50, {
      bg: isDarkPhase > 0.5 ? PAL.pink : PAL.lilac,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'right',
      alpha: cIn,
      scale: 1 + au.onset * 0.03,
    });

    ctx.save();
    ctx.globalAlpha = cIn;
    ctx.strokeStyle = isDarkPhase > 0.5 ? PAL.darkBorder : PAL.stoneTrack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 44, cardY + 90);
    ctx.lineTo(cardX + cardW - 44, cardY + 90);
    ctx.stroke();
    ctx.restore();

    const rStart = cardY + 132;
    const rStep = lerp(70, 66, growH);
    for (let i = 0; i < 7; i++) {
      const rIn = AE.expoOut(norm(l, 0.7 + i * 0.14, 1.35 + i * 0.14));
      if (rIn <= 0.01) continue;
      const ry = rStart + i * rStep;
      // 6 ticks synced cleanly across 6.0 -> 8.5s
      const tickP = i < 6 ? AE.expoOut(norm(l, 6.0 + i * 0.37, 6.45 + i * 0.37)) : 0;

      ctx.save();
      ctx.globalAlpha = cIn * rIn;
      drawCheckMark(ctx, cardX + 68, ry, 14, tickP, PAL.mint, PAL.ink);
      const tCol = tickP > 0.5 ? (isDarkPhase > 0.5 ? PAL.lightMute : PAL.inkMute) : inkNow;
      const tw = drawText(ctx, `${i + 1}.  ${tasks7[i]}`, cardX + 106, ry + 1, {
        font: '600 26px Geist600',
        tracking: -0.4,
        color: tCol,
        dx: (1 - rIn) * 24,
      });
      if (tickP > 0.15) {
        const sw = tw * clamp((tickP - 0.15) / 0.85);
        ctx.strokeStyle = tCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cardX + 106, ry + 1);
        ctx.lineTo(cardX + 106 + sw, ry + 1);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (l >= 9.05) {
      for (let j = 0; j < 4; j++) {
        const addP = AE.springPop(norm(l, 9.15 + j * 0.32, 9.8 + j * 0.32));
        if (addP <= 0.01) continue;
        const ry = rStart + (7 + j) * rStep;
        ctx.save();
        ctx.globalAlpha = clamp(addP);
        ctx.fillStyle = 'rgba(255, 168, 242, 0.14)';
        ctx.beginPath();
        ctx.roundRect(cardX + 36, ry - 24, cardW - 72, 48, 12);
        ctx.fill();
        drawCheckMark(ctx, cardX + 68, ry, 14, 0, PAL.pink, PAL.pink);
        drawText(ctx, `${8 + j}.  ${added4[j]}`, cardX + 106, ry + 1, {
          font: '700 26px Geist700',
          tracking: -0.4,
          color: PAL.pink,
          dx: (1 - clamp(addP)) * 32,
        });
        drawStickerBadge(ctx, '+ NEW', cardX + cardW - 54, ry, {
          font: '700 14px Geist700',
          bg: PAL.pink,
          fg: PAL.ink,
          h: 28,
          padX: 12,
          align: 'right',
        });
        ctx.restore();
      }
    }
    ctx.restore();
    endCamera(ctx);
  }

  // Phase B: 16.6 -> 35.442s ("Not a you problem -> 3 Hidden Forces -> Sleep Lab")
  if (l >= 16.6) {
    const bIn = AE.expoOut(norm(l, 16.65, 17.35));
    const camB = lerp(0.985, 1.02, norm(l, 16.6, 35.4)) + au.onset * 0.005;
    beginCamera(ctx, camB, 0, 0);
    ctx.save();
    ctx.globalAlpha = bIn;

    drawChapterHeader(ctx, '00', 'THE THESIS', l, dur, false, PAL.lilacDeep);

    drawStickerBadge(ctx, "IT'S NOT A YOU PROBLEM", W * 0.5, 138, {
      bg: PAL.mint,
      fg: PAL.ink,
      rot: -0.015,
      h: 44,
      padX: 24,
      scale: lerp(0.85, 1, AE.springPop(norm(l, 16.8, 17.5))),
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Three hidden forces ' },
        { text: 'quietly grow', serif: true, highlight: PAL.lilac, hlProg: norm(l, 20.0, 21.0) },
        { text: ' your list.' },
      ],
      W * 0.5,
      235,
      norm(l, 19.2, 20.1),
      { size: 68, color: PAL.ink, align: 'center' }
    );

    // 3 Bold Shinta Color-Blocked Pillar Cards (19.5..26.2s)
    const pillars = [
      {
        num: '01',
        title: 'OPEN LOOPS',
        sub: 'Unfinished tasks tug on attention.',
        bg: PAL.lilacSoft,
        accent: PAL.lilac,
        t0: 19.8,
      },
      {
        num: '02',
        title: 'EFFICIENCY TRAP',
        sub: 'Faster tools invite faster work.',
        bg: PAL.amberSoft,
        accent: PAL.amber,
        t0: 21.0,
      },
      {
        num: '03',
        title: 'THE LIST ITSELF',
        sub: 'A record of all you notice.',
        bg: PAL.mintSoft,
        accent: PAL.mint,
        t0: 22.8,
        strangest: true,
      },
    ];

    const sleepWipe = AE.expoOut(norm(l, 26.2, 27.0));
    const cardTop = lerp(330, 310, sleepWipe);
    const cardHeight = lerp(390, 250, sleepWipe);

    for (let i = 0; i < 3; i++) {
      const p = pillars[i];
      const enter = AE.springPop(norm(l, p.t0, p.t0 + 0.7));
      if (enter <= 0.01) continue;
      const cx = 110 + i * 576;
      const cw = 548;
      const dy = (1 - enter) * 48;

      drawShintaCard(ctx, cx, cardTop + dy, cw, cardHeight, {
        radius: 30,
        fill: p.bg,
        border: p.strangest && l >= 22.8 ? PAL.ink : PAL.stoneBorder,
        borderW: p.strangest && l >= 22.8 ? 3 : 2,
        offsetShadow: 6,
        shadowCol: PAL.ink,
        alpha: clamp(enter * 1.4),
      });

      drawStickerBadge(ctx, `FORCE ${p.num}`, cx + 36, cardTop + dy + 48, {
        bg: p.accent,
        fg: PAL.ink,
        h: 36,
        padX: 16,
        align: 'left',
      });
      if (p.strangest && sleepWipe < 0.7) {
        drawStickerBadge(ctx, 'THE STRANGEST', cx + cw - 36, cardTop + dy + 48, {
          bg: PAL.ink,
          fg: PAL.mint,
          h: 34,
          padX: 14,
          align: 'right',
          rot: 0.03,
        });
      }

      drawText(ctx, p.title, cx + 36, cardTop + dy + (sleepWipe > 0.5 ? 128 : 165), {
        font: '800 38px Geist800',
        color: PAL.ink,
        tracking: -1.0,
      });
      drawText(ctx, p.sub, cx + 36, cardTop + dy + (sleepWipe > 0.5 ? 182 : 228), {
        font: '500 24px Geist500',
        color: PAL.inkMid,
        tracking: -0.3,
      });

      if (sleepWipe < 0.4) {
        drawGeometricAsterisk(
          ctx,
          cx + cw - 68,
          cardTop + dy + cardHeight - 64,
          28,
          au.phase * (i % 2 === 0 ? 1 : -1) + i,
          p.accent,
          5,
          1 - sleepWipe * 2.5
        );
      }
    }

    // 26.2s -> Sleep Lab Preview Dock at bottom
    if (l >= 26.1) {
      const sIn = AE.expoOut(norm(l, 26.2, 27.1));
      const dockY = lerp(1090, 628, sIn);
      drawShintaCard(ctx, 110, dockY, 1700, 340, {
        radius: 32,
        fill: PAL.darkBg,
        border: PAL.lilac,
        borderW: 2.5,
      });

      drawStickerBadge(ctx, 'PAYOFF AT THE END · SLEEP LAB TEST', 165, dockY + 62, {
        bg: PAL.lilac,
        fg: PAL.ink,
        h: 38,
        padX: 18,
        align: 'left',
      });

      drawEditorialLine(
        ctx,
        [
          { text: 'One 5-minute habit before bed -> ' },
          { text: 'a much lighter list.', serif: true, color: PAL.mint },
        ],
        165,
        dockY + 150,
        norm(l, 27.0, 28.4),
        { size: 46, color: PAL.lightText }
      );

      // Clean vector sleep curve + moon badge on right
      const curveP = AE.expoOut(norm(l, 29.5, 33.0));
      drawText(ctx, 'TESTED IN A SLEEP LAB', 165, dockY + 235, {
        font: '600 22px Mono600',
        color: PAL.lightMute,
      });
      drawText(ctx, 'Make an unfinished list feel lighter tonight.', 165, dockY + 275, {
        font: '500 26px Geist500',
        color: PAL.lightSoft,
      });

      // Right mini metric pill inside dock
      drawShintaCard(ctx, 1340, dockY + 55, 410, 230, {
        radius: 24,
        fill: PAL.darkCardAlt,
        border: PAL.darkBorder,
      });
      drawText(ctx, '-9 MIN', 1545, dockY + 145, {
        font: '900 76px Geist900',
        color: PAL.mint,
        align: 'center',
        scale: lerp(0.8, 1.0, curveP),
      });
      drawText(ctx, 'FASTER TO FALL ASLEEP', 1545, dockY + 216, {
        font: '600 18px Mono600',
        color: PAL.lightSoft,
        align: 'center',
      });
    }

    ctx.restore();
    endCamera(ctx);
  }
}

// ============================================================================
// SCENE 02 (35.442 -> 60.442s) — ROLES + 1->3 DOMINO + SPEED TRAP -> BERLIN
// ============================================================================
export function drawScene02(ctx, t, bg) {
  const l = t - S[2].start;
  const dur = S[2].slotEnd - S[2].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawChapterHeader(ctx, '01', 'THE PATTERN', l, dur, false, PAL.lilacDeep);

  // Phase A (0..10.5s): 4 Beat-Synced Shinta Color Blocks -> Compress Left -> 1->3 Flow
  const compP = AE.snapInOut(norm(l, 5.2, 6.2));
  const hidePhaseA = AE.expoOut(norm(l, 10.4, 10.9));

  if (hidePhaseA < 0.99) {
    ctx.save();
    ctx.globalAlpha = 1 - hidePhaseA;

    drawEditorialLine(
      ctx,
      [
        { text: 'No matter ' },
        { text: 'who you are', serif: true, highlight: PAL.mint, hlProg: norm(l, 0.2, 1.2) },
      ],
      110,
      152,
      norm(l, 0.0, 0.7),
      { size: 64, color: PAL.ink }
    );

    const roles = [
      { label: 'Student', sub: 'Deadlines & exams', t0: 0.0, bg: PAL.lilac, num: '01' },
      { label: 'Freelancer', sub: 'Clients & invoices', t0: 0.5, bg: PAL.mint, num: '02' },
      { label: 'Small business', sub: 'Ops & hiring', t0: 1.1, bg: PAL.amber, num: '03' },
      { label: 'Household', sub: 'Everything at once', t0: 2.3, bg: PAL.pink, num: '04' },
    ];

    const gridW = lerp(1700, 740, compP);
    const cellW = (gridW - 24) * 0.5;
    const cellH = lerp(310, 260, compP);
    const startY = lerp(245, 250, compP);

    for (let i = 0; i < 4; i++) {
      const r = roles[i];
      const pop = AE.springPop(norm(l, r.t0, r.t0 + 0.55));
      if (pop <= 0.01) continue;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 110 + col * (cellW + 24);
      const y = startY + row * (cellH + 24);
      drawShintaCard(ctx, x, y, cellW, cellH, {
        radius: 28,
        fill: r.bg,
        border: PAL.ink,
        borderW: 2.5,
        offsetShadow: 6,
        shadowCol: PAL.ink,
        alpha: clamp(pop * 1.6),
      });
      drawText(ctx, r.num, x + 32, y + 48, { font: '600 20px Mono600', color: PAL.ink });
      drawText(ctx, r.label, x + 32, y + cellH - 86, {
        font: `800 ${Math.round(lerp(48, 34, compP))}px Geist800`,
        color: PAL.ink,
      });
      drawText(ctx, r.sub, x + 32, y + cellH - 38, {
        font: `500 ${Math.round(lerp(24, 18, compP))}px Geist500`,
        color: PAL.inkMid,
      });
    }

    // Right side (5.4..10.5s): "You finish 1 thing -> 3 more show up behind it"
    if (l >= 5.3) {
      const fIn = AE.expoOut(norm(l, 5.4, 6.2));
      drawShintaCard(ctx, 910, 250, 900, 544, {
        radius: 30,
        fill: PAL.white,
        border: PAL.stoneBorder,
        borderW: 2,
        alpha: fIn,
      });

      drawText(ctx, 'THE DAILY MULTIPLIER', 955, 305, {
        font: '600 18px Mono600',
        color: PAL.inkMute,
        alpha: fIn,
      });

      // Done Box
      drawShintaCard(ctx, 960, 445, 250, 140, {
        radius: 22,
        fill: PAL.mintSoft,
        border: PAL.mintDeep,
        borderW: 2.5,
        alpha: fIn,
      });
      drawCheckMark(ctx, 1005, 495, 16, norm(l, 6.2, 6.9), PAL.mint, PAL.ink);
      drawText(ctx, 'FINISH 1', 1034, 496, { font: '800 26px Geist800', color: PAL.ink, alpha: fIn });
      drawText(ctx, 'Task closed', 1005, 544, { font: '500 20px Geist500', color: PAL.mintDeep, alpha: fIn });

      // 3 Branching Arrows -> 3 Spawning Tasks
      const ys = [365, 515, 665];
      const labels = ['Follow-up task', 'Side request', 'New ripple'];
      for (let k = 0; k < 3; k++) {
        const aProg = norm(l, 7.2 + k * 0.35, 8.1 + k * 0.35);
        drawArrow(ctx, 1228, 515, 1345, ys[k], aProg, PAL.plum, 3.2);
        const bPop = AE.springPop(norm(l, 7.5 + k * 0.35, 8.3 + k * 0.35));
        if (bPop > 0.01) {
          drawShintaCard(ctx, 1365, ys[k] - 54, 400, 108, {
            radius: 20,
            fill: PAL.pinkSoft,
            border: PAL.plum,
            borderW: 2,
            alpha: clamp(bPop * 1.5),
          });
          drawText(ctx, `+${k + 1}  ${labels[k]}`, 1396, ys[k], {
            font: '700 26px Geist700',
            color: PAL.ink,
            alpha: clamp(bPop * 1.5),
          });
        }
      }
    }
    ctx.restore();
  }

  // Phase B (10.7..18.0s): "Most advice says: get faster, get organized, get a better app. But what if speed is part of the problem?"
  if (l >= 10.6 && l < 18.6) {
    const bOut = 1 - AE.expoOut(norm(l, 17.8, 18.5));
    ctx.save();
    ctx.globalAlpha = bOut;

    drawText(ctx, 'MOST ADVICE SAYS:', 110, 185, {
      font: '600 22px Mono600',
      color: PAL.inkMute,
      alpha: AE.expoOut(norm(l, 10.7, 11.4)),
    });

    const advices = [
      { text: 'GET FASTER', t0: 12.1, bg: PAL.amber, y: 295 },
      { text: 'GET ORGANIZED', t0: 12.95, bg: PAL.lilac, y: 425 },
      { text: 'GET A BETTER APP', t0: 13.85, bg: PAL.pink, y: 555 },
    ];
    for (let i = 0; i < 3; i++) {
      const a = advices[i];
      const pop = AE.springPop(norm(l, a.t0, a.t0 + 0.5));
      if (pop <= 0.01) continue;
      const cross = AE.expoOut(norm(l, 15.2 + i * 0.14, 15.8 + i * 0.14));
      drawStickerBadge(ctx, a.text, 110, a.y, {
        font: '800 56px Geist800',
        bg: a.bg,
        fg: PAL.ink,
        h: 98,
        padX: 42,
        align: 'left',
        rot: (i % 2 === 0 ? -1 : 1) * 0.02,
        scale: lerp(0.82, 1.0, pop),
        alpha: lerp(1, 0.35, cross),
      });
      if (cross > 0.01) {
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(100, a.y);
        ctx.lineTo(100 + 680 * cross, a.y);
        ctx.stroke();
      }
    }

    // Right Flip Question at 15.3s
    if (l >= 15.2) {
      const qIn = AE.expoOut(norm(l, 15.25, 16.0));
      drawShintaCard(ctx, 880, 220, 930, 560, {
        radius: 34,
        fill: PAL.darkBg,
        border: PAL.amber,
        borderW: 3,
        alpha: qIn,
      });
      drawEditorialLine(
        ctx,
        [{ text: 'But what if ' }, { text: 'speed', serif: true, color: PAL.amber }],
        945,
        395,
        norm(l, 15.35, 16.1),
        { size: 78, color: PAL.lightText }
      );
      drawMaskedText(ctx, 'is part of the', 945, 495, norm(l, 15.65, 16.4), {
        font: '800 72px Geist800',
        color: PAL.lightText,
      });
      drawEditorialLine(
        ctx,
        [{ text: 'problem?', serif: true, color: PAL.pink, highlight: 'rgba(255,168,242,0.18)', hlProg: norm(l, 16.3, 17.1) }],
        945,
        598,
        norm(l, 16.0, 16.8),
        { size: 96, color: PAL.pink }
      );
    }
    ctx.restore();
  }

  // Phase C (18.1..25.0s): "Let's start inside your head — In a cafe in Berlin, about 100 years ago..."
  if (l >= 18.0) {
    const cIn = AE.expoOut(norm(l, 18.1, 18.9));
    ctx.save();
    ctx.globalAlpha = cIn;

    drawShintaCard(ctx, 110, 150, 1700, 790, {
      radius: 36,
      fill: PAL.amberSoft,
      border: PAL.ink,
      borderW: 3,
      offsetShadow: 10,
      shadowCol: PAL.ink,
    });

    drawStickerBadge(ctx, 'ORIGIN STORY · ~1927', 180, 235, {
      bg: PAL.ink,
      fg: PAL.amber,
      h: 42,
      padX: 22,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [{ text: 'Inside ' }, { text: 'your head', serif: true, highlight: PAL.lilac, hlProg: norm(l, 19.2, 20.4) }],
      180,
      365,
      norm(l, 18.4, 19.4),
      { size: 88, color: PAL.ink }
    );

    drawEditorialLine(
      ctx,
      [
        { text: 'A café in ' },
        { text: 'Berlin,', serif: true, color: PAL.plum },
        { text: ' 100 years ago.' },
      ],
      180,
      485,
      norm(l, 21.1, 22.4),
      { size: 74, color: PAL.ink }
    );

    // Animated minimalist vector espresso cup + saucer on right of banner
    const cupX = 1480;
    const cupY = 560;
    const cupPop = AE.springPop(norm(l, 21.0, 22.0));
    ctx.save();
    ctx.translate(cupX, cupY);
    ctx.scale(cupPop, cupPop);
    // Saucer
    ctx.fillStyle = PAL.white;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 95, 160, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cup body
    ctx.fillStyle = PAL.white;
    ctx.beginPath();
    ctx.roundRect(-105, -50, 210, 145, [16, 16, 85, 85]);
    ctx.fill();
    ctx.stroke();
    // Handle
    ctx.beginPath();
    ctx.arc(110, 12, 36, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    // Coffee surface
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.ellipse(0, -50, 98, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Steam wisps driven by audio phase
    for (let s = 0; s < 3; s++) {
      const sx = -42 + s * 42;
      const sway = Math.sin(au.phase * 2.5 + s * 1.4) * 12;
      ctx.strokeStyle = PAL.plum;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, -85);
      ctx.quadraticCurveTo(sx + sway, -135, sx - sway * 0.6, -185);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 03 (60.442 -> 101.550s) — BERLIN WAITER & BROWSER TABS
// ============================================================================
export function drawScene03(ctx, t, bg) {
  const l = t - S[3].start;
  const dur = S[3].slotEnd - S[3].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.03, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawChapterHeader(ctx, '02', 'FORCE 01 · THE BERLIN WAITER', l, dur, false, PAL.lilacDeep);

  // Part 1 (0..14.1s): Kurt Lewin & The Waiter — Order slips remembered -> Paid -> Gone!
  const p1Out = 1 - AE.expoOut(norm(l, 13.8, 14.3));
  if (p1Out > 0.01) {
    ctx.save();
    ctx.globalAlpha = p1Out;

    drawEditorialLine(
      ctx,
      [{ text: 'Psychologist ' }, { text: 'Kurt Lewin', serif: true, highlight: PAL.amber, hlProg: norm(l, 0.8, 2.0) }],
      110,
      165,
      norm(l, 0.1, 0.9),
      { size: 62, color: PAL.ink }
    );
    drawText(ctx, 'watched a Berlin waiter hold massive orders in his head.', 110, 232, {
      font: '500 32px Geist500',
      color: PAL.inkMid,
      alpha: AE.expoOut(norm(l, 1.8, 2.8)),
    });

    // 4 Floating Order Slips (active until 9.4s, then PAID stamp + fade!)
    const orders = [
      { tbl: 'TABLE 02', item: '2× Schnitzel, Rye, Pilsner', col: PAL.lilacSoft },
      { tbl: 'TABLE 05', item: 'Goulash, Strudel, Black Coffee', col: PAL.amberSoft },
      { tbl: 'TABLE 07', item: '4× Pretzel, Roast Duck, Tea', col: PAL.mintSoft },
      { tbl: 'TABLE 09', item: 'Sauerbraten, Tart, Espresso', col: PAL.pinkSoft },
    ];
    const paidP = AE.springPop(norm(l, 9.4, 10.2));
    const goneP = AE.expoOut(norm(l, 10.9, 12.6));

    for (let i = 0; i < 4; i++) {
      const o = orders[i];
      const oIn = AE.springPop(norm(l, 3.8 + i * 0.45, 4.5 + i * 0.45));
      if (oIn <= 0.01) continue;
      const x = 110 + i * 432;
      const floatY = Math.sin(au.phase * 1.4 + i) * 6 * (1 - goneP);
      const y = 320 + floatY + goneP * 40;
      const slipAlpha = clamp(oIn * 1.5) * (1 - goneP * 0.86);

      drawShintaCard(ctx, x, y, 404, 480, {
        radius: 26,
        fill: o.col,
        border: PAL.ink,
        borderW: 2.5,
        offsetShadow: 6,
        shadowCol: PAL.ink,
        alpha: slipAlpha,
      });

      drawStickerBadge(ctx, o.tbl, x + 28, y + 48, {
        bg: PAL.ink,
        fg: PAL.white,
        h: 34,
        padX: 14,
        align: 'left',
        alpha: slipAlpha,
      });
      drawText(ctx, o.item, x + 28, y + 140, {
        font: '700 24px Geist700',
        color: PAL.ink,
        alpha: slipAlpha,
      });
      // Clean receipt lines
      ctx.save();
      ctx.globalAlpha = slipAlpha * 0.35;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2;
      for (let ln = 0; ln < 4; ln++) {
        ctx.beginPath();
        ctx.moveTo(x + 28, y + 215 + ln * 42);
        ctx.lineTo(x + 370 - (ln % 2) * 50, y + 215 + ln * 42);
        ctx.stroke();
      }
      ctx.restore();

      // PAID stamp @ 9.4s
      if (paidP > 0.01) {
        drawStickerBadge(ctx, 'BILL PAID · GONE', x + 202, y + 365, {
          font: '800 26px Geist800',
          bg: PAL.mint,
          fg: PAL.ink,
          border: PAL.ink,
          h: 58,
          padX: 22,
          rot: -0.08,
          scale: lerp(1.35, 1.0, paidP),
          alpha: clamp(paidP * 1.6),
        });
      }
    }

    if (l >= 10.6) {
      drawText(ctx, "Once the bill was paid — he couldn't recall a thing.", W * 0.5, 905, {
        font: 'italic 46px SerifItalic',
        color: PAL.ink,
        align: 'center',
        alpha: AE.expoOut(norm(l, 10.6, 11.4)),
      });
    }
    ctx.restore();
  }

  // Part 2 (14.1..29.8s): Bluma Zeigarnik's Experiment
  if (l >= 14.0 && l < 30.2) {
    const p2In = AE.expoOut(norm(l, 14.1, 14.8));
    const p2Out = 1 - AE.expoOut(norm(l, 29.4, 30.1));
    ctx.save();
    ctx.globalAlpha = p2In * p2Out;

    drawEditorialLine(
      ctx,
      [
        { text: 'Student ' },
        { text: 'Bluma Zeigarnik', serif: true, highlight: PAL.lilac, hlProg: norm(l, 15.0, 16.4) },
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

    // Interactive Dual Track Experiment Visual
    const bar1P = AE.expoOut(norm(l, 19.6, 22.0));
    const bar2P = AE.expoOut(norm(l, 23.0, 25.6));

    // Track A: Finished
    drawShintaCard(ctx, 110, 325, 1700, 210, {
      radius: 28,
      fill: PAL.white,
      border: PAL.stoneBorder,
      borderW: 2,
    });
    drawText(ctx, 'COMPLETED TASKS', 165, 385, { font: '700 24px Mono600', color: PAL.inkMute });
    drawText(ctx, 'Quietly forgotten', 165, 430, { font: '600 30px Geist600', color: PAL.inkMid });
    ctx.fillStyle = PAL.stoneTrack;
    ctx.beginPath();
    ctx.roundRect(560, 398, 1180, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#A8A29E';
    ctx.beginPath();
    ctx.roundRect(560, 398, 420 * bar1P, 44, 22);
    ctx.fill();

    // Track B: Interrupted (Active Lilac Pulse)
    drawShintaCard(ctx, 110, 575, 1700, 240, {
      radius: 28,
      fill: PAL.lilacSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawStickerBadge(ctx, 'ZEIGARNIK EFFECT', 165, 635, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
    });
    drawText(ctx, 'STOPPED HALFWAY', 165, 695, { font: '800 36px Geist800', color: PAL.ink });
    drawText(ctx, 'Stayed active in memory', 165, 742, { font: '500 24px Geist500', color: PAL.lilacDeep });

    ctx.fillStyle = 'rgba(28,25,23,0.12)';
    ctx.beginPath();
    ctx.roundRect(560, 665, 1180, 54, 27);
    ctx.fill();
    const activeW = 1040 * bar2P + Math.sin(au.phase * 4) * 8 * bar2P;
    ctx.fillStyle = PAL.lilacDeep;
    ctx.beginPath();
    ctx.roundRect(560, 665, Math.max(54, activeW), 54, 27);
    ctx.fill();

    ctx.restore();
  }

  // Part 3 (29.8..41.1s): "An unfinished task stays open in your mind like a browser tab you can't close."
  if (l >= 29.7) {
    const bIn = AE.expoOut(norm(l, 29.8, 30.6));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawShintaCard(ctx, 110, 165, 1700, 760, {
      radius: 32,
      fill: PAL.white,
      border: PAL.ink,
      borderW: 3,
      offsetShadow: 10,
      shadowCol: PAL.ink,
    });

    // Browser Top Tab Strip
    ctx.fillStyle = PAL.stoneSoft;
    ctx.beginPath();
    ctx.roundRect(112, 167, 1696, 86, [30, 30, 0, 0]);
    ctx.fill();

    const tabs = ['Reply email', 'Fix bug', 'Dentist', 'Report', 'Groceries', 'UNFINISHED'];
    for (let i = 0; i < 6; i++) {
      const tPop = AE.springPop(norm(l, 30.2 + i * 0.25, 30.8 + i * 0.25));
      if (tPop <= 0.01) continue;
      const isFocus = i === 5;
      const tx = 148 + i * 272;
      const vib = isFocus ? Math.sin(au.phase * 9) * 2.5 : 0;
      drawShintaCard(ctx, tx + vib, 184, 256, 68, {
        radius: 16,
        fill: isFocus ? PAL.pink : PAL.white,
        border: isFocus ? PAL.ink : PAL.stoneBorder,
        borderW: isFocus ? 2.5 : 1.5,
      });
      drawText(ctx, tabs[i], tx + 24 + vib, 218, {
        font: isFocus ? '800 19px Geist800' : '600 18px Geist600',
        color: PAL.ink,
      });
      // Disabled 'X' close button on last tab
      drawText(ctx, '×', tx + 226 + vib, 217, {
        font: '700 24px Geist700',
        color: isFocus ? PAL.plum : PAL.inkMute,
      });
    }

    drawEditorialLine(
      ctx,
      [
        { text: 'Like an ' },
        { text: 'open browser tab', serif: true, highlight: PAL.pink, hlProg: norm(l, 33.0, 34.4) },
      ],
      W * 0.5,
      470,
      norm(l, 31.8, 32.8),
      { size: 84, color: PAL.ink, align: 'center' }
    );
    drawMaskedText(ctx, "you can't close.", W * 0.5, 575, norm(l, 34.0, 35.0), {
      font: '800 84px Geist800',
      color: PAL.ink,
      align: 'center',
    });

    if (l >= 36.2) {
      drawStickerBadge(ctx, "HERE'S THE PART MOST PEOPLE SKIP →", W * 0.5, 735, {
        bg: PAL.ink,
        fg: PAL.mint,
        h: 60,
        padX: 34,
        font: '700 26px Geist700',
        scale: lerp(0.85, 1, AE.springPop(norm(l, 36.2, 36.9))),
      });
    }
    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 04 (101.550 -> 153.716s) — 2025 META-ANALYSIS TWIST (ESPRESSO DARK)
// ============================================================================
export function drawScene04(ctx, t, bg) {
  const l = t - S[4].start;
  const dur = S[4].slotEnd - S[4].start;
  const au = audioAt(t);

  ctx.drawImage(bg.dark, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.032, norm(l, 0, dur)) + au.onset * 0.006, 0, 0);
  drawChapterHeader(ctx, '03', '2025 META-ANALYSIS · THE TWIST', l, dur, true, PAL.pink);

  // Beat 1 (0..11.4s): "In 2025, two researchers... And the memory part? Mostly didn't."
  const b1Out = 1 - AE.expoOut(norm(l, 11.2, 11.8));
  if (b1Out > 0.01) {
    ctx.save();
    ctx.globalAlpha = b1Out;

    // Giant 2025 Editorial Watermark
    drawText(ctx, '2025', 1420, 440, {
      font: '900 320px Geist900',
      color: 'rgba(170, 148, 255, 0.09)',
      align: 'center',
      tracking: -10,
    });

    drawStickerBadge(ctx, 'DECADES OF STUDIES TESTED', 110, 175, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 40,
      padX: 20,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [{ text: 'Does better memory ' }, { text: 'actually hold up?', serif: true, color: PAL.lilac }],
      110,
      280,
      norm(l, 1.8, 3.2),
      { size: 68, color: PAL.lightText }
    );

    // Memory bar drops and cracks cleanly at 9.1s ("Mostly didn't.")
    const dropP = AE.expoOut(norm(l, 9.1, 10.1));
    drawShintaCard(ctx, 110, 395, 1100, 190, {
      radius: 26,
      fill: PAL.darkCard,
      border: dropP > 0.3 ? PAL.pink : PAL.darkBorder,
      borderW: 2,
    });
    drawText(ctx, 'MEMORY ADVANTAGE CLAIM', 155, 448, { font: '600 20px Mono600', color: PAL.lightMute });
    ctx.fillStyle = PAL.darkBorder;
    ctx.beginPath();
    ctx.roundRect(155, 495, 760, 28, 14);
    ctx.fill();
    ctx.fillStyle = dropP > 0.3 ? PAL.inkMute : PAL.lilac;
    ctx.beginPath();
    ctx.roundRect(155, 495, lerp(680, 140, dropP), 28, 14);
    ctx.fill();

    if (l >= 8.9) {
      drawStickerBadge(ctx, 'MOSTLY DIDN’T', 960, 508, {
        bg: PAL.pink,
        fg: PAL.ink,
        h: 48,
        padX: 24,
        rot: -0.04,
        scale: lerp(0.75, 1, AE.springPop(norm(l, 9.1, 9.7))),
      });
    }

    if (l >= 10.2) {
      drawEditorialLine(
        ctx,
        [{ text: 'But ' }, { text: 'something else', serif: true, color: PAL.mint }, { text: ' did.' }],
        110,
        705,
        norm(l, 10.25, 11.0),
        { size: 78, color: PAL.lightText }
      );
    }
    ctx.restore();
  }

  // Beat 2 (11.5..37.8s): 2/3 Pull Ring ("an itch to close the loop") + Focus Cost
  if (l >= 11.4 && l < 38.2) {
    const b2In = AE.expoOut(norm(l, 11.45, 12.2));
    const b2Out = 1 - AE.expoOut(norm(l, 37.5, 38.2));
    ctx.save();
    ctx.globalAlpha = b2In * b2Out;

    // Left: Big 2/3 (67%) Open-Loop Ring Gauge
    const ringCX = 430;
    const ringCY = 520;
    const ringR = 235;
    const arcP = AE.expoOut(norm(l, 12.2, 18.0));

    ctx.strokeStyle = PAL.darkBorder;
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // 2/3 arc in Pink + pulsing gap
    ctx.strokeStyle = PAL.pink;
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * 0.67 * arcP);
    ctx.stroke();

    drawText(ctx, `${Math.round(67 * arcP)}%`, ringCX, ringCY - 16, {
      font: '900 108px Geist900',
      color: PAL.lightText,
      align: 'center',
      scale: 1 + au.onset * 0.03,
    });
    drawText(ctx, 'RETURNED TO FINISH', ringCX, ringCY + 66, {
      font: '600 19px Mono600',
      color: PAL.pink,
      align: 'center',
    });

    // Right Editorial Explanation
    drawStickerBadge(ctx, 'THE REAL MECHANISM', 790, 215, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 40,
      padX: 20,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Not better memory — ' },
        { text: 'a pull.', serif: true, color: PAL.pink },
      ],
      790,
      320,
      norm(l, 21.5, 23.0),
      { size: 68, color: PAL.lightText }
    );
    drawMaskedText(ctx, 'An itch to close the loop.', 790, 410, norm(l, 23.2, 24.8), {
      font: '800 58px Geist800',
      color: PAL.amber,
    });

    // 27.3..37.8s: Intrusive thought pings dragging focus bar down
    if (l >= 27.0) {
      const fCostIn = AE.expoOut(norm(l, 27.2, 28.4));
      drawShintaCard(ctx, 790, 515, 1020, 315, {
        radius: 28,
        fill: PAL.darkCard,
        border: PAL.darkBorder,
        borderW: 2,
        alpha: fCostIn,
      });

      drawText(ctx, 'CURRENT TASK FOCUS QUALITY', 835, 575, {
        font: '600 20px Mono600',
        color: PAL.lightMute,
        alpha: fCostIn,
      });

      const drag = AE.expoOut(norm(l, 33.5, 36.5));
      ctx.fillStyle = PAL.darkBorder;
      ctx.beginPath();
      ctx.roundRect(835, 620, 920, 36, 18);
      ctx.fill();
      ctx.fillStyle = drag > 0.4 ? PAL.amber : PAL.mint;
      ctx.beginPath();
      ctx.roundRect(835, 620, lerp(860, 470, drag), 36, 18);
      ctx.fill();

      // Popping unfinished goal reminders bumping attention
      const pops = ['Unfinished goal!', 'Open task...', 'Still pending'];
      for (let i = 0; i < 3; i++) {
        const pp = AE.springPop(norm(l, 28.5 + i * 1.4, 29.3 + i * 1.4));
        if (pp <= 0.01) continue;
        drawStickerBadge(ctx, pops[i], 835 + i * 285, 730 + Math.sin(au.phase * 4 + i) * 6, {
          bg: PAL.pink,
          fg: PAL.ink,
          h: 46,
          padX: 20,
          align: 'left',
          rot: (i - 1) * 0.03,
          scale: lerp(0.75, 1, pp),
        });
      }
    }
    ctx.restore();
  }

  // Beat 3 (37.8..52.1s): "When people made a specific plan — deciding WHEN and HOW — those thoughts faded."
  if (l >= 37.7) {
    const b3In = AE.expoOut(norm(l, 37.8, 38.7));
    ctx.save();
    ctx.globalAlpha = b3In;

    drawStickerBadge(ctx, 'THE RELEASE VALVE', 110, 175, {
      bg: PAL.mint,
      fg: PAL.ink,
      h: 42,
      padX: 22,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Make a ' },
        { text: 'specific plan.', serif: true, color: PAL.mint, highlight: 'rgba(158,244,131,0.16)', hlProg: norm(l, 38.5, 40.0) },
      ],
      110,
      275,
      norm(l, 37.9, 39.0),
      { size: 80, color: PAL.lightText }
    );

    // WHEN + HOW Plan Dock snapping the open loop closed
    const dockSnap = AE.springPop(norm(l, 39.8, 41.2));
    drawShintaCard(ctx, 110, 385, 1020, 370, {
      radius: 32,
      fill: PAL.darkCard,
      border: PAL.mint,
      borderW: 2.5,
      alpha: clamp(dockSnap * 1.4),
    });

    drawText(ctx, 'WHEN', 165, 455, { font: '600 22px Mono600', color: PAL.mint });
    drawText(ctx, 'Tomorrow · 09:00 AM', 330, 455, { font: '700 38px Geist700', color: PAL.lightText });

    ctx.strokeStyle = PAL.darkBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(165, 515);
    ctx.lineTo(1070, 515);
    ctx.stroke();

    drawText(ctx, 'HOW', 165, 580, { font: '600 22px Mono600', color: PAL.lilac });
    drawText(ctx, 'Draft first two pages at desk', 330, 580, { font: '700 34px Geist700', color: PAL.lightText });

    drawStickerBadge(ctx, 'INTRUSIVE THOUGHTS: QUIETED', 165, 680, {
      bg: PAL.mint,
      fg: PAL.ink,
      h: 48,
      padX: 24,
      align: 'left',
      scale: lerp(0.85, 1, AE.springPop(norm(l, 42.5, 43.5))),
    });

    // Right Loop Closure Ring snapping shut!
    const closeP = AE.expoOut(norm(l, 44.5, 48.5));
    const rCX = 1480;
    const rCY = 570;
    ctx.strokeStyle = PAL.darkBorder;
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(rCX, rCY, 190, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = closeP > 0.85 ? PAL.mint : PAL.lilac;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(rCX, rCY, 190, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * lerp(0.67, 1.0, closeP));
    ctx.stroke();

    drawCheckMark(ctx, rCX, rCY - 20, 44, norm(l, 46.5, 48.2), PAL.mint, PAL.ink);
    drawText(ctx, 'DECIDED', rCX, rCY + 65, {
      font: '700 28px Mono600',
      color: PAL.mint,
      align: 'center',
      alpha: norm(l, 46.8, 48.2),
    });

    if (l >= 49.0) {
      drawText(ctx, "Keep that in mind — we'll need it later.", 110, 860, {
        font: 'italic 44px SerifItalic',
        color: PAL.amber,
        alpha: AE.expoOut(norm(l, 49.0, 50.0)),
      });
    }
    ctx.restore();
  }

  endCamera(ctx);
}
