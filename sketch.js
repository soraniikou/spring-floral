let particles = [];
let hasInteracted = false;
let instructionAlpha = 200;

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  textAlign(CENTER, CENTER);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  // 背景の透明度を少し下げて「残像（香りの余韻）」を長めに設定
  background(255, 245, 250, 20);

  if (!hasInteracted) {
    drawInstruction();
  }

  // タップ中、新しい粒子を生成（1フレームに2個＝数が2倍）
  if (mouseIsPressed || touches.length > 0) {
    hasInteracted = true;
    for (let n = 0; n < 2; n++) {
      // 少しだけ位置をずらして、花が広がるように
      let ox = random(-12, 12);
      let oy = random(-12, 12);
      particles.push(new FlowerParticle(mouseX + ox, mouseY + oy));
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].finished()) {
      particles.splice(i, 1);
    }
  }
}

function drawInstruction() {
  push();
  fill(150, 100, 120, instructionAlpha);
  textSize(16);
  textFont('sans-serif');
  text("Gently tap to release the fragrance...", width / 2, height / 2);
  instructionAlpha = 150 + 100 * sin(frameCount * 0.03);
  pop();
}

class FlowerParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-0.8, 0.8);
    this.vy = random(-1.2, 1.2);

    this.alpha = 255;
    // ピンク、ラベンダー、淡いイエローに加えて、少し濃いピンクも混ぜて華やかに
    this.color = random() < 0.2
      ? color(255, random(150, 180), random(190, 220))
      : color(random(230, 255), random(180, 220), random(210, 250));
    this.size = random(10, 30);

    // 形状のランダム (0:丸, 1:桜, 2:ユリ風)
    this.type = floor(random(3));
    this.rotationSpeed = random(-0.02, 0.02);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    // 0.8 → 0.4 にして、花が見える時間を約2倍に
    this.alpha -= 0.4;

    this.size += 0.05;
  }

  show() {
    fill(red(this.color), green(this.color), blue(this.color), this.alpha);
    push();
    translate(this.x, this.y);
    rotate(frameCount * this.rotationSpeed);

    if (this.type === 0) {
      ellipse(0, 0, this.size);
    } else if (this.type === 1) {
      for (let a = 0; a < TWO_PI; a += TWO_PI / 5) {
        let hx = cos(a) * this.size / 2.5;
        let hy = sin(a) * this.size / 2.5;
        ellipse(hx, hy, this.size / 1.5, this.size / 1.2);
      }
    } else {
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
