(function () {
  "use strict";

  var list = document.getElementById("ut-home-featured-interviews");
  var entries = window.UtkarnaMedia || [];
  var youtubeReady = false;
  var pendingPlayers = [];

  if (!list) return;

  window.onYouTubeIframeAPIReady = function () {
    youtubeReady = true;
    pendingPlayers.forEach(function (pending) { createPlayer(pending.slot, pending.videoId); });
    pendingPlayers = [];
  };

  function loadYouTubeApi() {
    if (document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) return;
    var script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  }

  function createPlayer(slot, videoId) {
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
          event.target.getIframe().classList.add("ut-home-interview-player");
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
    thumbnail.setAttribute("aria-label", "Play featured interview");

    var image = document.createElement("img");
    image.src = "https://i.ytimg.com/vi/" + encodeURIComponent(entry.videoId) + "/hqdefault.jpg";
    image.alt = "";
    image.loading = "lazy";
    thumbnail.appendChild(image);

    thumbnail.addEventListener("click", function () {
      var slot = document.createElement("div");
      slot.className = "ut-home-interview-player";
      thumbnail.replaceWith(slot);
      if (youtubeReady) createPlayer(slot, entry.videoId);
      else {
        pendingPlayers.push({ slot: slot, videoId: entry.videoId });
        loadYouTubeApi();
      }
    });

    item.appendChild(thumbnail);
    list.appendChild(item);
  });
})();
