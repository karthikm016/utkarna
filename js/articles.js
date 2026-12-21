(function () {
  "use strict";

  var list = document.getElementById("ut-article-list");
  var entries = window.UtkarnaArticles || [];

  if (!list) return;

  entries.filter(function (entry) { return entry.visible !== false; }).forEach(function (entry) {
    var card = document.createElement("article");
    card.className = "ut-article-entry";

    if (entry.image) {
      var imageLink = document.createElement("a");
      imageLink.className = "ut-article-entry-thumbnail";
      imageLink.href = entry.url || "#";
      imageLink.setAttribute("aria-label", entry.title);
      var image = document.createElement("img");
      image.src = "images/" + entry.image;
      image.alt = entry.title;
      image.loading = "lazy";
      imageLink.appendChild(image);
      card.appendChild(imageLink);
    }

    var content = document.createElement("div");
    content.className = "ut-article-entry-content";

    var title = document.createElement("h2");
    var titleLink = document.createElement("a");
    titleLink.href = entry.url || "#";
    titleLink.textContent = entry.title;
    title.appendChild(titleLink);
    content.appendChild(title);

    if (entry.date) {
      var meta = document.createElement("p");
      meta.className = "ut-article-entry-meta";
      meta.lang = "en";
      meta.textContent = entry.publication ? entry.date + " | " + entry.publication : entry.date;
      content.appendChild(meta);
    }

    if (entry.summary) {
      var description = document.createElement("p");
      description.className = "ut-article-entry-description";
      description.textContent = entry.summary;
      content.appendChild(description);
    }

    var readLink = document.createElement("a");
    readLink.className = "ut-article-entry-read";
    readLink.href = entry.url || "#";
    readLink.lang = "en";
    readLink.textContent = "Read Article";
    content.appendChild(readLink);
    card.appendChild(content);
    list.appendChild(card);
  });
})();
