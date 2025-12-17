/**
 * Commentary:
 * 
 * The project focuses on creating an interactive game that leverages real-time webcam input and image processing techniques. Players control the game using head movements, with real-time video effects like thresholding and color space conversions.
 * 
 * 1. **Image Thresholding**:
 *    The game splits the image into its red, green, and blue (RGB) channels and applies thresholding to each, allowing better feature isolation. Dynamic sliders give users control over the thresholds, offering practical applications in object detection and facial recognition.
 * 
 * 2. **Challenges**:
 *    The main challenge was balancing smooth face detection with a seamless gameplay experience. Processing both the webcam feed and live video for multiple effects strained performance. Optimization steps helped reduce lag. Additionally, transitioning smoothly between game modes, such as HeadPong to Dodge, required careful game state and UI management.
 * 
 * 3. **Success and Future Plans**:
 *    The project achieved its core objectives: implementing real-time face detection and webcam-based interaction. The game interface is functional, and performance optimization addressed lag. Future plans include enhancing face detection accuracy, reducing latency, and improving the UI. Multiplayer functionality and machine learning models for face detection are potential next steps.
 * 
 * 4. **Extension and Unique Idea**:
 *    - A standout feature of this project is the **face-detection-based input mechanism**. The game uses real-time webcam input to track the player’s head movements and control the paddle in HeadPong or dodge objects in the Dodge game, offering an immersive experience without traditional game controllers. This is a unique and engaging way to interact with games, making it more accessible and intuitive, especially for users with physical disabilities.
 *    - The idea of using face-detection as a game control method opens up many possibilities for future projects, such as integrating different facial expressions as triggers for in-game actions, making it adaptable to users with various needs. In addition to this, I implemented extensions to enhance the gaming experience: 
 * 
 *    Extensions include:
 *    - **Hearts on Eyes + Smile**: Adds heart-shaped images over the user's eyes and a smile effect, enhancing visual appeal.
 *    - **Floating Heart Crown**: Displays a crown of hearts above the user's head that reacts to movements.
 *    - **Kaleidoscope**: A dynamic kaleidoscope filter that changes with the user’s movements.
 *    - **Speech Bubble**: Users can input text, which appears in a speech bubble above their head, adding interactivity.
 *    - **Teary Eyes**: Adds animated teardrops when triggered, offering humorous or emotional feedback.
 * 
 * 5. **Future Possibilities**:
 *    Future developments could include detecting more facial expressions, like happiness or sadness, and adjusting the game’s responses accordingly. Adding **multiplayer** functionality would also make the game more competitive and social, allowing multiple players to interact via their webcams.
 * 
 * **Conclusion**:
 *    This project successfully combines real-time image processing, face detection, and interactive gameplay into a unique and immersive experience. With further development, such as multiplayer and new facial-based interactions, it holds great potential for expansion.
 */

var w = 160;
var h = 120;

let mainCanvas;

var captureImageButton;
var recaptureImageButton;

var reddThresholdSliderSlider;
var greennThresholdSlider;
var blueeThresholdSlider;

var colourrSpaceOneSlider;
var colourrSpaceTwoSlider;

var video;

var redChannel;
var greenChannel;
var blueChannel;

var reddThresholdSlider;
var greennThreshold;
var blueeThreshold;

var colourrSpaceOne;
var colourrSpaceTwo;

var colourrSpaceOneThreshold;
var colourrSpaceTwoThreshold;

var detector;
var classifier = objectdetect.frontalface;
var detectionImage;
var faces;

var toggleeGreyscale = false;
var toggleeColourConversion = false;
var toggleeBlur = false;
var toggleePixelate = false;
var toggleeExtension = false;
var toggleeKaleidoscope = false;
let toggleeSnow = false;
let snowflakes = []; //

let userSpeech = "Hello!";  // default text
let inputBox;

var heartImage, heartSmileImage , tearImage ;

var faceExtMode = 5; // 5 = eyes+smile hearts, 6 = floating hearts only
window.SMILE_ACTIVE = false;

function preload() {
  heartImage = loadImage("assets/heart.png");
  heartSmileImage = loadImage("assets/smile.png");
  tearImage = loadImage("assets/tearImage.png");
}
function setup() {
  createCanvas(w * 3, h * 6);   // make sure you create the canvas first
  buildFiltersUI();

  // Label below the canvas
  createDiv("Enter text to appear in the bubble, then press 8:")
    .position(10, height + 5)
    .style("font-size", "14px")
    .style("color", "#000");

  // Input box for user text
  inputBox = createInput("Hello!");
  inputBox.position(10, height + 25);  // just below the label
  inputBox.input(() => {
    userSpeech = inputBox.value();
  });
}
    

