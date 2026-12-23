let particles = [];
let hasInteracted = false;
let instructionAlpha = 200;
let screenOpenedAt = 0;
let pointerWasDown = false;
let firstTapAt = 0;
let goldSpecks = [];
let goldAlpha = 0;
let goldSpread = 0;
let goldFading = false;
let goldDismissed = false;
let seasonStartedAt = 0;
let nightStartedAt = 0;
let nightPetals = [];
let nightReturning = false;
let nightFirstTapAt = 0;
let nightReturnStartedAt = 0;
let nightGlowPulse = 0;
let lakeGold = [];

const NIGHT_FADE_MS = 2500;
const NIGHT_RETURN_WAIT_MS = 12000;
const DEEP_ULTRAMARINE = [12, 24, 88];
const INITIAL_PINK = [255, 228, 236];

// 背景のパステル色。ピンク→若草色→オレンジ→ピンクのあと、青い画面で止まる
const SEASON_BG = [
  [255, 228, 236], // 淡いピンク（桜）
  [226, 240, 214], // 淡い若草色（クリスマスローズ）
  [255, 230, 206], // 淡いオレンジ（チューリップ）
];
const SEASON_ORDER = [0, 1, 2, 0];
const SEASON_MS = 10000;
const TRANSITION_MS = 3000;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  textAlign(CENTER, CENTER);
  screenOpenedAt = millis();
  seasonStartedAt = millis();
}

function seasonElapsed() {
  return millis() - seasonStartedAt;
}

function blueTransitionStart() {
  return SEASON_MS * SEASON_ORDER.length - TRANSITION_MS;
}

function getSeasonState() {
  let t = seasonElapsed();
  let last = SEASON_ORDER.length - 1;

  if (t >= SEASON_MS * SEASON_ORDER.length) {
    return { from: 0, to: 0, amt: 0 };
  }

  let phase = floor(t / SEASON_MS);
  let phaseT = t % SEASON_MS;
  let hold = SEASON_MS - TRANSITION_MS;
  let from = SEASON_ORDER[phase];

  if (phaseT < hold || phase === last) {
    return { from: from, to: from, amt: 0 };
  }

  return {
    from: from,
    to: SEASON_ORDER[phase + 1],
    amt: (phaseT - hold) / TRANSITION_MS,
  };
}

function currentBgColor() {
  let deep = color(DEEP_ULTRAMARINE[0], DEEP_ULTRAMARINE[1], DEEP_ULTRAMARINE[2]);
  let pink = color(INITIAL_PINK[0], INITIAL_PINK[1], INITIAL_PINK[2]);

  if (nightReturning) {
    let fadeOut = constrain((millis() - nightReturnStartedAt) / NIGHT_FADE_MS, 0, 1);
    return lerpColor(deep, pink, fadeOut);
  }

  return seasonBgColor();
}

function seasonBgColor() {
  let t = seasonElapsed();
  let pink = color(SEASON_BG[0][0], SEASON_BG[0][1], SEASON_BG[0][2]);
  let deep = color(DEEP_ULTRAMARINE[0], DEEP_ULTRAMARINE[1], DEEP_ULTRAMARINE[2]);

  if (t >= SEASON_MS * SEASON_ORDER.length) {
    return deep;
  }

  if (t >= blueTransitionStart()) {
    let amt = (t - blueTransitionStart()) / TRANSITION_MS;
    return lerpColor(pink, deep, amt);
  }

  let season = getSeasonState();
  let from = color(SEASON_BG[season.from][0], SEASON_BG[season.from][1], SEASON_BG[season.from][2]);
  let to = color(SEASON_BG[season.to][0], SEASON_BG[season.to][1], SEASON_BG[season.to][2]);
  return lerpColor(from, to, season.amt);
}

function blueFadeAmount() {
  if (nightReturning) {
    return 1 - constrain((millis() - nightReturnStartedAt) / NIGHT_FADE_MS, 0, 1);
  }
  if (seasonElapsed() < blueTransitionStart()) {
    return 0;
  }
  return constrain((seasonElapsed() - blueTransitionStart()) / TRANSITION_MS, 0, 1);
}

function isNightScene() {
  return nightStartedAt > 0 && !nightReturning;
}

