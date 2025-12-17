class DodgeGame {
  constructor(p, { videoW, videoH, onExit }) {
    this.p = p;
    this.videoW = videoW;
    this.videoH = videoH;
    this.onExit = onExit;

    this.player = { x: p.width / 2, y: p.height - 30, size: 30 };
    this.fallingObjects = [];
    this.score = 0;
    this.gameOver = false;
    this.restartButton = null;

    // Setup webcam capture
    this._capture = p.createCapture({
      video: { facingMode: "user", width: { ideal: videoW }, height: { ideal: videoH } },
      audio: false
    });
    this._capture.size(videoW, videoH);
    this._capture.hide();
  }

  restart() {
    this.score = 0;
    this.fallingObjects = [];
    this.gameOver = false;
    this.player.x = this.p.width / 2;
    this.player.y = this.p.height - 30;

    // Remove restart button if present
    if (this.restartButton) {
      this.restartButton.remove();
      this.restartButton = null;
    }
  }

  exit() {
    if (typeof this.onExit === 'function') this.onExit();
  }

  update(faceCenterX) {
    if (this.gameOver) return;

    // Player movement from head X
    if (typeof faceCenterX === 'number') {
      const t = this.p.constrain(faceCenterX / this.videoW, 0, 1);
      this.player.x = this.p.map(t, 0, 1, 0, this.p.width - this.player.size);
    }

    // Add new falling object every 30 frames
    if (this.p.frameCount % 30 === 0 && !this.gameOver) {
      if (this.fallingObjects.length < 10) {
        const x = this.p.random(this.p.width);
        const color = this.p.color(this.p.random(255), this.p.random(255), this.p.random(255));
        this.fallingObjects.push({ x: x, y: 0, size: 30, color: color });
      }
    }

    // Move falling objects and check for collisions
    for (let i = this.fallingObjects.length - 1; i >= 0; i--) {
      let obj = this.fallingObjects[i];
      obj.y += 5; // Speed of falling objects

      // Check for collision with player
      if (this.p.dist(this.player.x + this.player.size / 2, this.player.y, obj.x + obj.size / 2, obj.y) < (this.player.size / 2 + obj.size / 2)) {
        this.gameOver = true;
        this.addRestartButton();
      }

      // Remove off-screen objects
      if (obj.y > this.p.height) {
        this.fallingObjects.splice(i, 1);
        this.score++;
      }
    }

    // Add more falling objects if score is above 5 (Level 2)
    if (this.score > 5 && this.fallingObjects.length < 15) {
      const x = this.p.random(this.p.width);
      const color = this.p.color(this.p.random(255), this.p.random(255), this.p.random(255)); 
      this.fallingObjects.push({ x: x, y: 0, size: 30, color: color });
    }
  }

  addRestartButton() {
    if (!this.restartButton) {
      this.restartButton = this.p.createButton('Restart');
      this.restartButton.position(this.p.width / 2 - 50, this.p.height / 2 + 50);
      this.restartButton.mousePressed(() => {
        this.restart();
      });
    }
  }

  draw() {
    // Draw the player
    this.p.fill(255, 0, 0);
    this.p.noStroke();
    this.p.rect(this.player.x, this.player.y, this.player.size, this.player.size);

    // Draw falling objects with their respective colors
    this.p.fill(255);
    for (let obj of this.fallingObjects) {
      this.p.fill(obj.color);
      this.p.ellipse(obj.x, obj.y, obj.size, obj.size);
    }

    // Draw the score on the right-hand side of the screen
    this.p.fill(255);
    this.p.textSize(20);
    this.p.textAlign(this.p.RIGHT, this.p.TOP);
    this.p.text("Score: " + this.score, this.p.width - 10, 10);

    // Display instructions on the right-hand side
    this.p.fill(255);
    this.p.textSize(20);
    this.p.textAlign(this.p.LEFT);
    this.p.text("Instructions : ", this.p.width * 0.6, 40); // Title for instructions
    this.p.textSize(16);
    this.p.text("This game consists of 2 levels and the second level ", this.p.width * 0.6, 60);
    this.p.text("will start once your score is above 5", this.p.width * 0.6, 80); // Adjust to the right side
    this.p.text("Dodge the Falling Objects!", this.p.width * 0.6, 100); // Adjust to the right side
    this.p.text("Use your head to move left/right.", this.p.width * 0.6, 120);
      
    if (this.score > 5) {
      this.p.textSize(14);
      this.p.text("Level 2 Unlocked: More falling objects!", this.p.width * 0.6, 140);
    }

    // Game over message
    if (this.gameOver) {
      this.p.fill(255, 0, 0); // Red color
      this.p.textSize(40);
      this.p.textAlign(this.p.CENTER, this.p.CENTER);
      this.p.text("You Lost!", this.p.width / 2, this.p.height / 2);
    }
  }
}