function buildFiltersUI() {
  // canvas
  mainCanvas = createCanvas(w * 6, h * 6);
  mainCanvas.id('filters-canvas');
  pixelDensity(1);

  // sliders
  reddThresholdSliderSlider = createSlider(0, 255, 125);
  reddThresholdSliderSlider.position(25, (h * 2) + 10);

  greennThresholdSlider = createSlider(0, 255, 125);
  greennThresholdSlider.position(w + 25, (h * 2) + 10);

  blueeThresholdSlider = createSlider(0, 255, 125);
  blueeThresholdSlider.position(w * 2 + 25, (h * 2) + 10);

  colourrSpaceOneSlider = createSlider(0, 255, 125);
  colourrSpaceOneSlider.position(w + 25, (h * 4) + 10);

  colourrSpaceTwoSlider = createSlider(0, 255, 125);
  colourrSpaceTwoSlider.position(w * 2 + 25, (h * 4) + 10);
   
    
  // capture buttons
  captureImageButton = createButton('Take a screenshot!');
  captureImageButton.position(w * 3 + 15, 40);
  captureImageButton.mousePressed(freezeeVideo);

  recaptureImageButton = createButton('Retake screenshot');
  recaptureImageButton.position(w * 3 + 15, 70);
  recaptureImageButton.mousePressed(unfreezeeVideo);

  // Play Smile/Head-Pong Game button
  createButton('EXTENSION : Play Head Pong & Dogde Game')
    .position(w * 3 + 10, 100)
    .mousePressed(() => {
      if (window.SMILE_ACTIVE) return;
      window.SMILE_ACTIVE = true;
      // stop filters sketch & remove its elements
      noLoop();
      if (video) { video.remove(); video = null; }
      if (detectionImage) { detectionImage.remove(); detectionImage = null; }
      if (mainCanvas) { mainCanvas.remove(); mainCanvas = null; }
      removeElements(); // removes sliders/buttons we just created

      // mount game target
      const gameDiv = createDiv('').id('smile-area');

      // start game with an exit callback
      if (typeof startSmileGame === 'function') {
        startSmileGame({
          parent: 'smile-area',
          onExit: () => {
            // tear down game
            if (typeof stopSmileGame === 'function') stopSmileGame();
            const area = document.getElementById('smile-area');
            if (area) area.remove();
            window.SMILE_ACTIVE = false;

            // rebuild filters UI and resume drawing
            buildFiltersUI();
            loop();
          }
        });
      } else {
        console.error('startSmileGame() not found. Include smilegame.js BEFORE sketch.js');
      }
    });

  // camera & face detector for filters
  video = createCapture(VIDEO);
  video.size(w, h);
  video.hide();

  setupDetect();

  loop(); // ensure draw() runs
}