function updateNightScene() {
  if (nightStartedAt === 0 && seasonElapsed() >= blueTransitionStart()) {
    nightStartedAt = millis();
  }

  if (nightStartedAt === 0) {
    return;
  }

  if (!nightReturning && nightFirstTapAt > 0 && millis() - nightFirstTapAt >= NIGHT_RETURN_WAIT_MS) {
    nightReturning = true;
    nightReturnStartedAt = millis();
  }

  if (nightReturning && millis() - nightReturnStartedAt >= NIGHT_FADE_MS) {
    resetToInitialScreen();
  }
}

function resetToInitialScreen() {
  particles = [];
  nightPetals = [];
  hasInteracted = false;
  instructionAlpha = 200;
  screenOpenedAt = millis();
  seasonStartedAt = millis();
  firstTapAt = 0;
  goldSpecks = [];
  goldAlpha = 0;
  goldSpread = 0;
  goldFading = false;
  goldDismissed = false;
  nightStartedAt = 0;
  nightReturning = false;
  nightFirstTapAt = 0;
  nightReturnStartedAt = 0;
  nightGlowPulse = 0;
  lakeGold = [];
}

function scatterNightPetals() {
  for (let i = 0; i < 18; i++) {
    nightPetals.push(new NightPetal());
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  lakeGold = [];
}

function draw() {
  // 背景の透明度を少し下げて「残像（香りの余韻）」を長めに設定
  updateNightScene();

  let bg = currentBgColor();
  let bgAlpha = nightStartedAt > 0 ? 110 : 20;
  background(red(bg), green(bg), blue(bg), bgAlpha);

  // 青い画面以外では、中央の光る円をゆっくり脈打たせる
  if (blueFadeAmount() < 1) {
    drawPulseCircle();
  }

  if (blueFadeAmount() > 0) {
    drawBlueLake();
    drawBlueLips();
  }

  // タップ中、画面のどこでも香りが広がる
  let pointerDown = mouseIsPressed || touches.length > 0;
  let pointerStarted = pointerDown && !pointerWasDown;
  pointerWasDown = pointerDown;

  if (pointerDown) {
    hasInteracted = true;
    if (!isNightScene() && nightStartedAt === 0) {
      for (let n = 0; n < 2; n++) {
        // 少しだけ位置をずらして、花が広がるように
        let ox = random(-12, 12);
        let oy = random(-12, 12);
        particles.push(new FlowerParticle(mouseX + ox, mouseY + oy));
      }
    }
  }

  if (pointerStarted) {
    if (firstTapAt === 0) {
      firstTapAt = millis();
    } else if (!goldDismissed && goldAlpha > 0) {
      // 金粉が出たあとの次タップで、グラデーションで消す
      goldFading = true;
    }

    if (isNightScene()) {
      if (nightFirstTapAt === 0) {
        nightFirstTapAt = millis();
      }
      scatterNightPetals();
      nightGlowPulse = 1;
    }
  }

  // 粒子の更新と描画
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].finished()) {
      particles.splice(i, 1);
    }
  }

  for (let i = nightPetals.length - 1; i >= 0; i--) {
    nightPetals[i].update();
    nightPetals[i].show();
    if (nightPetals[i].finished()) {
      nightPetals.splice(i, 1);
    }
  }

  // まだ触っていない時だけガイドを表示。青い画面では唇の花びらを優先する
  if (!hasInteracted && blueFadeAmount() === 0) {
    drawInstruction();
    drawSakuraLips();
  }

  // 画面が開いてから8秒後に、薄く案内を出す
  if (millis() - screenOpenedAt >= 8000) {
    drawAnywhereHint();
  }

  updateGoldDust();
  drawGoldDust();
}

function updateGoldDust() {
  if (firstTapAt === 0 || goldDismissed) {
    return;
  }

  if (!goldFading && millis() - firstTapAt >= 4000) {
    ensureGoldSpecks();
    goldAlpha = min(1, goldAlpha + 0.02);
    goldSpread = min(1, goldSpread + 0.012);
  }

  if (goldFading) {
    goldAlpha = max(0, goldAlpha - 0.025);
    if (goldAlpha === 0) {
      goldDismissed = true;
      goldFading = false;
    }
  }
}

