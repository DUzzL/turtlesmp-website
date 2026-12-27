# Turtle SMP website

Static site for [web.turtle-smp.com](https://web.turtle-smp.com/). There is no build step: whatever is on `main` gets published.

## Shops

Edit `js/shops-data.js`. Nothing else is needed, changes show up for everyone within about five minutes of the deploy.

## Screenshots

1. Save the image as WebP (at most 1920 px wide) in `img/gallery/`, using the next free number.
2. Save a 640 px wide copy with the same name in `img/gallery/thumbs/`.
3. Add an entry with `src`, `alt` and `credit` at the end of `js/gallery-data.js`. The gallery shows the end of the list first.

```sh
cwebp -q 85 -resize 1920 0 shot.png -o img/gallery/084.webp
cwebp -q 72 -resize 640 0 shot.png -o img/gallery/thumbs/084.webp
```

## Header, footer, voting links

These are the same on every page and live in `tools/layout.mjs`. Do not edit them between the `layout:` comments in the HTML files. Change the script, then run:

```sh
node tools/layout.mjs
```

Also run it after changing anything in `css/` or `js/`, so that browsers load the new version.