function draw() {
  if (window.SMILE_ACTIVE) return;  // do nothing while the game is active

  // Clear background each frame
  background(255);


  image(video, 0, 0, w, h);
  fill(0); textSize(15);
  text("Webcam Image", 0, h - 4);

  applyGrayscaleAndBrightnessFilter();
  text("Grayscalescale + Brightness", w, h - 4);

  // ======================
  // Row 2 — R/G/B channels
  // ======================
  applyRedChannelFilter();
  text("Red Channel", 0, h * 2 - 4);

  applyGreenChannelFilter();
  text("Green Channel", w, h * 2 - 4);

  applyBlueChannelFilter();
  text("Blue Channel", w * 2, h * 2 - 4);

  // ======================
  // Row 3 — Thresholds
  // ======================
  reddThresholdSliderFilter();
  text("Red Threshold Channel", 0, h * 3 - 4);

  greennThresholdFilter();
  text("Green Threshold Channel", w, h * 3 - 4);

  blueeThresholdFilter();
  text("Blue Threshold Channel", w * 2, h * 3 - 4);

  // ======================
  // Row 4 — Face Detect OR Kaleidoscope
  // ======================
// --- Face Detect always in its slot (row 4) ---
image(video, 0, h * 3, w, h);
faceDetect();
fill(0);
textSize(15);
text("web cam", 0, h * 4 - 4);
text("Face detection", 0, h * 5 - 4);

// --- Kaleidoscope in its own slot (row 5, same row as bubble) ---
if (toggleeKaleidoscope) {
  const src = video.get(0, 0, w, h);
  const kImg = applyKaleidoscopeFilter(src);
  image(kImg, 0, h * 4, w, h);
  fill(0);
  textSize(15);
  text("Kaleidoscope", 0, h * 5 - 4);
}

  // Middle / right tiles
  colourrSpaceOneFilter();
  text("Colour Space One", w, h * 4 - 4);

  colourrSpaceTwoFilter();
  text("Colour Space Two", w * 2, h * 4 - 4);

  // ======================
  // Row 5 — Colour Space Thresholds
  // ======================
  colourrSpaceOneThresholdFilter();
  text("Colour Space One threshold", w, h * 5 - 4);

  colourrSpaceTwoThresholdFilter();
  text("Colour Space Two threshold", w * 2, h * 5 - 4);

  // ======================
  // Help / Instructions
  // ======================
  fill(0);
  textSize(15);

  // Filters (left side)
  let baseY = h * 5 + 17;
  text("Press 1 - 4 for Filters:", 0, baseY);
  text("1: Greyscale",             0, baseY + 15);
  text("2: Color Converted",       0, baseY + 30);
  text("3: Blur",                  0, baseY + 45);
  text("4: Pixelated",             0, baseY + 60);

  // Extensions (beside filters)
  let extX = w * 1.2;
  text("EXTENSIONS (5–9):",         extX, baseY);
  text("5: Hearts on eyes + smile", extX, baseY + 15);
  text("6: Floating heart crown",   extX, baseY + 30);
  text("7: Kaleidoscope",           extX, baseY + 45);
  text("8: Speech Bubble",          extX, baseY + 60);
  text("9: Teary Eyes",           extX, baseY + 75);

  // Snapshot / Game (far right)
    
  let infoX = w * 3;
  text("SOMYA MEHTA GRAPHICS PROGRAMMING FINAL SUBMISSION", infoX, 25);    
  text("Press 'Take a Snapshot!' to take a picture", infoX, 140);
  text("Press 'Retake Snapshot' to go back to live video", infoX, 160);
  text("Press 'Play Head Pong & Dogde Game' to play the game", infoX, 180);
}

// Lens distortion effect function (distortion filter)

function freezeeVideo(){ if (video) video.pause(); if (detectionImage) detectionImage.pause(); }
function unfreezeeVideo(){ if (video) video.play(); if (detectionImage) detectionImage.play(); }

function applyGrayscaleAndBrightnessFilter() {
  const img = createImage(video.width, video.height);
  img.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  img.loadPixels();
  for (let x = 0; x < img.width; x++) {
    for (let y = 0; y < img.height; y++) {
      const index = (y * img.width + x) * 4;
      let r = img.pixels[index + 0];
      let g = img.pixels[index + 1];
      let b = img.pixels[index + 2];
      r = min(r * 1.2, 255);
      g = min(g * 1.2, 255);
      b = min(b * 1.2, 255);
      const Grayscale = (r + g + b) / 3;
      img.pixels[index + 0] = Grayscale;
      img.pixels[index + 1] = Grayscale;
      img.pixels[index + 2] = Grayscale;
      img.pixels[index + 3] = 255;
    }
  }
  img.updatePixels();
  image(img, w, 0, w, h);
}

function applyRedChannelFilter() {
  const img = createImage(video.width, video.height);
  img.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  img.loadPixels();
  for (let x = 0; x < img.width; x++) {
    for (let y = 0; y < img.height; y++) {
      const index = (y * img.width + x) * 4;
      const r = img.pixels[index + 0];
      img.pixels[index + 0] = r;
      img.pixels[index + 1] = 0;
      img.pixels[index + 2] = 0;
      img.pixels[index + 3] = 255;
    }
  }
  img.updatePixels();
  image(img, 0, h, w, h);
}

function applyGreenChannelFilter() {
  const img = createImage(video.width, video.height);
  img.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  img.loadPixels();
  for (let x = 0; x < img.width; x++) {
    for (let y = 0; y < img.height; y++) {
      const index = (y * img.width + x) * 4;
      const g = img.pixels[index + 1];
      img.pixels[index + 0] = 0;
      img.pixels[index + 1] = g;
      img.pixels[index + 2] = 0;
      img.pixels[index + 3] = 255;
    }
  }
  img.updatePixels();
  image(img, w, h, w, h);
}

