# Articles maintenance

The Articles index is rendered from `../data/articles.js`. Individual articles are standalone HTML pages in `articles/<slug>/index.html`.

## Add a new article

1. Add a visible entry to `window.UtkarnaArticles` in `data/articles.js`:

```js
{
  title: "Example article",
  url: "example-article/",
  date: "January 1, 2027",
  publication: "UTKARNA",
  summary: "Optional short index description.",
  image: "example-article.jpg"
}
```

2. Create `articles/example-article/index.html` for the permanent article URL. Copy the header, navigation, breadcrumb, article, footer and theme script pattern from an existing article page, then replace the metadata and content.

3. Put an optional thumbnail in `articles/images/`, for example `articles/images/example-article.jpg`. Reference only the filename in `data/articles.js`; the index JavaScript automatically builds `images/<filename>`.

4. Set the card link through `url`. The index creates a link from it. Keep `url` relative for UTKARNA article pages.

5. Add `publication`, `date`, `summary`, and `image` only when approved and available. Optional fields may be omitted.

6. Add a unique HTML title, meta description, Open Graph title/description/image metadata, and semantic H1/article markup to the individual page.

The complete article body belongs in the individual HTML page, not `data/articles.js`. The data file should remain limited to index metadata and card links.
