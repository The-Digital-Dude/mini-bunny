# Homepage section builder (design, awaiting approval)

## What it is for
Change the homepage yourself (order, content, new sections) without a developer, and without breaking the phone layout.

## Approaches
1. **Section builder (chosen).** Ready-made sections you arrange and edit. Stays tidy on phones, no database change.
2. Free-form columns and widgets (Elementor style). More freedom, far more work, a new library, easy to break on phones.
3. Reorder and hide only. Smallest, but no new sections.

## The screen (Admin → Catalogue/Content → Homepage builder)

    | Sections              | Live preview        [Desktop] [Phone] |
    | ⠿ Banner slider   👁 ⋯ |                                       |
    | ⠿ Categories      👁 ⋯ |   (your real homepage, as drafted)    |
    | ⠿ Today's deals   👁 ⋯ |                                       |
    | + Add section         |        [Discard]  [Publish]           |

- Drag to reorder; up/down buttons for phones and keyboard.
- Each section: edit, hide, duplicate, delete (with a confirm).
- Clicking a section opens its settings in the left panel.
- Changes save to a draft and show in the preview. Shoppers see them only after **Publish**.
- **Undo publish** restores the previous published version.
- On a phone the preview opens as its own tab of the screen.

## Sections and their settings
| Section | Settings |
|---|---|
| Banner slider | slides (picture, phone picture, link, headline, button), gift tile on/off |
| Categories | heading, which categories |
| Category row | category, number of products |
| Product row / grid | heading, source (newest, on sale, featured, a category, hand-picked), count, "see all" link |
| Deals | heading, count |
| Editors' picks | heading, text, products |
| Picture banner | picture, phone picture, link, optional text and button |
| Text with picture | heading, text, picture, side, button |
| Gift occasions | heading, round pictures with name and link |
| Shop by age | heading, text |
| Bundles | heading, count |
| Promise cards | title and text per card |
| Reviews | heading, real reviews only |
| Photo gallery | heading, text, photos, Instagram link |
| Recently viewed | none |

Empty sections are hidden on the site, as today.

## Keeping today's site safe
- The first draft is built from what the homepage shows now, so nothing changes until you publish.
- If saved data is missing or unreadable, the current layout is shown.
- Banners and homepage text already saved move into the draft; the old "Homepage banners" page and the Homepage tab of "Site text" then point here, so there is one place to edit.

## How it is stored
- Settings table: `home_layout_draft`, `home_layout`, `home_layout_previous`, each a JSON list of `{ id, type, hidden, props }`.
- One registry file defines each section's fields and defaults; the existing content-editor field types are reused.
- The homepage renders the list; each section is its own component.
- Preview: an admin-only page rendering the draft, shown in a frame.
- No database change and no new library.
- Only admins can edit; staff cannot. Links are limited to site paths and http(s).

## Also included
The homepage stops sending the whole catalogue to the browser: each section loads only the products it shows.

## Not included
Free-form columns, custom colours or fonts per section, custom HTML, other pages, scheduled publishing.

## Answers after approval (2026-12-24)
- Extra sections: offer countdown, video (YouTube or Facebook), scrolling notice, FAQ.
- Look: a few presets per section (brand background, spacing, phone/computer visibility).
- Campaigns: each section can have a start and end date, in Bangladesh time.
- Change from the draft above: banner slides stay where they are (Settings → General → Homepage banners,
  live when saved). The builder places the slider and edits the gift tile beside it.
- Until the first Publish the homepage follows the current settings, so "Site text → Homepage" keeps working until then.