function ensureGoldSpecks() {
  if (goldSpecks.length > 0) {
    return;
  }

  let count = floor((width * height) / 4200);
  count = constrain(count, 80, 180);
  for (let i = 0; i < count; i++) {
    let nx = random();
    let ny = random();
    goldSpecks.push({
      nx: nx,
      ny: ny,
      size: random(1.1, 3.4),
      phase: random(TWO_PI),
      dist: dist(nx, ny, 0.5, 0.5) / 0.72,
    });
  }
}

function drawGoldDust() {
  if (goldAlpha <= 0 || goldSpecks.length === 0) {
    return;
  }

  push();
  noStroke();
  for (let speck of goldSpecks) {
    let reveal = constrain((goldSpread - speck.dist + 0.18) / 0.18, 0, 1);
    if (reveal <= 0) {
      continue;
    }
    let twinkle = 0.55 + 0.45 * sin(frameCount * 0.05 + speck.phase);
    let alpha = 70 * goldAlpha * reveal * twinkle;
    fill(232, 196, 92, alpha);
    ellipse(speck.nx * width, speck.ny * height, speck.size);
    fill(255, 236, 170, alpha * 0.55);
    ellipse(speck.nx * width, speck.ny * height, speck.size * 0.45);
  }
  pop();
}

// ガイド文字（最前面）
function drawInstruction() {
  push();
  fill(150, 100, 120, instructionAlpha);
  textFont('sans-serif');

  // 画面の短い辺が600未満ならスマホ（横向きでもスマホ扱い）
  let isPhone = min(windowWidth, windowHeight) < 600;

  if (isPhone) {
    // スマホ：画面に収まる大きさを求め、今の0.7倍で描く
    const message = "Gently tap to release the fragrance...";
    let boxW = width * 0.92;
    let boxH = height * 0.8;
    let size = 120;

    while (size > 16) {
      textSize(size);
      textLeading(size * 1.15);
      if (instructionFits(message, boxW, boxH)) {
        break;
      }
      size -= 1;
    }

    // スマホの初期テキストは、今の0.8倍の大きさにする
    size *= 0.5 * 0.7 * 0.8;
    textSize(size);
    textLeading(size * 1.15);
    text(message, (width - boxW) / 2, (height - boxH) / 2, boxW, boxH);
  } else {
    // パソコン：今まで通り
    textSize(16);
    text("Gently tap to release the fragrance...", width / 2, height / 2);
  }

  // 呼吸のようなゆったりした点滅
  instructionAlpha = 150 + 100 * sin(frameCount * 0.03);
  pop();
}

function instructionFits(message, boxW, boxH) {
  let words = message.split(" ");
  let spaceW = textWidth(" ");
  let lineW = 0;
  let lines = 1;

  for (let word of words) {
    let wordW = textWidth(word);
    if (wordW > boxW) {
      return false;
    }
    if (lineW === 0) {
      lineW = wordW;
    } else if (lineW + spaceW + wordW <= boxW) {
      lineW += spaceW + wordW;
    } else {
      lines += 1;
      lineW = wordW;
    }
  }

  return lines * (textAscent() + textDescent()) <= boxH;
}

function drawSakuraLips() {
  push();
  noStroke();
  translate(width / 2, height / 2 - min(width, height) * 0.12);
  let pulse = 1 + 0.08 * sin(frameCount * 0.028);
  scale(pulse);

  let s = min(width, height) * 0.09;
  let petal = color(255, 206, 218, 120);
  let petalSoft = color(255, 226, 234, 80);
  drawingContext.filter = "blur(5px)";

  // 上唇：先端が少し割れた桜の花びらを左右に
  drawSakuraLipPetal(-s * 0.28, -s * 0.08, -0.42, s * 0.72, s * 0.9, petalSoft);
  drawSakuraLipPetal(s * 0.28, -s * 0.08, 0.42, s * 0.72, s * 0.9, petalSoft);
  drawSakuraLipPetal(-s * 0.26, -s * 0.06, -0.38, s * 0.62, s * 0.78, petal);
  drawSakuraLipPetal(s * 0.26, -s * 0.06, 0.38, s * 0.62, s * 0.78, petal);

  // 下唇：ふっくらした花びら
  drawSakuraLipPetal(0, s * 0.28, PI, s * 0.95, s * 0.72, petalSoft);
  drawSakuraLipPetal(0, s * 0.26, PI, s * 0.82, s * 0.6, petal);
  drawingContext.filter = "none";
  pop();
}

