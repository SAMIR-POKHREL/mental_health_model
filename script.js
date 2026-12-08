/* =====================================================
   MindTrack - script.js
   1 Settings | 2 Setup | 3 Form steps | 4 Validation
   5 Sending to API | 6 Showing results | 7 Small extras
   ===================================================== */

/* ---------- 1. SETTINGS (change these if needed) ---------- */
// const API_URL = "http://127.0.0.1:8000/predict";
const API_URL = "http://127.0.0.1:8000/predict";
const REQUEST_TIMEOUT_MS = 15000; // stop waiting after 15 seconds
const TOTAL_STEPS = 3;

const STEP_TITLES = {
  1: "Personal Information",
  2: "Digital Lifestyle",
  3: "Lifestyle and Wellbeing",
};

// Fields that must be sent as numbers. "integer: true" means no decimals allowed.
const NUMBER_FIELDS = {
  Age: { integer: true },
  Avg_Daily_Usage_Hours: { integer: false },
  Daily_Unlocks: { integer: true },
  Study_Hours: { integer: false },
  Physical_Activity_Hours: { integer: false },
  Sleep_Hours_Per_Night: { integer: false },
};

// Country list (add or remove countries here)
const COUNTRIES = [
  "Nepal", "India", "USA", "Canada", "Australia", "UK", "Germany", "Mexico", "Turkey", "France",
  "Afghanistan", "Argentina", "Bangladesh", "Belgium", "Brazil", "China", "Colombia", "Denmark",
  "Egypt", "Finland", "Greece", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Japan",
  "Kenya", "Malaysia", "Netherlands", "New Zealand", "Nigeria", "Norway", "Pakistan", "Philippines",
  "Poland", "Portugal", "Russia", "Saudi Arabia", "Singapore", "South Africa", "South Korea", "Spain",
  "Sri Lanka", "Sweden", "Switzerland", "Thailand", "Ukraine", "United Arab Emirates", "Vietnam", "Other",
];

/* ---------- 2. SETUP: grab page elements ---------- */
const form = document.getElementById("assessmentForm");
const formArea = document.getElementById("formArea");
const resultArea = document.getElementById("resultArea");

const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const submitBtn = document.getElementById("submitBtn");

const stepLabel = document.getElementById("stepLabel");
const stepTitle = document.getElementById("stepTitle");
const progressFill = document.getElementById("progressFill");

const loadingState = document.getElementById("loadingState");
const successState = document.getElementById("successState");
const errorState = document.getElementById("errorState");
const errorMessage = document.getElementById("errorMessage");

let currentStep = 1;

// Fill the country dropdown from the COUNTRIES list
function fillCountries() {
  const select = document.getElementById("Country");
  COUNTRIES.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.appendChild(option);
  });
}

/* ---------- 3. FORM STEPS ---------- */
function showStep(step) {
  currentStep = step;

  // Show only the active step
  document.querySelectorAll(".form-step").forEach((el) => {
    el.classList.toggle("is-active", Number(el.dataset.step) === step);
  });

  // Update progress text, bar and dots
  stepLabel.textContent = `Step ${step} of ${TOTAL_STEPS}`;
  stepTitle.textContent = STEP_TITLES[step];
  progressFill.style.width = `${(step / TOTAL_STEPS) * 100}%`;

  document.querySelectorAll(".dot").forEach((dot) => {
    const n = Number(dot.dataset.dot);
    dot.classList.toggle("is-active", n === step);
    dot.classList.toggle("is-done", n < step);
  });

  // Show the right buttons
  prevBtn.style.visibility = step === 1 ? "hidden" : "visible";
  nextBtn.hidden = step === TOTAL_STEPS;
  submitBtn.hidden = step !== TOTAL_STEPS;
}

nextBtn.addEventListener("click", () => {
  if (validateStep(currentStep)) showStep(currentStep + 1);
});

prevBtn.addEventListener("click", () => {
  if (currentStep > 1) showStep(currentStep - 1);
});

/* ---------- 4. VALIDATION ---------- */

// Check one field. Returns an error message, or "" if the field is OK.
function getFieldError(input) {
  const value = input.value.trim();
  const label = input.closest(".field").querySelector("label").textContent;

  if (value === "") {
    return input.tagName === "SELECT" ? `Please select an option for ${label}.` : `Please enter ${label}.`;
  }

  if (input.type === "number") {
    const number = Number(value);
    if (Number.isNaN(number)) return "Please enter a valid number.";

    if (NUMBER_FIELDS[input.name]?.integer && !Number.isInteger(number)) {
      return "Please enter a whole number.";
    }
    if (input.min !== "" && number < Number(input.min)) return `Value must be at least ${input.min}.`;
    if (input.max !== "" && number > Number(input.max)) return `Value must be at most ${input.max}.`;
  }
  return "";
}

// Show or clear the error under a field
function setFieldError(input, message) {
  const field = input.closest(".field");
  field.classList.toggle("has-error", message !== "");
  field.querySelector(".error-msg").textContent = message;
}

