(function () {
  "use strict";

  var sessionKey = "utkarna-member-hash";
  var hashPattern = /^[0-9a-f]{64}$/;
  var messages = {
    missing: "Membership not found. Please check your number or contact UTKARNA.",
    inactive: "Your membership is inactive. Please contact UTKARNA.",
    expired: "Your membership has expired. Please contact UTKARNA.",
    error: "Membership verification failed. Please try again later."
  };

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-").map(Number);
    var year = parts[0], month = parts[1], day = parts[2];
    if (year < 1 || month < 1 || month > 12) return false;
    var leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    var days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day >= 1 && day <= days[month - 1];
  }

  function todayInIndia() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) { values[part.type] = part.value; });
    if (!values.year || !values.month || !values.day) throw new Error("Date unavailable");
    return values.year.padStart(4, "0") + "-" + values.month + "-" + values.day;
  }

  async function sha256(number) {
    if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === "undefined") {
      throw new Error("Web Crypto unavailable");
    }
    var digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(number));
    return Array.from(new Uint8Array(digest), function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("");
  }

  async function verify(hash) {
    var response = await fetch("../data/members.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Membership data unavailable");
    var records = await response.json();
    if (!Array.isArray(records)) throw new Error("Invalid membership data");
    var seen = new Set();
    records.forEach(function (record) {
      if (!record || typeof record !== "object" || typeof record.hash !== "string" ||
          !hashPattern.test(record.hash) || !validDate(record.expiry) ||
          (record.status !== "active" && record.status !== "inactive") || seen.has(record.hash)) {
        throw new Error("Invalid membership record");
      }
      seen.add(record.hash);
    });
    var member = records.find(function (record) { return record.hash === hash; });
    if (!member) return "missing";
    if (member.status !== "active") return "inactive";
    if (member.expiry < todayInIndia()) return "expired";
    return "active";
  }

  var page = document.body.dataset.membersPage;
  if (page === "login") {
    var form = document.getElementById("member-login");
    var input = document.getElementById("member-number");
    var message = document.getElementById("member-message");
    var submit = document.getElementById("member-submit");
    submit.disabled = false;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var number = input.value;
      input.removeAttribute("aria-invalid");
      if (!number || !/^[0-9]{10}$/.test(number)) {
        message.textContent = number ? "Enter exactly 10 digits, without spaces or a country code." : "Enter your WhatsApp number.";
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      submit.disabled = true;
      submit.textContent = "Checking…";
      message.textContent = "Checking your membership…";
      try {
        var hash = await sha256(number);
        var result = await verify(hash);
        if (result !== "active") {
          message.textContent = messages[result];
          return;
        }
        sessionStorage.setItem(sessionKey, hash);
        input.value = "";
        window.location.assign("course.html");
      } catch (error) {
        message.textContent = messages.error;
      } finally {
        submit.disabled = false;
        submit.textContent = "Login";
      }
    });
  } else if (page === "course") {
    var courseMessage = document.getElementById("course-message");
    var courseLogin = document.getElementById("course-login");
    var courseContent = document.getElementById("course-content");
    var lessons = courseContent.querySelectorAll(".ut-members-lesson");
    lessons.forEach(function (lesson) {
      lesson.addEventListener("toggle", function () {
        var video = lesson.querySelector(".ut-members-video");
        if (!lesson.open || courseContent.hidden) {
          video.replaceChildren();
          return;
        }
        if (video.querySelector("iframe")) return;
        var frame = document.createElement("iframe");
        frame.title = lesson.querySelector("summary").textContent.trim();
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        frame.allowFullscreen = true;
        frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(lesson.dataset.videoId);
        video.appendChild(frame);
      });
    });
    courseContent.querySelectorAll(".ut-course-accordion > details").forEach(function (module) {
      module.addEventListener("toggle", function () {
        if (!module.open) {
          module.querySelectorAll(".ut-members-lesson").forEach(function (lesson) {
            lesson.open = false;
          });
        }
      });
    });
    document.getElementById("member-logout").addEventListener("click", function () {
      try {
        sessionStorage.removeItem(sessionKey);
        window.location.assign("./");
      } catch (error) {
        courseContent.hidden = true;
        courseMessage.textContent = "Logout failed. Please close this browser tab.";
        courseLogin.hidden = false;
      }
    });
    var verificationId = 0;
    async function checkCourse() {
      var currentCheck = ++verificationId;
      courseContent.hidden = true;
      courseLogin.hidden = true;
      courseMessage.textContent = "Checking your membership…";
      try {
        var hash = sessionStorage.getItem(sessionKey);
        if (!hash || !hashPattern.test(hash)) {
          courseMessage.textContent = "Please log in to view the course.";
          courseLogin.hidden = false;
          return;
        }
        var result = await verify(hash);
        if (currentCheck !== verificationId) return;
        if (result !== "active") {
          sessionStorage.removeItem(sessionKey);
          courseMessage.textContent = messages[result];
          courseLogin.hidden = false;
          return;
        }
        courseMessage.textContent = "";
        courseContent.hidden = false;
      } catch (error) {
        if (currentCheck !== verificationId) return;
        courseMessage.textContent = messages.error;
        courseLogin.hidden = false;
      }
    }
    window.addEventListener("pagehide", function () {
      verificationId++;
      courseContent.hidden = true;
      lessons.forEach(function (lesson) {
        lesson.open = false;
        lesson.querySelector(".ut-members-video").replaceChildren();
      });
    });
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) checkCourse();
    });
    checkCourse();
  }
})();