function applyBlueChannelFilter() {
  const img = createImage(video.width, video.height);
  img.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  img.loadPixels();
  for (let x = 0; x < img.width; x++) {
    for (let y = 0; y < img.height; y++) {
      const index = (y * img.width + x) * 4;
      const b = img.pixels[index + 2];
      img.pixels[index + 0] = 0;
      img.pixels[index + 1] = 0;
      img.pixels[index + 2] = b;
      img.pixels[index + 3] = 255;
    }
  }
  img.updatePixels();
  image(img, w * 2, h, w, h);
}

function reddThresholdSliderFilter() {
  reddThresholdSlider = createImage(video.width, video.height);
  reddThresholdSlider.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  reddThresholdSlider.loadPixels();
  var t = reddThresholdSliderSlider.value();
  for (var x = 0; x < reddThresholdSlider.width; x++) {
    for (var y = 0; y < reddThresholdSlider.height; y++) {
      var index = (y * reddThresholdSlider.width + x) * 4;
      var r = reddThresholdSlider.pixels[index + 0];
      var Grayscale = (r > t) ? 255 : 0;
      reddThresholdSlider.pixels[index + 0] = Grayscale;
      reddThresholdSlider.pixels[index + 1] = 0;
      reddThresholdSlider.pixels[index + 2] = 0;
      reddThresholdSlider.pixels[index + 3] = 255;
    }
  }
  reddThresholdSlider.updatePixels();
  image(reddThresholdSlider, 0, h * 2, w, h);
}

function greennThresholdFilter() {
  greennThreshold = createImage(video.width, video.height);
  greennThreshold.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  greennThreshold.loadPixels();
  var t = greennThresholdSlider.value();
  for (var x = 0; x < greennThreshold.width; x++) {
    for (var y = 0; y < greennThreshold.height; y++) {
      var index = (y * greennThreshold.width + x) * 4;
      var g = greennThreshold.pixels[index + 1];
      var Grayscale = (g > t) ? 255 : 0;
      greennThreshold.pixels[index + 0] = 0;
      greennThreshold.pixels[index + 1] = Grayscale;
      greennThreshold.pixels[index + 2] = 0;
      greennThreshold.pixels[index + 3] = 255;
    }
  }
  greennThreshold.updatePixels();
  image(greennThreshold, w, h * 2, w, h);
}

function blueeThresholdFilter() {
  blueeThreshold = createImage(video.width, video.height);
  blueeThreshold.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  blueeThreshold.loadPixels();
  var t = blueeThresholdSlider.value();
  for (var x = 0; x < blueeThreshold.width; x++) {
    for (var y = 0; y < blueeThreshold.height; y++) {
      var index = (y * blueeThreshold.width + x) * 4;
      var b = blueeThreshold.pixels[index + 2];
      var Grayscale = (b > t) ? 255 : 0;
      blueeThreshold.pixels[index + 0] = 0;
      blueeThreshold.pixels[index + 1] = 0;
      blueeThreshold.pixels[index + 2] = Grayscale;
      blueeThreshold.pixels[index + 3] = 255;
    }
  }
  blueeThreshold.updatePixels();
  image(blueeThreshold, w * 2, h * 2, w, h);
}

// --- set a static threshold once (brightness on Y of YCbCr) ---
const T_FIXED = 128; // pick any 0..255 you like

function rgbToYcbcr(r, g, b) {
  const Y  = 0.299 * r + 0.587 * g + 0.114 * b;
  const Cb = -0.1687 * r - 0.3313 * g + 0.5 * b + 128;
  const Cr =  0.5   * r - 0.4187 * g - 0.0813 * b + 128;
  return [Y, Cb, Cr];
}

// --- now STATIC threshold filter (ignores slider) ---
// knobs for the filter look
const FILTER_STRENGTH = 0.35; // 0..1 : how strong the tint feels
const SOFT_BAND = 14;         // pixels +/- this Y range soften the transition

