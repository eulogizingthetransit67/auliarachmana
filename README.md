# auliarachmana

My personal link page, the replacement for taplink.cc/rrachmanmy. It's a single static `index.html`: no build step, no dependencies.

## Edit your links

Open `index.html` and scroll to the box marked **✏️ EDIT EVERYTHING IN THIS BOX**. All the content lives in the `PROFILE` object there:

- `name` and `bio`: your text.
- `photo`: for now this points to your Taplink photo. Upload your photo to this repo (for example `avatar.jpg`) and write `"avatar.jpg"` here, so the page keeps working after you close Taplink. If the photo can't load, your initials show instead.
- `socials`: the round icons under your bio.
- `links`: one line per button, like `{ icon: "instagram", label: "Instagram", url: "https://..." }`. Add `sub: "..."` for a small second line, and `highlight: true` to make a button big and blue. `{ section: "Title" }` adds a small heading.

Commit the change, and the host redeploys within a minute.

## Host it (Netlify or Cloudflare Pages)

The repo can stay private. Pick one host:

**Netlify:** go to app.netlify.com, then Add new site, then Import an existing project, then GitHub, and pick this repo.
- Branch: `main`
- Build command: *(leave empty)*
- Publish directory: `/` (the repo root)

**Cloudflare Pages:** go to dash.cloudflare.com, then Workers & Pages, then Create, then Pages, then Connect to Git, and pick this repo.
- Production branch: `main`
- Framework preset: None
- Build command: *(leave empty)*
- Build output directory: `/`

Either host reads the `_headers` file for security headers.

## Replace Taplink

1. Once deployed, you get a URL like `auliarachmana.netlify.app` or `auliarachmana.pages.dev`. You can add your own domain under the host's *Domains* settings.
2. Put that URL in your Instagram, TikTok and other bios in place of `taplink.cc/rrachmanmy`.
3. Optional: until everyone has the new link, keep the Taplink page up with one button pointing to the new site.