function drawSakuraLipPetal(x, y, angle, w, h, petalColor) {
  push();
  translate(x, y);
  rotate(angle);
  fill(red(petalColor), green(petalColor), blue(petalColor), alpha(petalColor));
  beginShape();
  vertex(0, h * 0.42);
  bezierVertex(-w * 0.55, h * 0.18, -w * 0.5, -h * 0.28, -w * 0.16, -h * 0.46);
  bezierVertex(-w * 0.06, -h * 0.34, 0, -h * 0.3, 0, -h * 0.3);
  bezierVertex(0, -h * 0.3, w * 0.06, -h * 0.34, w * 0.16, -h * 0.46);
  bezierVertex(w * 0.5, -h * 0.28, w * 0.55, h * 0.18, 0, h * 0.42);
  endShape(CLOSE);
  pop();
}

function drawPulseCircle() {
  push();
  noStroke();
  let pulse = 1 + 0.1 * sin(frameCount * 0.025);
  let base = min(width, height) * 0.16;
  let bg = currentBgColor();
  let glow = lerpColor(bg, color(255), 0.25);
  let fade = 1 - blueFadeAmount();

  // 外側の光
  for (let i = 5; i >= 1; i--) {
    fill(red(glow), green(glow), blue(glow), (10 + i * 6) * fade);
    ellipse(width / 2, height / 2, base * pulse * (1 + i * 0.22));
  }

  // 中央の円
  fill(red(glow), green(glow), blue(glow), 120 * fade);
  ellipse(width / 2, height / 2, base * pulse);
  fill(255, 250, 248, 150 * fade);
  ellipse(width / 2, height / 2, base * pulse * 0.55);
  pop();
}

function drawBlueLake() {
  let fade = blueFadeAmount();
  let s = min(width, height) * 0.2;
  let lakeTop = height / 2 + s * 0.78;
  let waveColors = [
    [168, 206, 232],
    [186, 220, 236],
    [150, 196, 226],
    [204, 228, 240],
  ];

  push();
  noStroke();
  drawingContext.filter = "blur(10px)";
  for (let band = 0; band < waveColors.length; band++) {
    let tone = waveColors[band];
    let yBase = lakeTop + band * (height - lakeTop) * 0.18;
    fill(tone[0], tone[1], tone[2], (28 + band * 6) * fade);
    beginShape();
    vertex(0, height);
    for (let x = 0; x <= width + 12; x += 14) {
      let wave = sin(x * 0.011 + frameCount * 0.012 + band * 0.9) * (7 + band * 2.2);
      wave += sin(x * 0.023 - frameCount * 0.008 + band) * 3.5;
      vertex(x, yBase + wave);
    }
    vertex(width, height);
    endShape(CLOSE);
  }
  drawingContext.filter = "none";

  ensureLakeGold(lakeTop);
  for (let speck of lakeGold) {
    let twinkle = 0.45 + 0.55 * (0.5 + 0.5 * sin(frameCount * 0.04 + speck.phase));
    fill(232, 190, 84, 150 * fade * twinkle);
    ellipse(speck.x, speck.y, speck.size * 1.8);
    fill(255, 230, 150, 210 * fade * twinkle);
    ellipse(speck.x, speck.y, speck.size);
  }
  pop();
}

function ensureLakeGold(lakeTop) {
  if (lakeGold.length > 0) {
    return;
  }

  let count = constrain(floor(width / 9), 28, 56);
  for (let i = 0; i < count; i++) {
    lakeGold.push({
      x: random(width * 0.06, width * 0.94),
      y: random(lakeTop + 10, height * 0.94),
      size: random(1.6, 3.4),
      phase: random(TWO_PI),
    });
  }
}

function drawBlueLips() {
  push();
  noStroke();
  translate(width / 2, height / 2);
  let fade = blueFadeAmount();
  let blink = 0.58 + 0.42 * (0.5 + 0.5 * sin(frameCount * 0.028));
  let s = min(width, height) * 0.2;
  let petals = blueLipPetals(s);

  for (let i = 0; i < petals.length; i++) {
    let petal = petals[i];
    drawBlueLipPetal(petal.x, petal.y, petal.angle, petal.w, petal.h, petal.tone, fade * blink);
  }

  drawBlueLipGlow(s, fade);
  pop();
}

