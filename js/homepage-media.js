(function () {
  "use strict";

  var list = document.getElementById("ut-home-featured-interviews");
  var entries = window.UtkarnaMedia || [];
  var youtubeReady = false;
  var pendingPlayers = [];

  if (!list) return;

  window.onYouTubeIframeAPIReady = function () {
    youtubeReady = true;
    pendingPlayers.forEach(function (pending) { createPlayer(pending.slot, pending.videoId, pending.title); });
    pendingPlayers = [];
  };

  function loadYouTubeApi() {
    if (document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) return;
    var script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  }

  function createPlayer(slot, videoId, title) {
    new YT.Player(slot, {
      width: "100%",
      height: "100%",
      host: "https://www.youtube-nocookie.com",
      videoId: videoId,
      playerVars: { rel: 0, autoplay: 1, mute: 0 },
      events: {
        onReady: function (event) {
          event.target.setVolume(80);
          event.target.playVideo();
          var iframe = event.target.getIframe();
          iframe.classList.add("ut-home-interview-player");
          iframe.title = title;
        }
      }
    });
  }

  entries.slice(0, 2).forEach(function (entry) {
    var item = document.createElement("div");
    item.className = "ut-home-interview";

    var thumbnail = document.createElement("button");
    thumbnail.type = "button";
    thumbnail.className = "ut-home-interview-thumbnail";
    thumbnail.setAttribute("aria-label", "Play interview: " + entry.title);

    var image = document.createElement("img");
    image.src = "https://i.ytimg.com/vi/" + encodeURIComponent(entry.videoId) + "/hqdefault.jpg";
    image.alt = "";
    image.loading = "lazy";
    thumbnail.appendChild(image);

    thumbnail.addEventListener("click", function () {
      var slot = document.createElement("div");
      slot.className = "ut-home-interview-player";
      thumbnail.replaceWith(slot);
      if (youtubeReady) createPlayer(slot, entry.videoId, entry.title);
      else {
        pendingPlayers.push({ slot: slot, videoId: entry.videoId, title: entry.title });
        loadYouTubeApi();
      }
    });

    item.appendChild(thumbnail);
    var title = document.createElement("h3");
    title.className = "ut-home-interview-title";
    title.textContent = entry.title;
    item.appendChild(title);
    list.appendChild(item);
  });
})();
