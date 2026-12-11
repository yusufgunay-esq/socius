# Socius site

Static site for Socius, English at the root and Turkish under `tr/`. No build step, no dependencies, no third-party requests.

## Pages

| File | URL |
| --- | --- |
| `index.html` | `/socius/` |
| `commercial.html` | `/socius/commercial.html` |
| `tr/index.html` | `/socius/tr/` |
| `tr/commercial.html` | `/socius/tr/commercial.html` |
| `404.html` | any unknown path, `noindex` |

## Deploy on GitHub Pages

The live copy currently sits in the studio hub repo, `D:\Projelerim\yusufgunay-esq.github.io\socius\`, because this repository is private and Pages needs a public repo or a paid plan. Every change to `site/` must be copied there and pushed, until one path replaces the other.

The workflow in `.github/workflows/pages.yml` is the alternative path once this repository is public:

1. Repository settings, Pages, Source: **GitHub Actions**.
2. Push to `main` with changes under `site/`. The workflow uploads `site/` and deploys it.

Use one path only. Two live copies will drift.

The canonical URL used by every page is `https://yusufgunay-esq.github.io/socius/`. If the repo name or the domain changes, update the canonical, `hreflang`, Open Graph, `sitemap.xml`, `robots.txt` and `llms.txt` together.

## After the first deploy

1. Confirm the site at `https://yusufgunay-esq.github.io/socius/`.
2. Search Console already covers the `https://yusufgunay-esq.github.io/` prefix property; submit `socius/sitemap.xml` there.
3. IndexNow: the key file is at `site/<key>.txt`. Post the four URLs once after the first deploy:
   `https://api.indexnow.org/indexnow?url=...&key=...` or a JSON body with `host`, `key` and `urlList`.

## Local check

```bash
node "D:/Projelerim/gunay-studio/skills/tasarim/scripts/serve.mjs" site
```

Then run `shoot.mjs`, `audit.mjs` and `geo-seo-denet.mjs` against the served URL, not a `file://` path.

## Editing rules

- Honest status only: every number in the proof table keeps its date and evidence, or it goes.
- No cookies, no analytics, no external fonts, no tracking pixels.
- English and Turkish pages change together; prices come from `_claude/MONETIZASYON.md`.