function drawBlueLipGlow(s, fade) {
  nightGlowPulse = max(0, nightGlowPulse - 0.008);
  let swell = 1 + nightGlowPulse * 1.35;
  let glow = min(width, height) * 0.045 * swell;
  let cream = color(255, 244, 214);
  let paleYellow = color(255, 236, 176);

  drawingContext.filter = "blur(6px)";
  fill(red(paleYellow), green(paleYellow), blue(paleYellow), 38 * fade);
  ellipse(0, s * 0.04, glow * 2.1, glow * 1.7);
  fill(red(cream), green(cream), blue(cream), 70 * fade);
  ellipse(0, s * 0.04, glow * 1.15, glow * 0.95);
  fill(255, 250, 232, 90 * fade);
  ellipse(0, s * 0.04, glow * 0.48, glow * 0.4);
  drawingContext.filter = "none";
}

function blueLipPetals(s) {
  let petals = [];
  let upper = [
    [-0.82, 0.02, -1.05],
    [-0.62, -0.22, -0.72],
    [-0.4, -0.4, -0.38],
    [-0.18, -0.3, -0.12],
    [0.18, -0.3, 0.12],
    [0.4, -0.4, 0.38],
    [0.62, -0.22, 0.72],
    [0.82, 0.02, 1.05],
    [-0.5, -0.08, -0.5],
    [-0.26, -0.16, -0.2],
    [0.26, -0.16, 0.2],
    [0.5, -0.08, 0.5],
  ];
  let lower = [
    [-0.78, 0.16, PI - 0.85],
    [-0.56, 0.36, PI - 0.5],
    [-0.3, 0.5, PI - 0.22],
    [0, 0.56, PI],
    [0.3, 0.5, PI + 0.22],
    [0.56, 0.36, PI + 0.5],
    [0.78, 0.16, PI + 0.85],
    [-0.42, 0.22, PI - 0.35],
    [-0.16, 0.3, PI - 0.1],
    [0.16, 0.3, PI + 0.1],
    [0.42, 0.22, PI + 0.35],
    [0, 0.34, PI],
  ];

  for (let i = 0; i < upper.length; i++) {
    petals.push({
      x: upper[i][0] * s,
      y: upper[i][1] * s,
      angle: upper[i][2],
      w: s * 0.34,
      h: s * 0.4,
      tone: i % 2,
    });
  }
  for (let i = 0; i < lower.length; i++) {
    petals.push({
      x: lower[i][0] * s,
      y: lower[i][1] * s,
      angle: lower[i][2],
      w: s * 0.36,
      h: s * 0.42,
      tone: (i + 1) % 2,
    });
  }
  return petals;
}

function drawBlueLipPetal(x, y, angle, w, h, tone, alpha) {
  let petal = tone === 0 ? color(168, 206, 245) : color(126, 176, 232);
  push();
  translate(x, y);
  rotate(angle);
  fill(red(petal), green(petal), blue(petal), 70 * alpha);
  ellipse(0, 0, w * 1.25, h * 1.15);
  fill(red(petal), green(petal), blue(petal), 210 * alpha);
  beginShape();
  vertex(0, h * 0.42);
  bezierVertex(-w * 0.52, h * 0.16, -w * 0.46, -h * 0.3, 0, -h * 0.48);
  bezierVertex(w * 0.46, -h * 0.3, w * 0.52, h * 0.16, 0, h * 0.42);
  endShape(CLOSE);
  pop();
}

function drawAnywhereHint() {
  push();
  textFont("sans-serif");
  textAlign(CENTER, CENTER);
  let isPhone = min(windowWidth, windowHeight) < 600;
  textSize(isPhone ? 18 : 14);
  if (blueFadeAmount() > 0) {
    fill(36, 52, 108, 210);
  } else {
    fill(150, 100, 120, 90);
  }
  text("anywhere is fine", width / 2, height * 0.82);
  pop();
}

class FlowerParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // 横への広がり
    this.vx = random(-0.8, 0.8);

    // 負の数で上昇、正の数で下降。ゆっくりした動き
    this.vy = random(-1.2, 1.2);

    this.alpha = 255;
    this.size = random(10, 30);
    this.tint = random();
    // 回転速度もランダムにして優雅に
    this.rotationSpeed = random(-0.02, 0.02);
    this.hasStem = false;
    this.stemAssigned = false;
  }

  seasonColor(seasonIndex) {
    if (seasonIndex === 0) {
      // 桜：淡いピンク
      return this.tint < 0.25
        ? color(255, 176, 198)
        : color(255, 206 + this.tint * 20, 220);
    }
    if (seasonIndex === 1) {
      // 白い薔薇
      return this.tint < 0.4
        ? color(255, 255, 252)
        : color(244, 244, 238);
    }
    // チューリップ：淡いオレンジ
    return this.tint < 0.4
      ? color(255, 196, 140)
      : color(255, 214, 170);
  }

  currentFlowerColor() {
    let season = getSeasonState();
    return lerpColor(this.seasonColor(season.from), this.seasonColor(season.to), season.amt);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    // 0.8 → 0.4 にして、花が見える時間を約2倍に
    this.alpha -= 0.4;

    // わずかに大きくしていく（香りが空間に馴染む様子）
    this.size += 0.05;
  }

  show() {
    push();
    translate(this.x, this.y);

    let flower = this.currentFlowerColor();
    let season = getSeasonState();
    if (season.amt === 0 || season.from === season.to) {
      this.drawSeasonFlower(season.from, flower, this.alpha);
    } else {
      // 切り替わり中は、前後の花の形と色を重ねて溶かす
      this.drawSeasonFlower(season.from, this.seasonColor(season.from), this.alpha * (1 - season.amt));
      this.drawSeasonFlower(season.to, this.seasonColor(season.to), this.alpha * season.amt);
    }
    pop();
  }

  drawSeasonFlower(seasonIndex, flowerColor, alpha) {
    push();
    if (seasonIndex === 2) {
      // チューリップは茎の向きに流れる
      this.orientTulip();
      this.drawTulip(alpha);
    } else {
      rotate(frameCount * this.rotationSpeed);
      fill(red(flowerColor), green(flowerColor), blue(flowerColor), alpha);
      this.drawShape(seasonIndex);
    }
    pop();
  }

  orientTulip() {
    let heading = atan2(this.vy, this.vx);
    if (this.vx === 0 && this.vy === 0) {
      heading = -HALF_PI;
    }
    // 花の頭が進む向き、茎がその反対（尾の方向）になる
    rotate(heading + HALF_PI);
  }

  drawShape(seasonIndex) {
    if (seasonIndex === 0) {
      // 桜：5枚の花びら
      for (let a = 0; a < TWO_PI; a += TWO_PI / 5) {
        let hx = cos(a) * this.size / 2.5;
        let hy = sin(a) * this.size / 2.5;
        ellipse(hx, hy, this.size / 1.5, this.size / 1.2);
      }
    } else if (seasonIndex === 1) {
      // 白い薔薇：重なった花びら
      for (let i = 0; i < 6; i++) {
        push();
        rotate(i * TWO_PI / 6);
        ellipse(0, -this.size * 0.28, this.size * 0.58, this.size * 0.74);
        pop();
      }
      for (let i = 0; i < 5; i++) {
        push();
        rotate(i * TWO_PI / 5 + 0.35);
        ellipse(0, -this.size * 0.14, this.size * 0.4, this.size * 0.5);
        pop();
      }
      ellipse(0, 0, this.size * 0.2);
    }
  }

  assignTulipStem() {
    if (this.stemAssigned) {
      return;
    }
    this.stemAssigned = true;
    let stemmed = 0;
    for (let particle of particles) {
      if (particle.hasStem) {
        stemmed += 1;
      }
    }
    this.hasStem = stemmed < 3;
  }

  drawTulip(alpha) {
    this.assignTulipStem();

    let s = this.size;
    let stem = color(176, 204, 118);
    let leaf = color(164, 196, 108);
    let petal = color(255, 188, 122);
    let petalSoft = color(255, 208, 160);
    let heart = color(255, 222, 156);

    // にじみ用の薄い下地
    fill(red(petalSoft), green(petalSoft), blue(petalSoft), alpha * 0.18);
    ellipse(0, -s * 0.02, s * 1.12, s * 1.38);
    fill(red(petalSoft), green(petalSoft), blue(petalSoft), alpha * 0.22);
    ellipse(0, -s * 0.02, s * 0.96, s * 1.2);

    // 茎と葉は3本だけ
    if (this.hasStem) {
      fill(red(stem), green(stem), blue(stem), alpha * 0.82);
      ellipse(0, s * 0.78, s * 0.08, s * 0.92);
      push();
      translate(0, s * 0.82);
      rotate(-0.72);
      fill(red(leaf), green(leaf), blue(leaf), alpha * 0.78);
      ellipse(s * 0.24, 0, s * 0.58, s * 0.16);
      pop();
    }

    // 奥の左右花びら
    this.drawTulipPetal(-s * 0.16, -s * 0.16, -0.38, s * 0.42, s * 0.7, petal, alpha * 0.72);
    this.drawTulipPetal(s * 0.16, -s * 0.16, 0.38, s * 0.42, s * 0.7, petal, alpha * 0.72);

    // 卵形のカップ
    fill(red(petalSoft), green(petalSoft), blue(petalSoft), alpha * 0.42);
    ellipse(0, s * 0.04, s * 0.82, s * 1.16);
    fill(red(petalSoft), green(petalSoft), blue(petalSoft), alpha * 0.62);
    ellipse(0, s * 0.04, s * 0.7, s * 1.02);

    // 手前の花びら。左右の花びらに少し重ねる
    this.drawTulipPetal(0, -s * 0.1, 0, s * 0.46, s * 0.78, petal, alpha * 0.76);

    // 中心に向かって少し黄色寄り
    fill(red(heart), green(heart), blue(heart), alpha * 0.38);
    ellipse(0, s * 0.02, s * 0.28, s * 0.4);
  }

  drawTulipPetal(x, y, angle, w, h, petalColor, alpha) {
    push();
    translate(x, y);
    rotate(angle);

    // 外側を薄く広げてぼかす
    fill(red(petalColor), green(petalColor), blue(petalColor), alpha * 0.22);
    this.drawTulipPetalShape(w * 1.28, h * 1.28);
    fill(red(petalColor), green(petalColor), blue(petalColor), alpha * 0.34);
    this.drawTulipPetalShape(w * 1.12, h * 1.12);
    fill(red(petalColor), green(petalColor), blue(petalColor), alpha);
    this.drawTulipPetalShape(w, h);
    pop();
  }

  drawTulipPetalShape(w, h) {
    beginShape();
    vertex(0, -h * 0.52);
    bezierVertex(w * 0.52, -h * 0.34, w * 0.5, h * 0.28, 0, h * 0.5);
    bezierVertex(-w * 0.5, h * 0.28, -w * 0.52, -h * 0.34, 0, -h * 0.52);
    endShape(CLOSE);
  }

  finished() {
    return this.alpha < 0;
  }
}