function clamp01(x){ return x < 0 ? 0 : (x > 1 ? 1 : x); }
function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function colourrSpaceOneFilter() {
  const out = createImage(video.width, video.height);
  out.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  out.loadPixels();

  const neonG  = [0, 255, 0];
  const yellow = [255, 255, 0];

  for (let i = 0; i < out.pixels.length; i += 4) {
    const r = out.pixels[i + 0];
    const g = out.pixels[i + 1];
    const b = out.pixels[i + 2];

    const Y = rgbToYcbcr(r, g, b)[0];

    // soft side selection: 0 → yellow, 1 → neon green (smooth around T_FIXED)
    const wSide = smoothstep(T_FIXED - SOFT_BAND, T_FIXED + SOFT_BAND, Y);

    // pick a target tint between yellow and neon green (softly)
    const targetR = lerp(yellow[0], neonG[0], wSide);
    const targetG = lerp(yellow[1], neonG[1], wSide);
    const targetB = lerp(yellow[2], neonG[2], wSide);

    // blend original -> target with fixed filter strength
    out.pixels[i + 0] = lerp(r, targetR, FILTER_STRENGTH);
    out.pixels[i + 1] = lerp(g, targetG, FILTER_STRENGTH);
    out.pixels[i + 2] = lerp(b, targetB, FILTER_STRENGTH);
    out.pixels[i + 3] = 255;
  }

  out.updatePixels();
  image(out, w, h * 3, w, h);
}

// --- now SLIDER controls the THRESHOLD value ---
function colourrSpaceOneThresholdFilter() {
  const out = createImage(video.width, video.height);
  out.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  out.loadPixels();

  // Slider sets threshold
  const t = colourrSpaceOneSlider.value();

  for (let i = 0; i < out.pixels.length; i += 4) {
    const r = out.pixels[i + 0];
    const g = out.pixels[i + 1];
    const b = out.pixels[i + 2];

    const Y = rgbToYcbcr(r, g, b)[0];

    if (Y > t) {
      out.pixels[i + 0] = 0;   // neon green
      out.pixels[i + 1] = 255;
      out.pixels[i + 2] = 0;
    } else {
      out.pixels[i + 0] = 255; // yellow
      out.pixels[i + 1] = 255;
      out.pixels[i + 2] = 0;
    }
    out.pixels[i + 3] = 255;
  }

  out.updatePixels();
  image(out, w, h * 4, w, h);  // slider-driven threshold
}


function colourrSpaceTwoFilter() {
  colourrSpaceTwo = createImage(video.width, video.height);
  colourrSpaceTwo.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  colourrSpaceTwo.loadPixels();
  for (var x=0; x<colourrSpaceTwo.width; x++){
    for (var y=0; y<colourrSpaceTwo.height; y++){
      var index = (y*colourrSpaceTwo.width + x) * 4;
      var r = colourrSpaceTwo.pixels[index + 0];
      var g = colourrSpaceTwo.pixels[index + 1];
      var b = colourrSpaceTwo.pixels[index + 2];
      let ycbcr = rgbToYcbcr(r,g,b);
      colourrSpaceTwo.pixels[index + 0] = ycbcr[0];
      colourrSpaceTwo.pixels[index + 1] = ycbcr[1];
      colourrSpaceTwo.pixels[index + 2] = ycbcr[2];
      colourrSpaceTwo.pixels[index + 3] = 255;
    }
  }
  colourrSpaceTwo.updatePixels();
  image(colourrSpaceTwo, w * 2, h * 3, w, h);
}
function rgbToYcbcr(r,g,b){
  let Y = 0.299 * r + 0.587 * g + 0.114 * b;
  let Cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  let Cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [Y, Cb, Cr];
}

function hsbToRgb(h, s, b) {
  s = constrain(s, 0, 1);
  b = constrain(b, 0, 255);

  let c = (b / 255) * s;
  let x = c * (1 - abs((h / 60) % 2 - 1));
  let m = (b / 255) - c;

  let r = 0, g = 0, bl = 0;
  if (h < 60) { r = c; g = x; bl = 0; }
  else if (h < 120) { r = x; g = c; bl = 0; }
  else if (h < 180) { r = 0; g = c; bl = x; }
  else if (h < 240) { r = 0; g = x; bl = c; }
  else if (h < 300) { r = x; g = 0; bl = c; }
  else { r = c; g = 0; bl = x; }

  return [ (r + m) * 255, (g + m) * 255, (bl + m) * 255 ];
}

