let _smileP5 = null;
let _capture = null;
let _game = null;

// objectdetect (make sure objectdetect.js + objectdetect.frontalface.js are loaded)
let _detector = null;
const _clf = objectdetect.frontalface;

window.startSmileGame = function startSmileGame({
  parent = document.body,
  width = 960,
  height = 540,
  onExit = null
} = {}) {
  if (_smileP5) return;

  const parentEl =
    typeof parent === "string" ? document.getElementById(parent) || document.querySelector(parent) : parent;

  _smileP5 = new p5((p) => {
    let buf; // offscreen canvas for detector
    const vw = 320, vh = 240;

    // Global key fallback (works even if canvas loses focus)
    const keydownHandler = (e) => {
      if (!_game) return;
      // Prevent other sketches from seeing these keys
      if (e.key === 'r' || e.key === 'R') e.preventDefault();
      if (e.key === 'r' || e.key === 'R') _game.restart();
    };

    p.setup = function () {
      const c = p.createCanvas(width, height);
      if (parentEl) c.parent(parentEl);

      // Make canvas focusable so p5's keyPressed can fire
      c.elt.setAttribute('tabindex', '0');
      c.elt.style.outline = 'none';
      c.elt.focus();

      // Also listen at window level as a robust fallback
      window.addEventListener('keydown', keydownHandler, { passive: false });

      // Webcam
      _capture = p.createCapture({
        video: { facingMode: "user", width: { ideal: vw }, height: { ideal: vh } },
        audio: false
      });
      _capture.size(vw, vh);
      _capture.hide();

      // Offscreen buffer to feed detector
      buf = p.createGraphics(vw, vh);

      // Detector (expects width/height used for images we feed it)
      _detector = new objectdetect.detector(vw, vh, 1.2, _clf);

      // Game
      _game = new HeadPong(p, {
        videoW: vw,
        videoH: vh,
        onExit: () => {
          // Clean up the window listener before leaving
          window.removeEventListener('keydown', keydownHandler, { passive: false });
          // Delegate to caller, or at least stop the game
          if (typeof onExit === 'function') onExit();
          else window.stopSmileGame();
        }
      });
    };

    p.draw = function () {
      p.background(18);

      // Draw webcam preview (left panel)
      const previewW = width * 0.35;
      const previewH = previewW * (vh / vw);
      p.push();
      p.translate(20, 20);
      p.image(_capture, 0, 0, previewW, previewH);
      p.noFill(); p.stroke(255, 190); p.rect(0, 0, previewW, previewH);

      // Run detector on current frame
      buf.image(_capture, 0, 0, vw, vh);
      const faces = _detector.detect(buf.elt);

      // Draw detected face box on preview
      if (faces && faces.length) {
        const f = faces[0];
        const sx = previewW / vw, sy = previewH / vh;
        p.noFill(); p.stroke(0, 255, 255); p.strokeWeight(2);
        p.rect(f[0] * sx, f[1] * sy, f[2] * sx, f[3] * sy);
      }
      p.pop();

      // Feed head X (if any) to the game
      let faceCenterX = null;
      if (faces && faces.length) faceCenterX = faces[0][0] + faces[0][2] / 2;

      _game.update(faceCenterX);
      _game.draw();
    };

    // p5 key handler (works when canvas has focus)
    p.keyPressed = function () {
      if (!_game) return;
      if (p.key === 'r' || p.key === 'R') _game.restart();
    };

    p.mousePressed = function () {
      if (_game) _game.mousePressed();
    };
  });
};

window.stopSmileGame = function stopSmileGame() {
  try {
    if (_capture) { _capture.remove(); _capture = null; }
    if (_smileP5) { _smileP5.remove(); _smileP5 = null; }
    _detector = null;
    _game = null;
  } catch (e) {
    console.warn("Stopping Head-Pong failed:", e);
  }
};

