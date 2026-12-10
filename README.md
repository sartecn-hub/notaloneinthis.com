# notaloneinthis.com

A plain HTML site, served by GitHub Pages.

## Changing the menu or footer

The top menu, the mobile menu and the footer are shared by every page. Edit them
in one place:

| What | English | Spanish |
| --- | --- | --- |
| Top menu | `partials/en/nav.html` | `partials/es/nav.html` |
| Mobile menu | `partials/en/mobile-menu.html` | `partials/es/mobile-menu.html` |
| Footer | `partials/en/footer.html` | `partials/es/footer.html` |

Push to `main`, and the **Sync header, footer and sitemap** action copies them into
every page within a minute or two. It also fills in the EN/ES switch link and
highlights the current page. Don't edit the menu or footer inside a page: the next
sync overwrites it.

To run the sync yourself: `python scripts/build_site.py`.

## Adding a page

Copy an existing page, then push. The sync action adds the new page to
`sitemap.xml`, and pairs it with its Spanish version if `es/<same-name>.html` exists.

## Automatic jobs

- **Update clinic list** (every Monday): refreshes the clinics from FindTreatment.gov.
- **Sync header, footer and sitemap** (every push to `main`): see above.
- **Check links and phone numbers** (1st of each month, or run it from the
  Actions tab): looks for broken links, missing page sections, phone numbers
  whose link doesn't match the number shown, and a clinic list that has stopped
  updating. If it finds anything, it opens an issue with the details.
  To run it yourself: `python scripts/check_links.py`.