function colourrSpaceTwoThresholdFilter() {
  colourrSpaceTwoThreshold = createImage(video.width, video.height);
  colourrSpaceTwoThreshold.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  colourrSpaceTwoThreshold.loadPixels();
  var t = colourrSpaceTwoSlider.value();
  for (var x = 0; x < colourrSpaceTwoThreshold.width; x++) {
    for (var y = 0; y < colourrSpaceTwoThreshold.height; y++) {
      var index = (y * colourrSpaceTwoThreshold.width + x) * 4;
      var r = colourrSpaceTwoThreshold.pixels[index + 0];
      var g = colourrSpaceTwoThreshold.pixels[index + 1];
      var b = colourrSpaceTwoThreshold.pixels[index + 2];
      let ycbcr = rgbToYcbcr(r,g,b);
      let yy = ycbcr[0] > t ? 255 : 0;
      colourrSpaceTwoThreshold.pixels[index + 0] = yy;
      colourrSpaceTwoThreshold.pixels[index + 1] = ycbcr[1];
      colourrSpaceTwoThreshold.pixels[index + 2] = ycbcr[2];
      colourrSpaceTwoThreshold.pixels[index + 3] = 255;
    }
  }
  colourrSpaceTwoThreshold.updatePixels();
  image(colourrSpaceTwoThreshold, w * 2, h * 4, w, h);
}

// ====================================================
// Kaleidoscope Filter
// ====================================================
function applyKaleidoscopeFilter(srcImg) {
  // This creates a kaleidoscopic effect by reflecting angles within a circular region.
  let w = srcImg.width;
  let h = srcImg.height;
  let centerX = w / 2;
  let centerY = h / 2;
  let segments = 6; // how many mirrored slices
  let angleStep = TWO_PI / segments;
  let newImg = createImage(w, h);

  srcImg.loadPixels();
  newImg.loadPixels();

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Convert pixel (x, y) to polar coordinates (r, theta) around the center.
      let dx = x - centerX;
      let dy = y - centerY;
      let r = sqrt(dx * dx + dy * dy);
      let theta = atan2(dy, dx);
      if (theta < 0) theta += TWO_PI;

      // Reflect the angle within one wedge to replicate it around the circle.
      let newTheta = abs((theta % (angleStep * 2)) - angleStep);

      // Convert back to Cartesian coordinates to sample from the source image.
      let srcX = centerX + r * cos(newTheta);
      let srcY = centerY + r * sin(newTheta);
      let srcXi = floor(srcX);
      let srcYi = floor(srcY);
      let destIndex = (x + y * w) * 4;

      // If it's a valid coordinate, copy that pixel from srcImg; else fill with black.
      if (srcXi >= 0 && srcXi < w && srcYi >= 0 && srcYi < h) {
        let srcIndex = (srcXi + srcYi * w) * 4;
        newImg.pixels[destIndex + 0] = srcImg.pixels[srcIndex + 0];
        newImg.pixels[destIndex + 1] = srcImg.pixels[srcIndex + 1];
        newImg.pixels[destIndex + 2] = srcImg.pixels[srcIndex + 2];
        newImg.pixels[destIndex + 3] = srcImg.pixels[srcIndex + 3];
      } else {
        newImg.pixels[destIndex + 0] = 0;
        newImg.pixels[destIndex + 1] = 0;
        newImg.pixels[destIndex + 2] = 0;
        newImg.pixels[destIndex + 3] = 255;
      }
    }
  }

  newImg.updatePixels();
  return newImg;
}

function setupDetect(){
  detectionImage = createCapture(VIDEO);
  detectionImage.size(160,120);
  detectionImage.hide();
  var scaleFactor = 1.2;
  detector = new objectdetect.detector(w, h, scaleFactor, classifier);
}
function detectFaces(video) {
  var img = createImage(w, h);
  img.copy(video, 0, 0, video.width, video.height, 0, 0, video.width, video.height);
  return detector.detect(img.canvas);
}
function faceDetect(){
  image(detectionImage,0,h*4,w,h);
  faces = detectFaces(detectionImage);
  strokeWeight(2); stroke(255); noFill();
  for (var i=0; i<faces.length; i++){
    var face=faces[i];
    if (face[4] > 4){
      rect(face[0], face[1] +h*4, face[2], face[3]);
      var faceImg = get(face[0], face[1] +h*4, face[2], face[3]);
      if(toggleeGreyscale)             applyGreyscale(faceImg);
      else if(toggleeColourConversion) applyyColourConversion(faceImg);
      else if(toggleeBlur)             applyyBlur(faceImg, 5);
      else if(toggleePixelate)         applyPixelate(faceImg);
      image(faceImg, face[0], face[1] +h*4, face[2], face[3]);
      if(toggleeExtension)             faceExtension(face);
          
    }
  }
}