// Toggle Game Mode function (HeadPong vs Dodge)
function toggleGameMode() {
  currentGameMode = (currentGameMode === 'headpong') ? 'dodge' : 'headpong';
  console.log('Game mode: ' + currentGameMode);  // Debugging
  window.stopSmileGame();
  window.startSmileGame();
}


class HeadPong {
  constructor(p, { videoW, videoH, onExit }) {
    this.p = p;
    this.videoW = videoW;
    this.videoH = videoH;
    this.onExit = onExit;

    // Arena (right panel)
    this.ax = p.width * 0.40;
    this.ay = 20;
    this.aw = p.width - this.ax - 20;
    this.ah = p.height - 40;

    // Paddle
    this.pw = 160;
    this.ph = 14;
    this.px = this.ax + (this.aw - this.pw) * 0.5;
    this.py = this.ay + this.ah - 30;

    // Paddle overhang still allowed (good for easy corner saves)
    this.expansionLeft  = 80;   // ← left bias if you want
    this.expansionRight = 40;

    // Ball settings
    this.br = 10;
    this.ballPadding = 2;       // tiny clearance from walls
    this.maxVX = 5;
    this.maxVY = 5;
    this.follow = 0.20;

    // Multi-balls
    this.balls = [];
    this._resetToSingleSlowBall();

    // Scoring
    this.score = 0;
    this.best = 0;
    this.nextSpawnAt = 3;

    // Face hint
    this.hasFace = false;
    this.faceLostFrames = 0;
  }

  // ---------- RANGES ----------
  // Paddle reachable range (can overhang)
  _rangeLeft()  { return this.ax - this.expansionLeft; }
  _rangeRight() { return this.ax + this.aw - this.pw + this.expansionRight; }

  // Ball may NOT leave the arena (even if paddle can)
  _ballMinX() {
    const spanMin  = this._rangeLeft() + this.br + this.ballPadding;
    const arenaMin = this.ax + this.br + this.ballPadding;
    return Math.max(spanMin, arenaMin);
  }
  _ballMaxX() {
    const spanMax  = this._rangeRight() + this.pw - this.br - this.ballPadding;
    const arenaMax = this.ax + this.aw      - this.br - this.ballPadding;
    return Math.min(spanMax, arenaMax);
  }

  _randBallColor() {
    return this.p.color(this.p.random(100,255), this.p.random(100,255), this.p.random(100,255));
  }

  _makeSlowBall(centerX, centerY) {
    // spawn inside safe horizontal range
    const cx = this._clamp(centerX, this._ballMinX(), this._ballMaxX());
    return {
      x: cx,
      y: centerY,
      dx: (Math.random() < 0.5 ? -1 : 1) * this.p.random(1.4, 2.2),
      dy: this.p.random(2.2, 3.0),
      col: this._randBallColor()
    };
  }

  _resetToSingleSlowBall() {
    // center within safe range
    const cx = (this._ballMinX() + this._ballMaxX()) * 0.5;
    const cy = this.ay + this.ah * 0.35;
    this.balls = [{
      x: cx,
      y: cy,
      dx: (Math.random() < 0.5 ? -1 : 1) * 2.0,
      dy: 3.0,
      col: this.p.color(255, 220, 0)
    }];
  }

  restart() {
    this.score = 0;
    this.nextSpawnAt = 6;
    this._resetToSingleSlowBall();
  }

  exit() {
    if (typeof this.onExit === 'function') this.onExit();
  }

