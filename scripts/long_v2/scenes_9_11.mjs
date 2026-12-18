/**
 * ACT III (Scenes 09 – 11 · 330.216s -> 465.000s)
 *  - Scene 09: Climax Force #03 (Noticing Vessel -> Finite Time -> 4,000 Weeks -> Choosing)
 *  - Scene 10: A Different Way (4 Habits + Teresa Amabile + Urgency + 3x Email + Sleep Lab 9m Faster)
 *  - Scene 11: Serene Editorial Finale (Calm 11 Constellation + Closing Question)
 */
import {
  AE,
  PAL,
  S,
  W,
  audioAt,
  beginCamera,
  clamp,
  drawChapterHeader,
  drawCheckMark,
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
// SCENE 09 (330.216 -> 376.950s) — CLIMAX: FORCE #03 & 4,000 WEEKS
// ============================================================================
export function drawScene09(ctx, t, bg) {
  const l = t - S[9].start;
  const dur = S[9].slotEnd - S[9].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.032, norm(l, 0, dur)) + au.onset * 0.005, 0, 0);
  drawChapterHeader(ctx, '08', 'FORCE 03 · THE LIST ITSELF', l, dur, false, PAL.lilacDeep);

  // Beat 1 (0..28.8s): Container Myth vs Noticing Archive ("Noticing never ends. Your time does.")
  if (l < 29.2) {
    const out1 = 1 - AE.expoOut(norm(l, 28.5, 29.1));
    ctx.save();
    ctx.globalAlpha = out1;

    drawStickerBadge(ctx, 'THE THIRD FORCE', 110, 155, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 40,
      padX: 20,
      align: 'left',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Not a container — a record of ' },
        { text: 'what you noticed.', serif: true, highlight: PAL.lilac, hlProg: norm(l, 14.5, 16.5) },
      ],
      110,
      250,
      norm(l, 0.5, 2.5),
      { size: 62, color: PAL.ink }
    );

    // Floating Noticed Items sliding continuously into expanding archive
    const items = [
      { label: 'Fix shelf', col: PAL.amberSoft, t0: 15.2 },
      { label: 'Take a course', col: PAL.lilacSoft, t0: 16.8 },
      { label: 'Call a friend back', col: PAL.mintSoft, t0: 18.4 },
      { label: 'Side idea', col: PAL.pinkSoft, t0: 21.8 },
    ];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const pop = AE.springPop(norm(l, it.t0, it.t0 + 0.7));
      if (pop <= 0.01) continue;
      const sx = 110 + i * 432;
      drawShintaCard(ctx, sx, 355 + Math.sin(au.phase * 1.5 + i) * 6, 404, 150, {
        radius: 26,
        fill: it.col,
        border: PAL.ink,
        borderW: 2.5,
        offsetShadow: 6,
        shadowCol: PAL.ink,
        alpha: clamp(pop * 1.5),
      });
      drawText(ctx, `+ ${it.label}`, sx + 32, 430, { font: '700 28px Geist700', color: PAL.ink });
    }

    // 25.8..28.5s Dramatic Split Contrast
    if (l >= 25.5) {
      const nIn = AE.expoOut(norm(l, 25.6, 26.5));
      drawShintaCard(ctx, 110, 585, 825, 250, {
        radius: 30,
        fill: PAL.lilac,
        border: PAL.ink,
        borderW: 3,
        alpha: nIn,
      });
      drawText(ctx, 'Noticing never ends.', 522, 710, {
        font: '800 48px Geist800',
        color: PAL.ink,
        align: 'center',
      });
    }
    if (l >= 27.3) {
      const tIn = AE.expoOut(norm(l, 27.4, 28.2));
      drawShintaCard(ctx, 985, 585, 825, 250, {
        radius: 30,
        fill: PAL.darkBg,
        border: PAL.pink,
        borderW: 3,
        alpha: tIn,
      });
      drawText(ctx, 'Your time does.', 1397, 710, {
        font: 'italic 64px SerifItalic',
        color: PAL.pink,
        align: 'center',
      });
    }
    ctx.restore();
  }

  // Beat 2 (28.9..46.8s): 4,000 Weeks Mosaic + Climax "It's choosing."
  if (l >= 28.8) {
    const bIn = AE.expoOut(norm(l, 28.9, 29.8));
    ctx.save();
    ctx.globalAlpha = bIn;

    const fadeMosaic = 1 - AE.expoOut(norm(l, 40.8, 42.2)) * 0.85;
    ctx.save();
    ctx.globalAlpha *= fadeMosaic;
    drawEditorialLine(
      ctx,
      [
        { text: 'Live to 80 — roughly ' },
        { text: '4,000 weeks.', serif: true, highlight: PAL.amber, hlProg: norm(l, 30.8, 32.5) },
      ],
      W * 0.5,
      165,
      norm(l, 29.0, 30.2),
      { size: 68, color: PAL.ink, align: 'center' }
    );

    const gridScale = lerp(0.95, 0.88, norm(l, 29.0, 41.0));
    const gw = bg.weeks.width * gridScale;
    const gh = bg.weeks.height * gridScale;
    ctx.drawImage(bg.weeks, (W - gw) * 0.5, 260, gw, gh);

    drawText(ctx, 'The list was never going to hit zero.', W * 0.5, 855, {
      font: '700 38px Geist700',
      color: PAL.ink,
      align: 'center',
      alpha: AE.expoOut(norm(l, 32.9, 34.5)),
    });
    ctx.restore();

    // Climax Overlay (41.2..46.7s)
    if (l >= 41.0) {
      const cIn = AE.expoOut(norm(l, 41.2, 42.5));
      drawMaskedText(ctx, "The real skill isn't finishing.", W * 0.5, 420, norm(l, 41.2, 42.8), {
        font: '700 62px Geist700',
        color: PAL.inkMute,
        align: 'center',
        alpha: cIn,
      });

      if (l >= 44.1) {
        const chPop = AE.springPop(norm(l, 44.3, 45.4));
        drawEditorialLine(
          ctx,
          [{ text: "It's " }, { text: 'choosing.', serif: true, highlight: PAL.mint, hlProg: norm(l, 44.4, 45.6) }],
          W * 0.5,
          565,
          norm(l, 44.2, 45.2),
          { size: 124, color: PAL.ink, align: 'center', alpha: clamp(chPop * 1.4) }
        );
      }
    }
    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 10 (376.950 -> 442.555s) — A DIFFERENT WAY (4 HABITS + SLEEP LAB)
// ============================================================================
export function drawScene10(ctx, t, bg) {
  const l = t - S[10].start;
  const dur = S[10].slotEnd - S[10].start;
  const au = audioAt(t);

  const isSleep = l >= 41.0;
  const sleepFade = AE.snapInOut(norm(l, 41.0, 42.2));
  ctx.drawImage(bg.stone, 0, 0);
  if (sleepFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = sleepFade;
    ctx.drawImage(bg.dark, 0, 0);
    ctx.restore();
  }

  beginCamera(ctx, lerp(1.0, 1.028, norm(l, 0, dur)) + au.onset * 0.004, 0, 0);
  drawChapterHeader(ctx, '09', 'A DIFFERENT WAY · 4 HABITS', l, dur, isSleep, PAL.mint);

  // Top 4-Habit Stepper Rail
  const activeStep = l < 22.8 ? 0 : l < 33.7 ? 1 : l < 41.0 ? 2 : 3;
  const habits = ['01 ONE THING', '02 URGENCY', '03 ATTENTION', '04 SLEEP LAB'];
  for (let i = 0; i < 4; i++) {
    const active = i === activeStep;
    const x = 110 + i * 432;
    drawShintaCard(ctx, x, 118, 404, 58, {
      radius: 29,
      fill: active ? PAL.mint : isSleep ? PAL.darkCard : PAL.white,
      border: active ? PAL.ink : isSleep ? PAL.darkBorder : PAL.stoneBorder,
      borderW: active ? 2.5 : 1.5,
    });
    drawText(ctx, habits[i], x + 202, 147, {
      font: '700 20px Mono600',
      color: active ? PAL.ink : isSleep ? PAL.lightMute : PAL.inkMute,
      align: 'center',
    });
  }

  // HABIT 01 (0..22.8s): Teresa Amabile 12,000 Work Diaries -> Progress on ONE thing
  if (l < 23.1) {
    const out = 1 - AE.expoOut(norm(l, 22.5, 23.0));
    ctx.save();
    ctx.globalAlpha = out;

    drawEditorialLine(
      ctx,
      [{ text: '1. Pick ' }, { text: 'a single thing', serif: true, highlight: PAL.mint, hlProg: norm(l, 4.5, 6.2) }, { text: ' that matters.' }],
      110,
      255,
      norm(l, 3.8, 5.2),
      { size: 64, color: PAL.ink }
    );

    drawShintaCard(ctx, 110, 345, 810, 540, {
      radius: 32,
      fill: PAL.white,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawStickerBadge(ctx, 'TERESA AMABILE · 12,000 DIARIES', 155, 410, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 38,
      padX: 18,
      align: 'left',
    });
    drawText(ctx, '12,000', 155, 535, { font: '900 112px Geist900', color: PAL.lilacDeep });
    drawText(ctx, 'Daily work diaries analyzed', 155, 635, { font: '600 32px Geist600', color: PAL.ink });
    drawText(ctx, '#1 lift to mood & motivation:', 155, 725, { font: '500 26px Geist500', color: PAL.inkMid });
    drawText(ctx, 'Meaningful progress — not empty lists.', 155, 775, { font: '800 30px Geist800', color: PAL.mintDeep });

    // Right Focus Card
    drawShintaCard(ctx, 960, 345, 850, 540, {
      radius: 32,
      fill: PAL.mintSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawText(ctx, 'TODAY’S ANCHOR', 1015, 415, { font: '700 22px Mono600', color: PAL.mintDeep });
    const prog1 = AE.expoOut(norm(l, 12.6, 18.5));
    drawCheckMark(ctx, 1055, 540, 34, prog1, PAL.mint, PAL.ink);
    drawText(ctx, 'One Meaningful Task', 1115, 540, { font: '800 42px Geist800', color: PAL.ink });
    ctx.fillStyle = 'rgba(28,25,23,0.12)';
    ctx.beginPath();
    ctx.roundRect(1015, 650, 740, 44, 22);
    ctx.fill();
    ctx.fillStyle = PAL.mintDeep;
    ctx.beginPath();
    ctx.roundRect(1015, 650, 740 * prog1, 44, 22);
    ctx.fill();

    ctx.restore();
  }

  // HABIT 02 (22.8..33.7s): Be Suspicious of Urgency
  if (l >= 22.7 && l < 34.0) {
    const hIn = AE.expoOut(norm(l, 22.8, 23.6));
    const hOut = 1 - AE.expoOut(norm(l, 33.4, 33.9));
    ctx.save();
    ctx.globalAlpha = hIn * hOut;

    drawEditorialLine(
      ctx,
      [{ text: '2. Be suspicious of ' }, { text: 'urgency.', serif: true, highlight: PAL.amber, hlProg: norm(l, 23.2, 24.4) }],
      110,
      255,
      norm(l, 22.8, 23.8),
      { size: 68, color: PAL.ink }
    );

    // Left: Loud Ticking Clock Trap
    drawShintaCard(ctx, 110, 345, 820, 520, {
      radius: 32,
      fill: PAL.pinkSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawStickerBadge(ctx, 'LOUDEST · TICKING CLOCK', 160, 415, { bg: PAL.pink, fg: PAL.ink, h: 38, padX: 18, align: 'left' });
    drawClock(ctx, 240, 575, 76, au.phase * 18, au.phase * 140, PAL.ink, PAL.white, PAL.plum);
    drawText(ctx, 'Urgent Minor Task', 360, 550, { font: '800 42px Geist800', color: PAL.ink });
    drawText(ctx, 'Pulls focus first · low payoff', 360, 610, { font: '500 28px Geist500', color: PAL.plum });

    // Right: Quiet Important Payoff
    drawShintaCard(ctx, 990, 345, 820, 520, {
      radius: 32,
      fill: PAL.mintSoft,
      border: PAL.ink,
      borderW: 2.5,
      offsetShadow: 8,
      shadowCol: PAL.ink,
    });
    drawStickerBadge(ctx, 'HIGHEST VALUE · QUIET', 1040, 415, { bg: PAL.mint, fg: PAL.ink, h: 38, padX: 18, align: 'left' });
    drawText(ctx, 'Important Work', 1040, 550, { font: '800 48px Geist800', color: PAL.ink });
    drawText(ctx, 'Compounds far more over time.', 1040, 615, { font: 'italic 44px SerifItalic', color: PAL.mintDeep });

    ctx.restore();
  }

  // HABIT 03 (33.7..41.2s): Guard Your Attention (Check Email 3x / Day)
  if (l >= 33.6 && l < 41.5) {
    const hIn = AE.expoOut(norm(l, 33.7, 34.4));
    const hOut = 1 - AE.expoOut(norm(l, 40.9, 41.4));
    ctx.save();
    ctx.globalAlpha = hIn * hOut;

    drawEditorialLine(
      ctx,
      [{ text: '3. Guard ' }, { text: 'your attention.', serif: true, highlight: PAL.lilac, hlProg: norm(l, 34.2, 35.6) }],
      110,
      255,
      norm(l, 33.7, 34.6),
      { size: 68, color: PAL.ink }
    );

    const slots = [
      { t: '09:00', lbl: 'Morning Check', bg: PAL.lilacSoft },
      { t: '13:00', lbl: 'Midday Check', bg: PAL.amberSoft },
      { t: '17:00', lbl: 'Evening Wrap', bg: PAL.mintSoft },
    ];
    for (let i = 0; i < 3; i++) {
      const pop = AE.springPop(norm(l, 36.2 + i * 0.45, 36.9 + i * 0.45));
      if (pop <= 0.01) continue;
      const sx = 110 + i * 576;
      drawShintaCard(ctx, sx, 365, 548, 340, {
        radius: 30,
        fill: slots[i].bg,
        border: PAL.ink,
        borderW: 2.5,
        offsetShadow: 8,
        shadowCol: PAL.ink,
        alpha: clamp(pop * 1.5),
      });
      drawText(ctx, slots[i].t, sx + 40, 455, { font: '900 72px Geist900', color: PAL.ink });
      drawText(ctx, slots[i].lbl, sx + 40, 560, { font: '700 32px Geist700', color: PAL.inkMid });
      drawStickerBadge(ctx, 'BATCHED INBOX', sx + 40, 635, { bg: PAL.ink, fg: PAL.white, h: 34, padX: 16, align: 'left' });
    }
    drawText(ctx, 'Checking email 3×/day measurably lowers stress.', W * 0.5, 815, {
      font: 'italic 44px SerifItalic',
      color: PAL.ink,
      align: 'center',
      alpha: AE.expoOut(norm(l, 38.2, 39.6)),
    });
    ctx.restore();
  }

  // HABIT 04 (41.0..65.6s): Sleep Lab (5 Min Before Bed -> 9 Min Faster Asleep!)
  if (l >= 41.0) {
    const sIn = AE.expoOut(norm(l, 41.2, 42.2));
    ctx.save();
    ctx.globalAlpha = sIn;

    drawEditorialLine(
      ctx,
      [{ text: '4. Before bed: ' }, { text: 'park tomorrow.', serif: true, color: PAL.mint }],
      110,
      255,
      norm(l, 41.5, 43.2),
      { size: 68, color: PAL.lightText }
    );

    // Left Card: The 5-Minute Pre-Bed Ritual
    drawShintaCard(ctx, 110, 345, 760, 500, {
      radius: 32,
      fill: PAL.darkCard,
      border: PAL.lilac,
      borderW: 2.5,
    });
    drawStickerBadge(ctx, '5 MINUTES · SPECIFIC PLAN', 160, 415, {
      bg: PAL.lilac,
      fg: PAL.ink,
      h: 40,
      padX: 18,
      align: 'left',
    });
    drawText(ctx, "Write tomorrow's to-do list.", 160, 515, { font: '800 38px Geist800', color: PAL.lightText });
    drawText(ctx, 'Decide the first concrete step.', 160, 575, { font: '500 28px Geist500', color: PAL.lightSoft });
    drawStickerBadge(ctx, 'LOOP SAFELY PARKED', 160, 725, {
      bg: PAL.mint,
      fg: PAL.ink,
      h: 50,
      padX: 24,
      align: 'left',
      scale: lerp(0.85, 1, AE.springPop(norm(l, 60.5, 62.0))),
    });

    // Right Card: Sleep Lab Race Result (-9 Min Faster!)
    drawShintaCard(ctx, 930, 345, 880, 500, {
      radius: 32,
      fill: PAL.darkCardAlt,
      border: PAL.mint,
      borderW: 2.5,
    });
    drawStickerBadge(ctx, 'BAYLOR SLEEP LAB STUDY', 980, 415, {
      bg: PAL.mint,
      fg: PAL.ink,
      h: 40,
      padX: 18,
      align: 'left',
    });

    const raceP = AE.expoOut(norm(l, 51.0, 56.5));
    drawText(ctx, 'Wrote already-done tasks', 980, 510, { font: '600 24px Geist600', color: PAL.lightMute });
    ctx.fillStyle = PAL.darkBorder;
    ctx.beginPath();
    ctx.roundRect(980, 540, 760, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#78716C';
    ctx.beginPath();
    ctx.roundRect(980, 540, 740 * raceP, 32, 16);
    ctx.fill();

    drawText(ctx, "Wrote tomorrow's specific list", 980, 625, { font: '700 26px Geist700', color: PAL.mint });
    ctx.fillStyle = PAL.darkBorder;
    ctx.beginPath();
    ctx.roundRect(980, 655, 760, 36, 18);
    ctx.fill();
    ctx.fillStyle = PAL.mint;
    ctx.beginPath();
    ctx.roundRect(980, 655, 440 * raceP, 36, 18);
    ctx.fill();

    drawText(ctx, `-${Math.round(9 * raceP)} MIN FASTER ASLEEP`, 980, 760, {
      font: '900 44px Geist900',
      color: PAL.mint,
    });

    ctx.restore();
  }

  endCamera(ctx);
}

// ============================================================================
// SCENE 11 (442.555 -> 465.000s) — SERENE EDITORIAL FINALE
// ============================================================================
export function drawScene11(ctx, t, bg) {
  const l = t - S[11].start;
  const dur = S[11].slotEnd - S[11].start;
  const au = audioAt(t);

  ctx.drawImage(bg.stone, 0, 0);
  beginCamera(ctx, lerp(1.0, 1.022, norm(l, 0, dur)), 0, 0);

  // Subtle top horizon bar
  ctx.fillStyle = PAL.mint;
  ctx.fillRect(100, 34, 1720 * clamp(l / dur), 4);

  // Serene Breathing Constellation of 11 Circles (no anxiety, calm colors)
  const cols = [PAL.lilac, PAL.mint, PAL.amber, PAL.pink];
  for (let i = 0; i < 11; i++) {
    const cx = 260 + i * 140;
    const cy = 225 + Math.sin(au.phase * 0.9 + i * 0.7) * 14;
    const pop = AE.expoOut(norm(l, 0.2 + i * 0.08, 1.0 + i * 0.08));
    ctx.save();
    ctx.globalAlpha = 0.85 * pop;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Act A (0..8.8s): "Your list will probably never be empty. And honestly, that's a good sign."
  if (l < 9.2) {
    const out = 1 - AE.expoOut(norm(l, 8.4, 9.1));
    ctx.save();
    ctx.globalAlpha = out;
    drawEditorialLine(
      ctx,
      [{ text: 'Your list will never be ' }, { text: 'empty.', serif: true, color: PAL.lilacDeep }],
      W * 0.5,
      475,
      norm(l, 0.3, 1.8),
      { size: 80, color: PAL.ink, align: 'center' }
    );
    drawEditorialLine(
      ctx,
      [{ text: "And that's " }, { text: 'a good sign.', serif: true, highlight: PAL.mint, hlProg: norm(l, 3.0, 4.4) }],
      W * 0.5,
      595,
      norm(l, 2.7, 3.9),
      { size: 76, color: PAL.ink, align: 'center' }
    );
    drawText(ctx, 'Your life holds more possibilities than time.', W * 0.5, 725, {
      font: '500 38px Geist500',
      color: PAL.inkMid,
      align: 'center',
      alpha: AE.expoOut(norm(l, 4.6, 6.2)),
    });
    ctx.restore();
  }

  // Act B (8.9..22.4s): "Did I spend today on something I'd choose again? ... Even with 11 things left."
  if (l >= 8.8) {
    const bIn = AE.expoOut(norm(l, 8.9, 9.8));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawShintaCard(ctx, 210, 355, 1500, 430, {
      radius: 36,
      fill: PAL.white,
      border: PAL.ink,
      borderW: 3,
      offsetShadow: 10,
      shadowCol: PAL.ink,
    });

    drawText(ctx, 'TONIGHT, ASK YOURSELF:', W * 0.5, 435, {
      font: '600 22px Mono600',
      color: PAL.inkMute,
      align: 'center',
    });

    drawEditorialLine(
      ctx,
      [
        { text: 'Did I spend today on something ' },
        { text: "I'd choose again?", serif: true, highlight: PAL.mint, hlProg: norm(l, 12.6, 15.2) },
      ],
      W * 0.5,
      540,
      norm(l, 12.2, 14.0),
      { size: 58, color: PAL.ink, align: 'center' }
    );

    if (l >= 17.8) {
      drawStickerBadge(ctx, 'THAT WAS A GOOD DAY — EVEN WITH 11 THINGS LEFT', W * 0.5, 675, {
        bg: PAL.mint,
        fg: PAL.ink,
        border: PAL.ink,
        h: 58,
        padX: 30,
        font: '800 24px Geist800',
        scale: lerp(0.85, 1.0, AE.springPop(norm(l, 18.0, 19.2))),
      });
    }

    drawGeometricAsterisk(ctx, 290, 430, 20, au.phase * 0.8, PAL.lilac, 6, 0.9);
    drawGeometricAsterisk(ctx, 1630, 710, 22, -au.phase * 0.8, PAL.amber, 6, 0.9);
    ctx.restore();
  }

  endCamera(ctx);
}