function applyGreyscale(img) {
  img.loadPixels();
  for (let x = 0; x < img.width; x++) {
    for (let y = 0; y < img.height; y++) {
      const index = (x + y * img.width) * 4;
      const grey = (img.pixels[index] + img.pixels[index + 1] + img.pixels[index + 2]) / 3;
      img.pixels[index] = grey;
      img.pixels[index + 1] = grey;
      img.pixels[index + 2] = grey;
    }
  }
  img.updatePixels();
}
function applyyColourConversion(img) {
  img.loadPixels();
  for(var x = 0; x < img.width; x++){
    for(var y = 0; y < img.height; y++){
      let index = (x + y * img.width) * 4;
      img.pixels[index]     = 255 - img.pixels[index];
      img.pixels[index + 1] = 255 - img.pixels[index + 1];
      img.pixels[index + 2] = 255 - img.pixels[index + 2];
    }
  }
  img.updatePixels();
}
function applyyBlur(img) {
  var matrix = generateBlurKernel(5);
  img.loadPixels();
  for(var x = 0; x < img.width; ++x){
    for(var y = 0; y < img.height; ++y){
      var pix = ((img.width * y) + x)*4;
      var con = convolution(x, y, matrix, img);
      img.pixels[pix + 0] = con[0];
      img.pixels[pix + 1] = con[1];
      img.pixels[pix + 2] = con[2];
    }
  }
  img.updatePixels();
}
function generateBlurKernel(size){
  var m = [];
  for(var i=0;i<size;i++){
    var n = [];
    for(var j=0;j<size;j++) n.push(1/(size*size));
    m.push(n);
  }
  return m;
}
function convolution(x,y,matrix,img){
  var s = matrix.length, totalR=0, totalG=0, totalB=0, off=floor(s/2);
  for (var i = 0; i < s; i++){
    for (var j = 0; j < s; j++){
      var xloc = x + i - off;
      var yloc = y + j - off;
      var index = (xloc + img.width * yloc) * 4;
      index = constrain(index, 0, img.pixels.length - 1);
      totalR += img.pixels[index + 0] * matrix[i][j];
      totalG += img.pixels[index + 1] * matrix[i][j];
      totalB += img.pixels[index + 2] * matrix[i][j];
    }
  }
  return [totalR,totalG,totalB];
}
function applyPixelate(img) {
  img.loadPixels();
  const blockSize = 5;
  for (let x = 0; x < img.width; x += blockSize) {
    for (let y = 0; y < img.height; y += blockSize) {
      let sumR=0,sumG=0,sumB=0;
      for (let i = 0; i < blockSize; i++) {
        for (let j = 0; j < blockSize; j++) {
          const idx = ((img.width * (y + j)) + (x + i)) * 4;
          sumR += img.pixels[idx + 0];
          sumG += img.pixels[idx + 1];
          sumB += img.pixels[idx + 2];
        }
      }
      const avgR = sumR / (blockSize * blockSize);
      const avgG = sumG / (blockSize * blockSize);
      const avgB = sumB / (blockSize * blockSize);
      for (let i = 0; i < blockSize; i++) {
        for (let j = 0; j < blockSize; j++) {
          const idx = ((img.width * (y + j)) + (x + i)) * 4;
          img.pixels[idx + 0] = avgR;
          img.pixels[idx + 1] = avgG;
          img.pixels[idx + 2] = avgB;
        }
      }
    }
  }
  img.updatePixels();
}

 
function faceExtension(face){
  var aspectRatio = 1/3;

  if (faceExtMode === 5) {
    // Hearts on eyes + smile
    var leftEyeeX  = face[0] + face[2] / 4 - 7;
    var leftEyeeY  = face[1] + face[3] / 4 - 5;
    var rightEyeeX = face[0] + (3 * face[2]) / 4 - 12;
    var rightEyeeY = face[1] + face[3] / 4 - 5;

    image(heartImage, leftEyeeX ,  leftEyeeY  + h*4, face[2] * aspectRatio, face[3] * aspectRatio);
    image(heartImage, rightEyeeX, rightEyeeY + h*4, face[2] * aspectRatio, face[3] * aspectRatio);

    var mouthX = face[0];
    var mouthY = face[1] + (face[3] * 3) / 4 - 5;
    image(heartSmileImage, mouthX, mouthY + h*4, face[2], face[3] * aspectRatio);

  } else if (faceExtMode === 6) {
    // Floating heart crown only
    var crownYBase  = face[1] - face[3] * 0.35; // above head
    var crownWidth  = face[2] * 0.9;           // span across head
    var heartsCount = 5;                       // how many hearts
    var heartScale  = 0.22;                    // heart size
    var bobAmp      = 6;                       // up/down amplitude
    var bobSpeed    = 0.08;                    // bob speed

    for (let i = 0; i < heartsCount; i++) {
      var t   = i / (heartsCount - 1);                          // 0..1 across row
      var x   = face[0] + face[2] * 0.05 + t * crownWidth;
      var arch= -Math.sin((t - 0.5) * Math.PI) * (face[3] * 0.10); // slight arch
      var bob = Math.sin((frameCount * bobSpeed) + i * 0.7) * bobAmp;

      var hx = x - (face[2] * heartScale) / 2;
      var hy = crownYBase + arch + bob;
      image(heartImage, hx, hy + h*4, face[2] * heartScale, face[3] * heartScale);
    }
  }
    
    else if (faceExtMode === 8) {
        
   push();
  // Speech Bubble 💬
  let cx = face[0] + face[2] / 2;      // center x of face
  let cy = face[1] - 40 + h * 4;       // bubble above head

  // Bubble body
  fill(255);
  stroke(0);
  ellipse(cx, cy, 140, 60);  

  // Tail
  triangle(cx - 10, cy + 30, cx + 10, cy + 30, cx, cy + 45);

  // Text inside bubble
  fill(0);
  noStroke();
  textSize(16);
  textAlign(CENTER, CENTER);
  text(userSpeech, cx, cy);
  pop();        
}
    
else if (faceExtMode === 9) {
  // Crying tears 😢
  var leftEyeeX  = face[0] + face[2] / 4;
  var leftEyeeY  = face[1] + face[3] / 3;
  var rightEyeeX = face[0] + (3 * face[2]) / 4;
  var rightEyeeY = face[1] + face[3] / 3;

  noStroke();
  fill(0, 150, 255, 200); // semi-transparent blue

  // Animate vertical drop with frameCount
  var drop = (frameCount % 60) * 2; // looping drop distance

  // Left eye tears
  ellipse(leftEyeeX,  leftEyeeY + drop + h*4, 10, 20);
  ellipse(leftEyeeX + 5, leftEyeeY + drop*0.8 + h*4, 8, 15);

  // Right eye tears
  ellipse(rightEyeeX, rightEyeeY + drop + h*4, 10, 20);
  ellipse(rightEyeeX - 5, rightEyeeY + drop*0.9 + h*4, 8, 15);
}
    
}

