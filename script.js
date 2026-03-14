// ==============================
// Stars
// ==============================
const starsEl = document.getElementById("stars");
for (let i = 0; i < 100; i++) {
  const s = document.createElement("div");
  s.className = "star";
  s.style.top  = Math.random() * 100 + "vh";
  s.style.left = Math.random() * 100 + "vw";
  s.style.animationDelay = Math.random() * 3 + "s";
  starsEl.appendChild(s);
}

// ==============================
// Cover hover images
// ==============================
const hoverImg = document.getElementById("hover-img");
document.querySelectorAll("[data-img]").forEach(el => {
  el.addEventListener("mouseenter", () => {
    hoverImg.src = el.dataset.img;
    hoverImg.classList.add("show");
  });
  el.addEventListener("mouseleave", () => hoverImg.classList.remove("show"));
});

// ==============================
// Cover entrance animation
// ==============================
const lines = document.querySelectorAll(".line");
const startReadingBtn = document.getElementById("startReading");
const pilot = document.querySelector(".pilot");

lines.forEach((line, i) => {
  setTimeout(() => line.classList.add("visible"), 300 + i * 200);
});
setTimeout(() => pilot.classList.add("pop"), 1200);
setTimeout(() => startReadingBtn.classList.add("visible"), 1400);

// ==============================
// Cover → Reader transition
// ==============================
const cover  = document.getElementById("cover");
const reader = document.getElementById("reader");
const wave   = document.getElementById("waveCanvas");

startReadingBtn.addEventListener("click", () => {
  cover.classList.add("fade-out");
  setTimeout(() => {
    cover.style.display = "none";
    reader.classList.add("fade-in");
    wave.classList.add("visible");
  }, 1000);
});

// ==============================
// READER — sentences
// ==============================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const wordsContainer = document.getElementById("words");
const listenBtn = document.getElementById("listenBtn");

let listening = false;
let currentIndex = 0;
let speechEnergy = 0;
let idleTimer;
const IDLE_DELAY = 3000;

const sentences = [
  "A pilot crashes in the desert",
  "He meets a mysterious little prince",
  "The prince tells the pilot about his home",
  "where he cares for a single rose",
  "Before arriving on Earth,",
  "the prince travels to several small planets",
  "On each planet he meets an adult,",
  "obsessed with one of the following",
  "POWER",
  "NUMBERS",
  "VANITY",
  "or RULES",
  "The little prince realizes that adults have lost their imagination",
  "The little prince then heads to Earth",
  "Where he then meets a fox who teaches him about love",
  "The fox explains that the rose is special because he loves her",
  "As the pilot repairs his plane he grows close to the prince",
  "But eventually the little prince has to go back to his asteroid",
  "He lets a snake bite him so his spirit can go home",
  "leaving the pilot with a deep sense of loss and wonder"
];

const stackedWords = new Set(["power","numbers","vanity","or rules"]);

// ==============================
// Animate a normal sentence
// ==============================
function animateSentence(text) {
  wordsContainer.innerHTML = "";

  const sentence = document.createElement("div");
  sentence.className = "sentence";

  let fontSize = 120;
  sentence.style.fontSize = fontSize + "px";
  sentence.textContent = text;
  wordsContainer.appendChild(sentence);

  while (
    (sentence.scrollHeight > window.innerHeight * 0.85 ||
     sentence.scrollWidth > window.innerWidth * 0.9) &&
    fontSize > 12
  ) {
    fontSize -= 2;
    sentence.style.fontSize = fontSize + "px";
  }

  sentence.innerHTML = "";
  text.split(" ").forEach((word, i) => {
    const span = document.createElement("span");
    span.textContent = word + " ";
    span.className = "char";
    span.style.animationDelay = `${i * 0.08}s`;
    sentence.appendChild(span);
  });
}

// ==============================
// Animate a stacked keyword
// ==============================
function showStackedWord(word) {
  const block = document.createElement("div");
  block.className = "word-block";
  word.split("").forEach((char, i) => {
    const span = document.createElement("span");
    span.textContent = char;
    span.className = "char";
    span.style.animationDelay = `${i * 0.05}s`;
    block.appendChild(span);
  });
  wordsContainer.appendChild(block);
}

