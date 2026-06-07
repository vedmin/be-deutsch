# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Jekyll static site for **be-deutsch.de**, an online German language school. The Jekyll site lives in the `be-deutsch/` subdirectory — all commands below should be run from there.

## Commands

```bash
cd be-deutsch
bundle install          # install Ruby gem dependencies
bundle exec jekyll serve  # local dev server at http://localhost:4000
bundle exec jekyll build  # build to _site/
```

## Architecture

### Multilingual structure

The site supports three languages. German (`de`) is the default with no URL prefix; English and Russian use subdirectory prefixes:

| Language | URL prefix | Content location |
|----------|-----------|-----------------|
| German   | `/`       | root `.markdown` files |
| English  | `/en/`    | `en/*.md` |
| Russian  | `/ru/`    | `ru/*.md` |

Each page declares its language via `lang:` in front matter (e.g. `lang: de`). The `_data/languages.yml` file defines all three languages with their labels, flag icons, and `url_part`. Critically, the German entry has an empty `url_part` — this is how the router knows `de` maps to the root path.

### Translation strings

UI strings (navigation labels, footer text, etc.) live in `_data/translations.yml` as nested keys: `translationKey.languageCode`. Templates access them via `site.data.translations['key'][page.lang]`.

To add a new UI string, add it to `_data/translations.yml` with entries for all three language codes (`de`, `en`, `ru`).

### Layouts and includes

- `_layouts/default.html` — shell: includes `head.html`, `page-header.html`, content, `page-footer.html`
- `_includes/page-header.html` — navigation bar; builds language-aware URLs by checking `page.lang` and prepending the appropriate path segment
- `_includes/page-footer.html` — contact info, legal links, and the language switcher (iterates `site.data.languages`, skips the current page language)

### German level tests (A1–C1)

Each level has its own page (e.g. `A1_Deutschtest.markdown`) that embeds a Google Form via `<iframe>`. The `deutschtest.markdown` page serves as the landing hub with buttons linking to each level test.

### Styling

All styles are in `assets/css/style.scss`, which imports Bootstrap and defines custom classes for the test-level buttons (`.button_with_border` with `.green`/`.yellow`/`.red` modifiers), layout overrides, and the grid background on `body`.

## Adding a new page in all languages

1. Create the German version at the root (e.g. `NewPage.markdown`) with `lang: de`
2. Create `en/NewPage.md` with `lang: en` and `permalink: /en/NewPage/`
3. Create `ru/NewPage.md` with `lang: ru` and `permalink: /ru/NewPage/`
4. Add nav links in `_includes/page-header.html` using the existing language-URL pattern
