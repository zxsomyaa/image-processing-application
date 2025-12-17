let currentGameMode = 'headpong'; // Default to HeadPong mode
let modeBtn = null; // Button to toggle between game modes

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

    const keydownHandler = (e) => {
      if (!_game) return;
      if (e.key === 'r' || e.key === 'R') e.preventDefault();
      if (e.key === 'r' || e.key === 'R') _game.restart();
    };

    p.setup = function () {
      const c = p.createCanvas(width, height);
      const gameDiv = document.getElementById("gameCanvas");
      if (gameDiv) c.parent(gameDiv); // Ensure the canvas is added to the proper div

      // Make canvas focusable so p5's keyPressed can fire
      c.elt.setAttribute('tabindex', '0');
      c.elt.style.outline = 'none';
      c.elt.focus();

      window.addEventListener('keydown', keydownHandler, { passive: false });

      _capture = p.createCapture({
        video: { facingMode: "user", width: { ideal: vw }, height: { ideal: vh } },
        audio: false
      });
      _capture.size(vw, vh);
      _capture.hide();

      buf = p.createGraphics(vw, vh);
      _detector = new objectdetect.detector(vw, vh, 1.2, _clf);

      // Initialize the selected game mode
      if (currentGameMode === 'headpong') {
        _game = new HeadPong(p, {
          videoW: vw,
          videoH: vh,
          onExit: () => {
            window.removeEventListener('keydown', keydownHandler, { passive: false });
            if (typeof onExit === 'function') onExit();
            else window.stopSmileGame();
          }
        });

        // Show the button when in HeadPong mode
        const buttonContainer = document.getElementById("buttonContainer");
        if (!modeBtn) {
          modeBtn = document.createElement("button");
          modeBtn.id = 'toggleGameModeBtn';
          modeBtn.style.padding = '8px 14px';
          modeBtn.style.cursor  = 'pointer';
          modeBtn.innerHTML = "Switch to DodgeBall Game";
          modeBtn.addEventListener('click', toggleGameMode);
          buttonContainer.appendChild(modeBtn);
        }

        // Add exit button for HeadPong mode
        renderExitButton();  // Call to render the exit button

      } else if (currentGameMode === 'dodge') {
        _game = new DodgeGame(p, {
          videoW: vw,
          videoH: vh,
          onExit: () => {
            window.removeEventListener('keydown', keydownHandler, { passive: false });
            if (typeof onExit === 'function') onExit();
            else window.stopSmileGame();
          }
        });

        // Hide the button when in Dodge mode
        const buttonContainer = document.getElementById("buttonContainer");
        if (modeBtn) {
          buttonContainer.innerHTML = ''; // Clear the button
        }

        // Add exit button for Dodge mode
        renderExitButton();  // Call to render the exit button
      }
    };

    p.draw = function () {
      p.background(18);

      const previewW = width * 0.35;
      const previewH = previewW * (vh / vw);
      p.push();
      p.translate(20, 20);
      p.image(_capture, 0, 0, previewW, previewH);
      p.noFill();
      p.stroke(255, 190);
      p.rect(0, 0, previewW, previewH);

      buf.image(_capture, 0, 0, vw, vh);
      const faces = _detector.detect(buf.elt);

      if (faces && faces.length) {
        const f = faces[0];
        const sx = previewW / vw, sy = previewH / vh;
        p.noFill();
        p.stroke(0, 255, 255);
        p.strokeWeight(2);
        p.rect(f[0] * sx, f[1] * sy, f[2] * sx, f[3] * sy);
      }
      p.pop();

      let faceCenterX = null;
      if (faces && faces.length) faceCenterX = faces[0][0] + faces[0][2] / 2;

      _game.update(faceCenterX);
      _game.draw();
    };

    p.keyPressed = function () {
      if (!_game) return;
      if (p.key === 'r' || p.key === 'R') _game.restart();
    };

    p.mousePressed = function () {
      if (_game && typeof _game.mousePressed === 'function') {
        _game.mousePressed();
      }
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

// Function to render the exit button for each mode
function renderExitButton() {
  const container = document.getElementById('buttonContainer');
  if (!container) return;

  // Clear any existing buttons before adding new ones
  container.innerHTML = '';

  // Create the button only when in the respective game mode
  const exitBtn = document.createElement('button');
  exitBtn.textContent = 'Exit to Main Page';  // Button text
  exitBtn.style.padding = '8px 14px';
  exitBtn.style.cursor = 'pointer';
  exitBtn.addEventListener('click', () => {
    window.location.href = '/';  // Navigate to the main page when the button is clicked
  });

  const switchToDodgeBtn = document.createElement('button');
  switchToDodgeBtn.textContent = 'Switch to Dodge Game';  // Button text
  switchToDodgeBtn.style.padding = '8px 14px';
  switchToDodgeBtn.style.cursor = 'pointer';
  switchToDodgeBtn.addEventListener('click', () => {
    currentGameMode = 'dodge'; // Switch to dodge mode
    window.stopSmileGame();
    window.startSmileGame();
  });

  container.appendChild(exitBtn);  // Add the exit button to the container
  container.appendChild(switchToDodgeBtn);  // Add the switch to dodge button to the container
}