// ==============================
// Show next sentence
// ==============================
function showSentence(sentence) {
  const check = sentence.toLowerCase().replace(/[.,]/g,"").trim();

  if (stackedWords.has(check) || ["power","numbers","vanity"].includes(check)) {
    showStackedWord(sentence);
  } else {
    wordsContainer.innerHTML = "";
    animateSentence(sentence);
  }
}

showSentence(sentences[0]);

// ==============================
// Speech recognition
// ==============================
if (!SpeechRecognition) {
  listenBtn.textContent = "Speech not supported (use Chrome)";
} else {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = false;

  listenBtn.addEventListener("click", () => {
    if (!listening) {
      recognition.start();
      startAudio();
      listening = true;
      listenBtn.style.display = "none";
    }
  });

  recognition.onresult = (event) => {
    const spoken = event.results[event.results.length - 1][0].transcript
      .toLowerCase().replace(/[.,]/g,"").trim();

    const current = sentences[currentIndex].toLowerCase().replace(/[.,]/g,"").trim();
    const match = current.split(" ").some(w => spoken.includes(w));

    if (match) {
      currentIndex++;
      if (currentIndex < sentences.length) {
        showSentence(sentences[currentIndex]);
      } else {
        wordsContainer.innerHTML = "";
        animateSentence("The End");
        recognition.stop();
        listening = false;
      }
    }

    wordsContainer.classList.remove("idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => wordsContainer.classList.add("idle"), IDLE_DELAY);
  };

  recognition.onend = () => { if (listening) recognition.start(); };
  recognition.onerror = (e) => {
    if (e.error === "no-speech") { if (listening) recognition.start(); }
  };
}

// ==============================
// Microphone volume
// ==============================
let audioContext, analyser, dataArray;

async function startAudio() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  audioContext = new AudioContext();
  analyser = audioContext.createAnalyser();
  audioContext.createMediaStreamSource(stream).connect(analyser);
  analyser.fftSize = 256;
  dataArray = new Uint8Array(analyser.frequencyBinCount);
  detectVolume();
}

function detectVolume() {
  analyser.getByteTimeDomainData(dataArray);
  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    const v = (dataArray[i] - 128) / 128;
    sum += v * v;
  }
  const volume = Math.sqrt(sum / dataArray.length);
  speechEnergy += volume * 2;
  speechEnergy *= 0.92;

  const val = speechEnergy * 1000;
  wordsContainer.style.setProperty("--grow", val);
  wordsContainer.style.setProperty("--thickness", val);

  requestAnimationFrame(detectVolume);
}

// // ==============================
// // Paper.js wave
// // ==============================
// paper.setup(document.getElementById("waveCanvas"));

// let waveCenter, waveWidth, waveHeight;
// let points = 10, smooth = true;
// let wavePath = new paper.Path();
// let mousePos = paper.view.center.divide(2);
// let pathHeight = mousePos.y;

// wavePath.fillColor = new paper.Color(0.87, 1, 0.24, 0.25);

// function initWave() {
//   waveCenter = paper.view.center;
//   waveWidth  = paper.view.size.width;
//   waveHeight = paper.view.size.height / 2;
//   wavePath.segments = [];
//   wavePath.add(paper.view.bounds.bottomLeft);
//   for (let i = 1; i < points; i++) {
//     wavePath.add(new paper.Point(waveWidth / points * i, waveCenter.y));
//   }
//   wavePath.add(paper.view.bounds.bottomRight);
// }

// initWave();

// paper.view.onFrame = (event) => {
//   pathHeight += (waveCenter.y - mousePos.y - pathHeight) / 10;
//   for (let i = 1; i < points; i++) {
//     const seed = event.count + (i + i % 10) * 100;
//     const sinH = Math.sin(seed / 200) * pathHeight;
//     wavePath.segments[i].point.y =
//       Math.sin(seed / 100) * sinH + waveHeight - speechEnergy * 200;
//   }
//   if (smooth) wavePath.smooth({ type: 'continuous' });
// };

// paper.view.onMouseMove = (e) => { mousePos = e.point; };
// paper.view.onResize = initWave;
