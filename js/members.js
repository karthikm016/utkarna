(function () {
  "use strict";

  var sessionKey = "utkarna-member-hash";
  var hashPattern = /^[0-9a-f]{64}$/;
  var courseIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  var siteRoot = new URL("../", document.currentScript.src);
  var messages = {
    missing: "Membership not found. Please check your number or contact UTKARNA.",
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
    var response = await fetch(new URL("data/members.json", siteRoot), { cache: "no-store" });
    if (!response.ok) throw new Error("Membership data unavailable");
    var data = await response.json();
    if (!data || !Array.isArray(data.members)) throw new Error("Invalid membership data");
    var seen = new Set();
    data.members.forEach(function (record) {
      if (!record || typeof record !== "object" || typeof record.hash !== "string" ||
          !hashPattern.test(record.hash) || !record.courses || typeof record.courses !== "object" ||
          Array.isArray(record.courses) || seen.has(record.hash)) {
        throw new Error("Invalid membership record");
      }
      seen.add(record.hash);
      Object.entries(record.courses).forEach(function (entry) {
        var id = entry[0], entitlement = entry[1];
        if (!courseIdPattern.test(id) || !entitlement || typeof entitlement !== "object" ||
            (entitlement.status !== "active" && entitlement.status !== "inactive") ||
            (entitlement.expiry !== null && !validDate(entitlement.expiry)) ||
            (entitlement.status === "active" && !validDate(entitlement.expiry))) {
          throw new Error("Invalid course entitlement");
        }
      });
    });
    return data.members.find(function (record) { return record.hash === hash; }) || null;
  }

  function getCourses() {
    var courses = window.UTKARNA_COURSES;
    if (!Array.isArray(courses)) throw new Error("Course data unavailable");
    var ids = new Set();
    courses.forEach(function (course) {
      if (!course || typeof course.id !== "string" || !courseIdPattern.test(course.id) || ids.has(course.id) ||
          typeof course.pageSlug !== "string" || !courseIdPattern.test(course.pageSlug) ||
          typeof course.title !== "string" || !course.title.trim() ||
          typeof course.description !== "string" || !course.description.trim() ||
          typeof course.published !== "boolean" ||
          (course.showWhenUnavailable !== undefined && typeof course.showWhenUnavailable !== "boolean") ||
          !Array.isArray(course.modules)) {
        throw new Error("Invalid course data");
      }
      ids.add(course.id);
      course.modules.forEach(function (module) {
        if (!module || typeof module.title !== "string" || !module.title.trim() ||
            !Array.isArray(module.topics) || !Array.isArray(module.lessons) ||
            module.topics.some(function (topic) { return typeof topic !== "string" || !topic.trim(); }) ||
            module.lessons.some(function (lesson) {
              return !lesson || typeof lesson.title !== "string" || !lesson.title.trim() ||
                typeof lesson.videoId !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(lesson.videoId) ||
                (lesson.lang !== undefined && (typeof lesson.lang !== "string" || !lesson.lang.trim()));
            })) {
          throw new Error("Invalid course content");
        }
      });
    });
    return courses;
  }

  function available(course) {
    return course.published && course.modules.some(function (module) { return module.lessons.length > 0; });
  }

  function accessStatus(member, course) {
    if (!Object.prototype.hasOwnProperty.call(member.courses, course.id)) return "missing";
    var access = member.courses[course.id];
    if (access.status === "inactive") return "inactive";
    return access.expiry < todayInIndia() ? "expired" : "active";
  }

  function accessMessage(status) {
    if (status === "inactive") return "Your access is inactive. Please contact UTKARNA.";
    if (status === "expired") return "Your access has expired. Please contact UTKARNA to renew.";
    return "";
  }

  function element(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function renderModules(course, container, content) {
    container.replaceChildren();
    course.modules.forEach(function (module) {
      var details = element("details");
      details.appendChild(element("summary", module.title));
      var answer = element("div", "", "ut-course-answer");
      if (module.topics.length) {
        var topics = element("ul");
        module.topics.forEach(function (topic) { topics.appendChild(element("li", topic)); });
        answer.appendChild(topics);
      }
      if (module.lessons.length) {
        var list = element("ol", "", "ut-members-lessons");
        module.lessons.forEach(function (item) {
          var li = element("li");
          var lesson = element("details", "", "ut-members-lesson");
          lesson.dataset.videoId = item.videoId;
          var summary = element("summary", item.title);
          if (item.lang) summary.lang = item.lang;
          lesson.appendChild(summary);
          var video = element("div", "", "ut-members-video");
          lesson.appendChild(video);
          var paragraph = element("p");
          var link = element("a", "Watch on YouTube");
          link.href = "https://www.youtube.com/watch?v=" + item.videoId;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          paragraph.appendChild(link);
          lesson.appendChild(paragraph);
          lesson.addEventListener("toggle", function () {
            if (!lesson.open || content.hidden) {
              video.replaceChildren();
              return;
            }
            if (video.querySelector("iframe")) return;
            var frame = document.createElement("iframe");
            frame.title = item.title;
            if (item.lang) frame.lang = item.lang;
            frame.referrerPolicy = "strict-origin-when-cross-origin";
            frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            frame.allowFullscreen = true;
            frame.src = "https://www.youtube-nocookie.com/embed/" + item.videoId;
            video.appendChild(frame);
          });
          li.appendChild(lesson);
          list.appendChild(li);
        });
        answer.appendChild(list);
      } else {
        answer.appendChild(element("p", "Lesson videos: awaiting links from UTKARNA.", "ut-members-hint"));
      }
      details.addEventListener("toggle", function () {
        if (!details.open) {
          details.querySelectorAll(".ut-members-lesson").forEach(function (lesson) {
            lesson.open = false;
          });
        }
      });
      details.appendChild(answer);
      container.appendChild(details);
    });
  }

  var page = document.body.dataset.membersPage;
  if (page === "login") {
    var form = document.getElementById("member-login");
    var input = document.getElementById("member-number");
    var message = document.getElementById("member-message");
    var submit = document.getElementById("member-submit");
    var loginCheckId = 0;
    async function restoreSession() {
      var currentCheck = ++loginCheckId;
      var redirecting = false;
      submit.disabled = true;
      message.textContent = "";
      try {
        var hash = sessionStorage.getItem(sessionKey);
        if (!hash) return;
        if (!hashPattern.test(hash)) {
          sessionStorage.removeItem(sessionKey);
          return;
        }
        message.textContent = "Checking your membership…";
        var member = await verify(hash);
        if (currentCheck !== loginCheckId) return;
        if (!member) {
          sessionStorage.removeItem(sessionKey);
          message.textContent = messages.missing;
          return;
        }
        window.location.replace(new URL("members/learning.html", siteRoot).href);
        redirecting = true;
      } catch (error) {
        if (currentCheck === loginCheckId) message.textContent = messages.error;
      } finally {
        if (currentCheck === loginCheckId && !redirecting) submit.disabled = false;
      }
    }
    window.addEventListener("pagehide", function () { loginCheckId++; });
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) restoreSession();
    });
    restoreSession();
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
        var member = await verify(hash);
        if (!member) {
          message.textContent = messages.missing;
          return;
        }
        sessionStorage.setItem(sessionKey, hash);
        input.value = "";
        window.location.assign("learning.html");
      } catch (error) {
        message.textContent = messages.error;
      } finally {
        submit.disabled = false;
        submit.textContent = "Login";
      }
    });
  } else if (page === "course" || page === "learning") {
    var courseMessage = document.getElementById("portal-message");
    var courseLogin = document.getElementById("portal-login");
    var courseReturn = document.getElementById("portal-return");
    var courseError = document.getElementById("portal-error");
    var courseContent = document.getElementById("course-content");
    var verificationId = 0;
    function logout() {
      verificationId++;
      try {
        sessionStorage.removeItem(sessionKey);
        courseContent.hidden = true;
        window.location.assign(new URL("members/", siteRoot).href);
      } catch (error) {
        courseContent.hidden = true;
        courseMessage.textContent = "Logout failed. Please close this browser tab.";
        courseError.hidden = true;
      }
    }
    document.getElementById("member-logout").addEventListener("click", logout);
    document.getElementById("error-logout").addEventListener("click", logout);
    document.getElementById("portal-retry").addEventListener("click", function () {
      window.location.reload();
    });
    async function checkCourse() {
      var currentCheck = ++verificationId;
      courseContent.hidden = true;
      courseLogin.hidden = true;
      courseError.hidden = true;
      if (courseReturn) courseReturn.hidden = true;
      courseMessage.textContent = "Checking your membership…";
      try {
        var hash = sessionStorage.getItem(sessionKey);
        if (!hash || !hashPattern.test(hash)) {
          courseMessage.textContent = "Please log in to view the course.";
          courseLogin.hidden = false;
          return;
        }
        var member = await verify(hash);
        if (currentCheck !== verificationId) return;
        if (!member) {
          sessionStorage.removeItem(sessionKey);
          courseMessage.textContent = messages.missing;
          courseLogin.hidden = false;
          return;
        }
        var courses = getCourses();
        if (page === "learning") {
          var cards = document.getElementById("course-cards");
          var statuses = document.getElementById("course-statuses");
          cards.replaceChildren();
          statuses.replaceChildren();
          var visibleCourses = courses.filter(function (course) {
            return accessStatus(member, course) === "active" && (available(course) || course.showWhenUnavailable);
          });
          visibleCourses.forEach(function (course) {
            var card = element("article", "", "ut-members-card");
            card.appendChild(element("h2", course.title));
            card.appendChild(element("p", course.description));
            if (available(course)) {
              var link = element("a", "Open course", "ut-button");
              link.href = new URL("members/courses/" + course.pageSlug + ".html", siteRoot).href;
              link.setAttribute("aria-label", "Open " + course.title);
              card.appendChild(link);
            } else {
              card.appendChild(element("p", "Coming soon"));
            }
            cards.appendChild(card);
          });
          courses.forEach(function (course) {
            if (!course.published && !course.showWhenUnavailable) return;
            var statusMessage = accessMessage(accessStatus(member, course));
            if (statusMessage) statuses.appendChild(element("p", course.title + ": " + statusMessage));
          });
          document.getElementById("no-courses").hidden = visibleCourses.length > 0 || statuses.childElementCount > 0;
        } else {
          var selected = courses.find(function (course) { return course.id === document.body.dataset.courseId; });
          var status = selected ? accessStatus(member, selected) : "missing";
          if (!selected || !available(selected) || status !== "active") {
            courseMessage.textContent = accessMessage(status) || "This course is unavailable or you do not have access.";
            courseReturn.hidden = false;
            return;
          }
          renderModules(selected, document.getElementById("course-modules"), courseContent);
        }
        courseMessage.textContent = "";
        courseContent.hidden = false;
      } catch (error) {
        if (currentCheck !== verificationId) return;
        courseMessage.textContent = "Could not load your learning information. Please try again or sign out.";
        courseError.hidden = false;
      }
    }
    window.addEventListener("pagehide", function () {
      verificationId++;
      courseContent.hidden = true;
      courseContent.querySelectorAll(".ut-members-lesson").forEach(function (lesson) {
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
