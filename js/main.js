/**
 * Wedding Invitation Main Application Logic
 * Vanilla JavaScript — Zero external libraries, zero build tools.
 */

document.addEventListener("DOMContentLoaded", () => {
  // Ensure data exists
  const data = window.weddingData || {};

  /* ------------------------------------------------------------------------
     1. DATA BINDING / POPULATION
     ------------------------------------------------------------------------ */
  function getNestedValue(obj, path) {
    return path
      .split(".")
      .reduce(
        (acc, part) => (acc && acc[part] !== undefined ? acc[part] : null),
        obj,
      );
  }

  // Populate data-bind elements
  document.querySelectorAll("[data-bind]").forEach((el) => {
    const bindPath = el.getAttribute("data-bind");
    const val = getNestedValue(data, bindPath);
    if (val !== null && val !== undefined) {
      if (typeof val === "string" && val.includes("<")) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    }
  });

  /* ------------------------------------------------------------------------
     2. HERO / ENVELOPE OPENING & ENTER INVITATION
     ------------------------------------------------------------------------ */
  const sealTrigger = document.getElementById("seal-trigger");
  const introCoverWrap = document.getElementById("intro-cover-wrap");
  const introVideo = document.getElementById("intro-video");
  const heroNamesContent = document.getElementById("hero-names-content");
  const enterInvitationBtn = document.getElementById("enter-invitation-btn");

  let hasOpened = false;
  let namesRevealed = false;

  // Pre-configure video for mobile inline autoplay & playback
  if (introVideo) {
    introVideo.muted = true;
    introVideo.defaultMuted = true;
    introVideo.playsInline = true;
    try {
      introVideo.load();
    } catch (e) {
      // ignore
    }
  }

  // Lock scrolling initially
  document.body.classList.add("scroll-locked");
  document.documentElement.classList.add("scroll-locked");

  function unlockScrolling() {
    document.body.classList.remove("scroll-locked");
    document.documentElement.classList.remove("scroll-locked");
  }

  /* ------------------------------------------------------------------------
     AUTO SCROLL SYSTEM
     ------------------------------------------------------------------------ */
  let autoScrollActive = false;
  let autoScrollRaf = null;
  let userInterruptedScroll = false;
  let autoScrollTimer = null;

  function startAutoScroll(speed = 65) {
    if (autoScrollActive) return;
    autoScrollActive = true;
    userInterruptedScroll = false;

    // Auto scroll behavior for 60/120fps rAF frame motion
    document.documentElement.style.scrollBehavior = "auto";

    let lastTime = null;

    function scrollStep(timestamp) {
      if (!autoScrollActive) return;
      if (!lastTime) lastTime = timestamp;
      const deltaTime = timestamp - lastTime;
      lastTime = timestamp;

      const maxScroll =
        Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight,
        ) - window.innerHeight;

      if (window.scrollY >= maxScroll - 6) {
        stopAutoScroll(false);
        return;
      }

      // Delta-based calculation guarantees steady smooth speed across all screens (60Hz / 120Hz)
      const distance = (speed * deltaTime) / 1000;
      window.scrollBy(0, distance);

      autoScrollRaf = requestAnimationFrame(scrollStep);
    }

    autoScrollRaf = requestAnimationFrame(scrollStep);
  }

  function stopAutoScroll(manual = false) {
    if (autoScrollTimer) {
      clearTimeout(autoScrollTimer);
      autoScrollTimer = null;
    }
    if (manual) {
      userInterruptedScroll = true;
    }
    if (autoScrollActive) {
      autoScrollActive = false;
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
      document.documentElement.style.scrollBehavior = "";
    }
  }

  // Gracefully stop auto-scroll on any manual user gesture
  ["touchstart", "wheel", "keydown", "mousedown"].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (autoScrollActive) {
          stopAutoScroll(true);
        }
      },
      { passive: true },
    );
  });

  // Stop auto-scroll when user focuses on any form input
  document.querySelectorAll("input, textarea").forEach((el) => {
    el.addEventListener("focus", () => stopAutoScroll(true), { passive: true });
  });

  let namesRevealTimer = null;

  function triggerNamesReveal() {
    if (namesRevealed) return;
    namesRevealed = true;
    if (namesRevealTimer) {
      clearTimeout(namesRevealTimer);
      namesRevealTimer = null;
    }
    unlockScrolling();
    if (heroNamesContent) {
      heroNamesContent.classList.add("is-visible");
    }

    // Auto-scroll automatically after a short pause (2.8s) to let guests view the card
    if (autoScrollTimer) clearTimeout(autoScrollTimer);
    autoScrollTimer = setTimeout(() => {
      if (!userInterruptedScroll) {
        startAutoScroll(65);
      }
    }, 2800);
  }

  function openEnvelope() {
    if (hasOpened) return;
    hasOpened = true;

    // 1. Fade out cover image so the opening video plays beneath
    if (introCoverWrap) {
      introCoverWrap.classList.add("is-hidden");
    }

    // 2. Play opening video and reveal text ONLY after the card has fully finished opening (~3.2s)
    if (introVideo) {
      introVideo.muted = true;
      introVideo.defaultMuted = true;
      introVideo.playsInline = true;

      // Fallback timer: guarantees names reveal at 3.4s if timeupdate is throttled by mobile OS
      namesRevealTimer = setTimeout(() => {
        triggerNamesReveal();
      }, 3400);

      const playPromise = introVideo.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            // Reveal text exactly when the envelope card has completely finished opening
            const onTimeUpdate = () => {
              if (introVideo.currentTime >= 3.2) {
                triggerNamesReveal();
                introVideo.removeEventListener("timeupdate", onTimeUpdate);
              }
            };
            introVideo.addEventListener("timeupdate", onTimeUpdate);

            // When video finishes: pause on last frame
            introVideo.addEventListener(
              "ended",
              () => {
                introVideo.pause();
                triggerNamesReveal();
              },
              { once: true },
            );
          })
          .catch((err) => {
            console.warn("Video playback was prevented on mobile:", err);
            // If device blocks video, show fallback opened frame and names immediately
            if (namesRevealTimer) clearTimeout(namesRevealTimer);
            introVideo.style.display = "none";
            triggerNamesReveal();
          });
      } else {
        introVideo.style.display = "none";
        triggerNamesReveal();
      }
    } else {
      triggerNamesReveal();
    }
  }

  // Attach responsive tap and click triggers for mobile & desktop
  let touchStartPos = { x: 0, y: 0, time: 0 };
  function attachOpenHandlers(element) {
    if (!element) return;
    element.addEventListener(
      "touchstart",
      (e) => {
        touchStartPos = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          time: Date.now(),
        };
      },
      { passive: true },
    );

    element.addEventListener("touchend", (e) => {
      const touchEnd = e.changedTouches[0];
      const dist = Math.hypot(
        touchEnd.clientX - touchStartPos.x,
        touchEnd.clientY - touchStartPos.y,
      );
      if (dist < 25 && Date.now() - touchStartPos.time < 700) {
        openEnvelope();
      }
    });

    element.addEventListener("click", (e) => {
      e.stopPropagation();
      openEnvelope();
    });
  }

  attachOpenHandlers(sealTrigger);
  attachOpenHandlers(introCoverWrap);

  // Allow user to scroll naturally at any time — opening envelope if closed
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.deltaY > 0 && !hasOpened) {
        openEnvelope();
      }
    },
    { passive: true },
  );

  let touchStartY = 0;
  window.addEventListener(
    "touchstart",
    (e) => {
      touchStartY = e.touches[0].clientY;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    (e) => {
      const touchY = e.touches[0].clientY;
      if (touchStartY - touchY > 30 && !hasOpened) {
        openEnvelope();
      }
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (["ArrowDown", "PageDown", "Space"].includes(e.code) && !hasOpened) {
      openEnvelope();
    }
  });

  // Enter Invitation: unlock scrolling and start smooth auto scroll
  function enterInvitation() {
    // 2. Unlock page scrolling
    unlockScrolling();

    // 3. Start smooth auto scroll through the invitation
    startAutoScroll(75);
  }

  if (enterInvitationBtn) {
    enterInvitationBtn.addEventListener("click", enterInvitation);
    enterInvitationBtn.addEventListener("touchend", (e) => {
      e.preventDefault();
      enterInvitation();
    });
  }

  /* ------------------------------------------------------------------------
     3. LIVE COUNTDOWN TIMER
     ------------------------------------------------------------------------ */
  const targetDateStr =
    (data.couple && data.couple.countdownTarget) || "2027-06-19T16:30:00-04:00";
  const targetDate = new Date(targetDateStr).getTime();

  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");

  function updateCountdown() {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance <= 0) {
      if (cdDays) cdDays.textContent = "00";
      if (cdHours) cdHours.textContent = "00";
      if (cdMinutes) cdMinutes.textContent = "00";
      if (cdSeconds) cdSeconds.textContent = "00";
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
    );
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    if (cdDays) cdDays.textContent = String(days).padStart(2, "0");
    if (cdHours) cdHours.textContent = String(hours).padStart(2, "0");
    if (cdMinutes) cdMinutes.textContent = String(minutes).padStart(2, "0");
    if (cdSeconds) cdSeconds.textContent = String(seconds).padStart(2, "0");
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     4. SCROLL REVEAL & COCKTAIL CLINK ANIMATIONS
     ------------------------------------------------------------------------ */
  const observerOptions = {
    root: null,
    rootMargin: "0px 0px -5% 0px",
    threshold: 0.1,
  };

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Observe all .reveal elements
  document
    .querySelectorAll(".reveal")
    .forEach((el) => revealObserver.observe(el));

  /* ------------------------------------------------------------------------
     5. RSVP FORM LOGIC
     ------------------------------------------------------------------------ */
  const rsvpForm = document.getElementById("rsvp-form");
  const rsvpThankYou = document.getElementById("rsvp-thankyou");
  const attendingInputs = document.querySelectorAll('input[name="attending"]');
  const guestNameInput = document.getElementById("guest-name");

  let attendingStatus = "yes"; // 'yes' or 'no'

  // Update visual selection state for radio labels
  function updateRadioCardStyles() {
    document.querySelectorAll(".radio-card-label").forEach((label) => {
      const input = label.querySelector('input[type="radio"]');
      if (input && input.checked) {
        label.classList.add("is-selected");
      } else {
        label.classList.remove("is-selected");
      }
    });
  }

  attendingInputs.forEach((radio) => {
    radio.addEventListener("change", () => {
      attendingStatus = radio.value;
      updateRadioCardStyles();
    });
  });

  // Initialize form state
  updateRadioCardStyles();

  // Form Submission
  if (rsvpForm) {
    rsvpForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameVal = guestNameInput ? guestNameInput.value.trim() : "";
      if (!nameVal) {
        guestNameInput.focus();
        guestNameInput.style.borderColor = "#FF8A8A";
        setTimeout(() => {
          guestNameInput.style.borderColor = "";
        }, 2000);
        return;
      }

      const noteVal = document.getElementById("guest-note")?.value.trim() || "";

      const rsvpData = {
        name: nameVal,
        attending:
          attendingStatus === "yes"
            ? "Joyfully accept"
            : "Regretfully decline",
        note: noteVal,
        submittedAt: new Date().toISOString(),
      };

      // Save to localStorage
      try {
        const savedList = JSON.parse(
          localStorage.getItem("lace_wedding_rsvp_list") || "[]",
        );
        savedList.push(rsvpData);
        localStorage.setItem(
          "lace_wedding_rsvp_list",
          JSON.stringify(savedList),
        );
        localStorage.setItem(
          "lace_wedding_rsvp_latest",
          JSON.stringify(rsvpData),
        );
      } catch (err) {
        console.warn("LocalStorage save failed:", err);
      }

      // Display Heartfelt Thank You
      rsvpForm.style.display = "none";
      if (rsvpThankYou) {
        rsvpThankYou.classList.remove("hidden");
        if (attendingStatus === "yes") {
          rsvpThankYou.innerHTML = `
            <div class="rsvp-thankyou-icon" style="font-size: 2.4rem; color: #FFFFFF; margin-bottom: 12px;">✦</div>
            <h3 class="rsvp-thankyou-title">Thank you, ${nameVal}!</h3>
            <p class="rsvp-thankyou-msg">
              We’ve received your RSVP. We can’t wait to celebrate with you on June 19, 2027!
            </p>
          `;
        } else {
          rsvpThankYou.innerHTML = `
            <div class="rsvp-thankyou-icon" style="font-size: 2.4rem; color: #FFFFFF; margin-bottom: 12px;">♥</div>
            <h3 class="rsvp-thankyou-title">Thank you, ${nameVal}</h3>
            <p class="rsvp-thankyou-msg">
              We’ll miss you on our wedding day. Thank you for your love and warm wishes!
            </p>
          `;
        }
      }
    });
  }
});