// Validate all fields in one step. Returns true if all are OK.
function validateStep(step) {
  const stepEl = document.querySelector(`.form-step[data-step="${step}"]`);
  const inputs = stepEl.querySelectorAll("input, select");
  let firstBad = null;

  inputs.forEach((input) => {
    const message = getFieldError(input);
    setFieldError(input, message);
    if (message && !firstBad) firstBad = input;
  });

  if (firstBad) firstBad.focus();
  return firstBad === null;
}

// Clear the error as soon as the user fixes the field
form.addEventListener("input", (event) => {
  if (event.target.matches("input, select") && event.target.closest(".field").classList.contains("has-error")) {
    setFieldError(event.target, getFieldError(event.target));
  }
});

/* ---------- 5. SENDING DATA TO THE API ---------- */

// Read the form and build the JSON object (exactly the 12 fields)
function buildPayload() {
  const payload = {};
  const inputs = form.querySelectorAll("input, select");

  inputs.forEach((input) => {
    // Numbers become real numbers, everything else stays text
    payload[input.name] = input.name in NUMBER_FIELDS ? Number(input.value) : input.value;
  });
  return payload;
}

// Send the payload to FastAPI and return the mental_score
async function requestPrediction(payload) {
  // AbortController lets us stop the request if the server takes too long
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    // HTTP error (400, 422, 500, ...)
    if (!response.ok) {
      let detail = "";
      try {
        const errorBody = await response.json();
        if (typeof errorBody.detail === "string") detail = errorBody.detail;
      } catch (e) { /* the error body was not JSON, ignore */ }
      throw new Error(`Prediction request failed (status ${response.status}). ${detail}`.trim());
    }

    // Read the JSON and check that mental_score is a real number
    let result;
    try {
      result = await response.json();
    } catch (e) {
      throw new Error("The server sent a response that could not be read.");
    }

    const score = Number(result.mental_score);
    if (result.mental_score === null || result.mental_score === undefined || !Number.isFinite(score)) {
      throw new Error("The server response did not contain a valid mental_score.");
    }
    return score;
  } catch (error) {
    // Turn technical errors into friendly messages
    if (error.name === "AbortError") {
      throw new Error("The server took too long to respond. Please try again.");
    }
    if (error instanceof TypeError) {
      // fetch() throws TypeError when the server can't be reached (or CORS blocks it)
      throw new Error(
        "Cannot reach the prediction server. Make sure your FastAPI backend is running at http://127.0.0.1:8000 and that CORS is enabled."
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Runs when the user clicks "Get My Score"
form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the page from reloading

  // Check every step again before sending
  for (let step = 1; step <= TOTAL_STEPS; step++) {
    if (!validateStep(step)) {
      showStep(step);
      return;
    }
  }

  showResultState("loading");

  try {
    const score = await requestPrediction(buildPayload());
    showResultState("success");
    animateScore(score);
  } catch (error) {
    errorMessage.textContent = error.message;
    showResultState("error");
  }
});

/* ---------- 6. SHOWING RESULTS ---------- */

// Switch between: "form", "loading", "success", "error"
function showResultState(state) {
  formArea.hidden = state === "form";
  resultArea.hidden = state === "form";
  loadingState.hidden = state !== "loading";
  successState.hidden = state !== "success";
  errorState.hidden = state !== "error";

  if (state !== "form") {
    document.getElementById("assessment").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// Count the number up and draw the decorative ring
function animateScore(score) {
  const valueEl = document.getElementById("scoreValue");
  const ring = document.getElementById("gaugeRing");
  const duration = 1600;
  const start = performance.now();

  // Reset the ring, then let CSS animate it to full
  ring.style.transition = "none";
  ring.style.strokeDashoffset = "565.49";
  void ring.getBoundingClientRect(); // force the browser to apply the reset
  ring.style.transition = "";
  ring.style.strokeDashoffset = "0";

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // starts fast, ends slow
    valueEl.textContent = (score * eased).toFixed(2);
    if (progress < 1) requestAnimationFrame(tick);
    else valueEl.textContent = score.toFixed(2);
  }
  requestAnimationFrame(tick);
}

// Take Another Assessment: clear everything and go back to step 1
document.getElementById("resetBtn").addEventListener("click", () => {
  form.reset();
  form.querySelectorAll(".field").forEach((f) => {
    f.classList.remove("has-error");
    f.querySelector(".error-msg").textContent = "";
  });
  showStep(1);
  showResultState("form");
});

// Error buttons: go back to the form (answers are kept)
document.getElementById("backBtn").addEventListener("click", () => {
  showStep(TOTAL_STEPS);
  showResultState("form");
});

// Try again: send the same answers once more
document.getElementById("retryBtn").addEventListener("click", () => form.requestSubmit());

/* ---------- 7. SMALL EXTRAS ---------- */

// Mobile menu open/close
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});
// Close the menu after clicking a link
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => navLinks.classList.remove("is-open"));
});

// Fade-in on scroll
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Start everything
fillCountries();
showStep(1);
if (window.lucide) lucide.createIcons(); // draw the icons
