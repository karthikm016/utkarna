(function () {
  "use strict";

  var homeList = document.getElementById("ut-home-featured-interviews");
  var list = homeList || document.getElementById("ut-media-list");
  var entries = window.UtkarnaMedia;
  var youtubeReady = false;
  var apiLoading = false;
  var apiScript;
  var apiTimeout;
  var pendingPlayers = [];

  if (!list) return;
  if (!Array.isArray(entries)) throw new Error("Interview data is unavailable.");

  function setStatus(item, message) {
    item.status.textContent = message;
    item.status.hidden = !message;
  }

  function finishApiWait() {
    clearTimeout(apiTimeout);
    if (apiScript) apiScript.removeEventListener("error", failApiLoad);
    apiScript = null;
    apiLoading = false;
  }

  function failApiLoad() {
    if (!apiLoading) return;
    var failedScript = apiScript;
    finishApiWait();
    if (failedScript) failedScript.remove();
    var waiting = pendingPlayers;
    pendingPlayers = [];
    waiting.forEach(function (item) {
      item.thumbnail.disabled = false;
      setStatus(item, "Video could not be loaded. Try again or use the Watch on YouTube link.");
    });
  }

  window.onYouTubeIframeAPIReady = function () {
    if (!window.YT || typeof window.YT.Player !== "function") {
      failApiLoad();
      return;
    }
    youtubeReady = true;
    finishApiWait();
    var waiting = pendingPlayers;
    pendingPlayers = [];
    waiting.forEach(createPlayer);
  };

  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === "function") {
      window.onYouTubeIframeAPIReady();
      return;
    }
    if (apiLoading) return;

    apiLoading = true;
    var existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    apiScript = existingScript || document.createElement("script");
    apiScript.addEventListener("error", failApiLoad);
    apiTimeout = setTimeout(failApiLoad, 15000);
    if (!existingScript) {
      apiScript.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(apiScript);
    }
  }

  function createPlayer(item) {
    var slot = document.createElement("div");
    slot.className = homeList ? "ut-home-interview-player" : "ut-media-player";
    item.holder.replaceChildren(slot);
    var active = true;
    var playerTimeout = setTimeout(failPlayer, 15000);

    function failPlayer() {
      if (!active) return;
      active = false;
      clearTimeout(playerTimeout);
      item.holder.replaceChildren(item.thumbnail);
      item.thumbnail.disabled = false;
      setStatus(item, "Video could not be loaded. Try again or use the Watch on YouTube link.");
    }

    try {
      new window.YT.Player(slot, {
        width: "100%",
        height: "100%",
        host: "https://www.youtube-nocookie.com",
        videoId: item.entry.videoId,
        playerVars: { rel: 0, autoplay: 1, mute: 0 },
        events: {
          onReady: function (event) {
            if (!active) return;
            clearTimeout(playerTimeout);
            try {
              var iframe = event.target.getIframe();
              iframe.classList.add(homeList ? "ut-home-interview-player" : "ut-media-player");
              iframe.title = item.entry.title;
              event.target.setVolume(80);
              event.target.playVideo();
              setStatus(item, "");
            } catch (error) {
              failPlayer();
            }
          },
          onError: failPlayer,
          onAutoplayBlocked: function () {
            if (active) setStatus(item, "Use the player controls or the Watch on YouTube link.");
          }
        }
      });
    } catch (error) {
      failPlayer();
    }
  }

  (homeList ? entries.slice(0, 2) : entries).forEach(function (entry) {
    var container = document.createElement(homeList ? "div" : "article");
    container.className = homeList ? "ut-home-interview" : "ut-media-entry";

    var holder = document.createElement("div");
    var thumbnail = document.createElement("button");
    thumbnail.type = "button";
    thumbnail.className = homeList ? "ut-home-interview-thumbnail" : "ut-thumbnail";
    thumbnail.setAttribute("aria-label", "Play interview: " + entry.title);

    var image = document.createElement("img");
    image.src = "https://i.ytimg.com/vi/" + encodeURIComponent(entry.videoId) + "/hqdefault.jpg";
    image.alt = "";
    image.loading = "lazy";
    thumbnail.appendChild(image);
    holder.appendChild(thumbnail);
    container.appendChild(holder);

    var title = document.createElement(homeList ? "h3" : "h2");
    if (homeList) title.className = "ut-home-interview-title";
    title.textContent = entry.title;
    container.appendChild(title);

    var watchLink = document.createElement("a");
    watchLink.href = entry.youtubeUrl;
    watchLink.textContent = "Watch on YouTube";
    watchLink.setAttribute("aria-label", "Watch on YouTube: " + entry.title);
    container.appendChild(watchLink);

    var status = document.createElement("p");
    status.setAttribute("role", "status");
    status.hidden = true;
    container.appendChild(status);

    var item = { entry: entry, holder: holder, thumbnail: thumbnail, status: status };
    thumbnail.addEventListener("click", function () {
      thumbnail.disabled = true;
      setStatus(item, "Loading video...");
      if (youtubeReady) createPlayer(item);
      else {
        pendingPlayers.push(item);
        loadYouTubeApi();
      }
    });
    list.appendChild(container);
  });
})();