function keyPressed() {
  if (window.SMILE_ACTIVE || window._smileP5) return;

  // Reset all filter toggles first
  toggleeGreyscale = toggleeColourConversion = toggleeBlur = toggleePixelate =
  toggleeExtension = toggleeKaleidoscope = false;

  switch (key) {
    case '0':
      console.log('0: Original camera (clear effects)');
      // keep everything off
      faceExtMode = 0;
      break;

    case '1':
      console.log('1: Greyscale');
      toggleeGreyscale = true;
      break;

    case '2':
      console.log('2: Colour Converted');
      toggleeColourConversion = true;
      break;

    case '3':
      console.log('3: Blur');
      toggleeBlur = true;
      break;

    case '4':
      console.log('4: Pixelated');
      toggleePixelate = true;
      break;

    case '5':
      console.log('5: Hearts on eyes + smile');
      faceExtMode = 5;
      toggleeExtension = true;
      break;

    case '6':
      console.log('6: Floating heart crown only');
      faceExtMode = 6;
      toggleeExtension = true;
      break;

    case '7':
      console.log('7: Kaleidoscope');
      toggleeKaleidoscope = true;
      break;

    case '8':
      console.log('8: Speech Bubble');
      faceExtMode = 8;
      toggleeExtension = true;
      break;

    case '9':
      console.log('9: Teary Eyes');
      faceExtMode = 9;
      toggleeExtension = true;
      break;

    default:
      console.log('0 for Original web camera, 1–9 for Filters/Effects');
      break;
  }
}