class NightPetal {
  constructor() {
    let angle = random(TWO_PI);
    let speed = random(0.85, 1.65);
    this.x = width / 2;
    this.y = height / 2;
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed * 0.28;
    this.sway = random(TWO_PI);
    this.swaySpeed = random(0.02, 0.04);
    this.alpha = 235;
    this.size = random(16, 28);
    this.rot = random(TWO_PI);
    this.spin = random(-0.04, 0.04);
    let palette = random();
    if (palette < 0.34) {
      this.petalColor = color(255, 255, 255);
    } else if (palette < 0.67) {
      this.petalColor = color(186, 226, 245);
    } else {
      this.petalColor = color(255, 206, 220);
    }
  }

  update() {
    this.vy += 0.004;
    this.vx *= 0.994;
    this.sway += this.swaySpeed;
    this.x += this.vx + sin(this.sway) * 0.28;
    this.y += this.vy;
    this.rot += this.spin;
    this.alpha -= 0.7 / 3;
  }

  show() {
    push();
    translate(this.x, this.y);
    rotate(this.rot);
    fill(red(this.petalColor), green(this.petalColor), blue(this.petalColor), this.alpha * 0.28);
    ellipse(0, 0, this.size * 1.45, this.size * 0.95);
    fill(red(this.petalColor), green(this.petalColor), blue(this.petalColor), this.alpha);
    beginShape();
    vertex(0, -this.size * 0.55);
    bezierVertex(this.size * 0.42, -this.size * 0.28, this.size * 0.38, this.size * 0.32, 0, this.size * 0.5);
    bezierVertex(-this.size * 0.38, this.size * 0.32, -this.size * 0.42, -this.size * 0.28, 0, -this.size * 0.55);
    endShape(CLOSE);
    pop();
  }

  finished() {
    return this.alpha < 0;
  }
}
