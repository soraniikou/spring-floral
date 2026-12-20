let particles = [];
let hasInteracted = false;
let instructionAlpha = 200;
let lastTouchAt = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  textAlign(CENTER, CENTER);
  lastTouchAt = millis();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  // 背景の透明度を少し下げて「残像（香りの余韻）」を長めに設定
  background(255, 245, 250, 20);

  // 中央の光る円を、ゆっくり脈打たせる
  drawPulseCircle();

  // タップ中、画面のどこでも香りが広がる
  if (mouseIsPressed || touches.length > 0) {
    hasInteracted = true;
    lastTouchAt = millis();
    for (let n = 0; n < 2; n++) {
      // 少しだけ位置をずらして、花が広がるように
      let ox = random(-12, 12);
      let oy = random(-12, 12);
      particles.push(new FlowerParticle(mouseX + ox, mouseY + oy));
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

  // まだ触っていない時だけガイドを表示
  if (!hasInteracted) {
    drawInstruction();
  }

  // 6秒触れなければ、薄く案内を出す
  if (millis() - lastTouchAt >= 6000) {
    drawAnywhereHint();
  }
}

// ガイド文字（最前面）
function drawInstruction() {
  push();
  fill(150, 100, 120, instructionAlpha);
  textFont('sans-serif');

  // 画面の短い辺が600未満ならスマホ（横向きでもスマホ扱い）
  let isPhone = min(windowWidth, windowHeight) < 600;

  if (isPhone) {
    // スマホ：画面に収まる大きさを求め、その半分で描く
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

    // 今のスマホ表示の半分の大きさにする
    size *= 0.5;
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

function drawPulseCircle() {
  push();
  noStroke();
  let pulse = 1 + 0.1 * sin(frameCount * 0.025);
  let base = min(width, height) * 0.16;

  // 外側の光
  for (let i = 5; i >= 1; i--) {
    fill(255, 186, 214, 10 + i * 6);
    ellipse(width / 2, height / 2, base * pulse * (1 + i * 0.22));
  }

  // 中央の円
  fill(255, 214, 230, 120);
  ellipse(width / 2, height / 2, base * pulse);
  fill(255, 245, 250, 150);
  ellipse(width / 2, height / 2, base * pulse * 0.55);
  pop();
}

function drawAnywhereHint() {
  push();
  textFont("sans-serif");
  textAlign(CENTER, CENTER);
  let isPhone = min(windowWidth, windowHeight) < 600;
  textSize(isPhone ? 18 : 14);
  fill(150, 100, 120, 90);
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
    // ピンク、ラベンダー、淡いイエローに加えて、少し濃いピンクも混ぜて華やかに
    this.color = random() < 0.2
      ? color(255, random(150, 180), random(190, 220))
      : color(random(230, 255), random(180, 220), random(210, 250));
    this.size = random(10, 30);

    // 形状のランダム (0:丸, 1:桜, 2:ユリ風)
    this.type = floor(random(3));
    // 回転速度もランダムにして優雅に
    this.rotationSpeed = random(-0.02, 0.02);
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
    fill(red(this.color), green(this.color), blue(this.color), this.alpha);
    push();
    translate(this.x, this.y);
    rotate(frameCount * this.rotationSpeed);

    if (this.type === 0) {
      // 1. 香りの粒子（丸）
      ellipse(0, 0, this.size);
    } else if (this.type === 1) {
      // 2. 桜風
      for (let a = 0; a < TWO_PI; a += TWO_PI / 5) {
        let hx = cos(a) * this.size / 2.5;
        let hy = sin(a) * this.size / 2.5;
        ellipse(hx, hy, this.size / 1.5, this.size / 1.2);
      }
    } else {
      // 3. ユリ/星型風
      for (let a = 0; a < TWO_PI; a += TWO_PI / 4) {
        let hx = cos(a) * this.size / 1.8;
        let hy = sin(a) * this.size / 1.8;
        ellipse(hx / 2, hy / 2, this.size / 2, this.size);
      }
    }
    pop();
  }

  finished() {
    return this.alpha < 0;
  }
}