  update(faceCenterX) {
    // Paddle target from head X (keep your mapping / bias if you had one)
    if (typeof faceCenterX === 'number') {
      this.hasFace = true;
      this.faceLostFrames = 0;

      const t = this.p.constrain(faceCenterX / this.videoW, 0, 1);
      const minX = this._rangeLeft();
      const maxX = this._rangeRight();
      const target = minX + t * (maxX - minX);

      this.px += (target - this.px) * this.follow;
      this.px = this._clamp(this.px, minX, maxX);
    } else {
      this.faceLostFrames++;
      if (this.faceLostFrames > 15) this.hasFace = false;
    }

    // ---- Balls (hard-clamped to arena) ----
    const minBallX = this._ballMinX();
    const maxBallX = this._ballMaxX();
    const topY   = this.ay + this.br;
    const floorY = this.ay + this.ah - this.br;
    let missed = false;

    for (const ball of this.balls) {
      ball.x += ball.dx;
      ball.y += ball.dy;

      // Left/right: bounce inside arena bounds
      if (ball.x < minBallX) { ball.x = minBallX; ball.dx *= -1; }
      if (ball.x > maxBallX) { ball.x = maxBallX; ball.dx *= -1; }

      // Top bounce
      if (ball.y < topY) { ball.y = topY; ball.dy *= -1; }

      // Paddle collision
      const withinX = ball.x >= this.px && ball.x <= this.px + this.pw;
      const withinY = (ball.y + this.br >= this.py) && (ball.y < this.py + this.ph);
      if (withinX && withinY) {
        ball.y  = this.py - this.br;
        ball.dy = -Math.abs(ball.dy);
        this.score++;
        this.best = Math.max(this.best, this.score);

        const hitT = (ball.x - this.px) / this.pw - 0.5;
        ball.dx += hitT * 0.9;
        ball.dx = this._clamp(ball.dx, -this.maxVX, this.maxVX);
        ball.dy = this._clamp(ball.dy, -this.maxVY, this.maxVY);
      }

      // Bottom: miss (clamp to floor so it can't fall off-screen)
      if (ball.y > floorY) { ball.y = floorY; missed = true; }

      // Final safety clamp (handles big dt spikes)
      ball.x = this._clamp(ball.x, minBallX, maxBallX);
      ball.y = this._clamp(ball.y, topY,     floorY);
    }

    if (missed) {
      this._resetToSingleSlowBall();
      this.score = 0;
      this.nextSpawnAt = 6;
    }

    // Spawn more balls as score climbs
    if (this.score >= this.nextSpawnAt) {
      const cx = (this._ballMinX() + this._ballMaxX()) * 0.5;
      const cy = this.ay + this.ah * 0.35;
      this.balls.push(this._makeSlowBall(cx, cy));
      this.nextSpawnAt += 5;
    }
  }

  draw() {
    const p = this.p;

    // Arena
    p.push();
    p.noStroke();
    p.fill(24);
    p.rect(this.ax, this.ay, this.aw, this.ah, 10);

    // Subtle scanlines
    p.fill(36);
    const stripeH = 10;
    const offset = (p.frameCount % stripeH);
    for (let y = this.ay + offset; y < this.ay + this.ah; y += stripeH) {
      p.rect(this.ax, y, this.aw, 2);
    }

    // Paddle
    p.fill(220);
    p.rect(this.px, this.py, this.pw, this.ph, 6);

    // Balls
    for (const ball of this.balls) {
      p.fill(ball.col);
      p.ellipse(ball.x, ball.y, this.br * 2, this.br * 2);
    }

    // HUD
    p.fill(255);
    p.textSize(16);
    p.textAlign(p.LEFT, p.TOP);
    p.text("Head-Pong — move your HEAD left/right to move the paddle", this.ax + 10, this.ay + 8);
    p.text(`Score: ${this.score}   Best: ${this.best}`, this.ax + 10, this.ay + 30);
    p.text("R to Restart", this.ax + 10, this.ay + 52);

    // Face status
    p.textAlign(p.RIGHT, p.TOP);
    p.fill(this.hasFace ? p.color(0, 200, 120) : p.color(220, 80, 60));
    p.text(this.hasFace ? "Face: detected" : "Face: not found (step closer / add light)", this.ax + this.aw - 10, this.ay + 8);

    p.pop();
  }

  mousePressed() {
    this.restart();
  }

  _clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
}