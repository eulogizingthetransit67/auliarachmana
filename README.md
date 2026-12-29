# auliarachmana

My personal link page, the replacement for taplink.cc/rrachmanmy. It's a single static `index.html`: no build step, no dependencies.

## Edit your links

Open `index.html` and scroll to the box marked **✏️ EDIT EVERYTHING IN THIS BOX**. All the content lives in the `PROFILE` object there:

- `name` and `bio`: your text.
- `photo`: for now this points to your Taplink photo. Upload your photo to this repo (for example `avatar.jpg`) and write `"avatar.jpg"` here, so the page keeps working after you close Taplink. If the photo can't load, your initials show instead.
- `socials`: the round icons under your bio.
- `links`: one line per button, like `{ icon: "instagram", label: "Instagram", url: "https://..." }`. Add `sub: "..."` for a small second line, and `highlight: true` to make a button big and blue. `{ section: "Title" }` adds a small heading.

Commit the change to `main`, and GitHub Pages republishes it within a minute or two.

## Host it on GitHub Pages

The site is served straight from the `main` branch: no build step. Once it's set up, every commit to `main` goes live within a minute or two.

One-time setup:

1. **Make the repo public.** Free GitHub Pages only publishes public repos; GitHub Pro can publish private ones. Go to *Settings → General → Danger Zone → Change visibility*.
2. **Turn on Pages.** Go to *Settings → Pages*. Under *Build and deployment*, set *Source* to **Deploy from a branch**, *Branch* to **main**, and the folder to **/ (root)**, then *Save*.
3. After a minute or two the page is live at **https://eulogizingthetransit67.github.io/auliarachmana/**. The grammar guide is at `/grammar.html`.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Replace Taplink

1. Put the GitHub Pages URL in your Instagram, TikTok, Threads and X bios in place of `taplink.cc/rrachmanmy`.
2. Optional: to get a shorter address, add your own domain under *Settings → Pages → Custom domain*.
3. Before you close Taplink, upload your photo to this repo (see `photo` above), since the page currently loads it from Taplink.
