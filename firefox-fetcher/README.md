# SillyImageSearch Fetcher (Firefox add-on)

For image boards whose Cloudflare check stops SillyTavern's server. With this add-on, the Image Search extension asks those sites from Firefox itself: your own browser, with the pass you got there, as if you browsed the site.

- It only asks sites you allowed (it shows an Allow page the first time a site is used; remove them in the add-on's settings).
- It only asks when you search or open a picture: searches one a second per site, pictures 4 at a time per site, like the site's own pages load them.
- Pictures and videos are first fetched right in SillyTavern's tab and handed to the page without copying, so big files don't go through Firefox's main process (that is what made all of Firefox lag before 1.4.0). Only when the site refuses that does the add-on itself get them.
- When the site stops requests sent from the add-on itself, it asks from a quiet tab of that site instead: one tab per site, on the site's tiny robots.txt page (not its home page, with its scripts and ads), closed after 1 minute unused. Closing it yourself is fine; a new one opens when needed. It is never brought to the front.
- When even that tab gets the check, or Firefox will not load it in the background, nothing opens by itself: a Check button blinks softly next to Library in the picker, and you tap it when you are ready (or use "Do the Cloudflare check" in Setup → Site accounts). Then the site opens in front so you can pass the check, and you're back in SillyTavern.
- Pixiv (1.5.0): once you allow pixiv.net, Image Search asks Pixiv through Firefox with your own Pixiv login. Pixiv's picture server (i.pximg.net) counts as pixiv.net, and the add-on adds the "came from pixiv.net" note it asks for to Image Search's Pixiv requests only (never to your own browsing on Pixiv). Since 1.6.0 the note is added by Firefox's own request rules, only while pixiv.net is allowed and only to Image Search's requests, so no add-on code runs on your browsing (1.5.x checked requests itself, which could slow SillyTavern down).
- It only talks to SillyTavern pages on 127.0.0.1 or localhost.
- Every step gives up after a while (1 minute for a search, 3 for a picture or video) instead of waiting forever.
- It collects nothing and sends nothing anywhere else.

## Install (Firefox for Android)

Firefox only keeps add-ons that Mozilla has signed. Signing is free and takes a few minutes:

1. On addons.mozilla.org, log in with a Mozilla account and open the Developer Hub → Submit a New Add-on → **On your own** (not listed on the site).
2. Upload `sillyimagesearch-fetcher-1.6.0.zip` (the files of this folder, zipped with `manifest.json` at the top). Mozilla checks it automatically and gives you a signed `.xpi` to download.
3. On the phone: Firefox → Settings → About Firefox → tap the Firefox logo 5 times ("Debug menu enabled") → back to Settings → **Install extension from file** → pick the `.xpi`.
4. In SillyTavern: Image Search settings → Setup → Site accounts → tick **Through Firefox** on the site's row → Check.

To update: Developer Hub → the add-on → Upload a New Version → the new zip, then install the new `.xpi` over the old one the same way.

If "Install extension from file" does not show up in your Firefox, Firefox Nightly for Android has it.
