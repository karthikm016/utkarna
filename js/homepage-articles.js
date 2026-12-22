(function () {
  "use strict";

  var list = document.getElementById("ut-home-featured-articles");

  window.UtkarnaArticles.filter(function (entry) {
    return entry.visible !== false;
  }).slice(0, 2).forEach(function (entry) {
    var link = document.createElement("a");
    link.className = "ut-home-article";
    link.href = "articles/" + entry.url;

    if (entry.image) {
      var image = document.createElement("img");
      image.src = "articles/images/" + entry.image;
      image.alt = "";
      image.loading = "lazy";
      link.appendChild(image);
    }

    var title = document.createElement("h3");
    title.textContent = entry.title;
    if (/[\u0C80-\u0CFF]/.test(entry.title)) title.lang = "kn";
    link.appendChild(title);
    list.appendChild(link);
  });
})();
