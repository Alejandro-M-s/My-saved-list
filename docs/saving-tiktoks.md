# How to Save TikToks & Links from Your Phone

Guardados runs **100% locally on your device**—zero accounts, zero passwords, and zero shared databases.

## 1. iPhone & iPad

iOS keeps **Safari** and **Home Screen apps** in separate storage, so cards saved in one do not appear in the other. Pick one way and stick with it.

**A) Home Screen app (recommended — safest storage)**

1. In Safari, tap **Share → Add to Home Screen**.
2. In TikTok, tap **Share → Copy link**.
3. Open Guardados, tap **+**, then **Paste link from clipboard**. iOS asks you to allow pasting the first time.

**B) Safari + Apple Shortcut (one tap from TikTok; do not install the app)**

1. Open **Settings** in Guardados and copy the Shortcut URL prefix (`https://your-app/?url=`).
2. In Apple's **Shortcuts** app tap **+** and turn on **Show in Share Sheet**.
3. Optional note prompt: add **Ask for Input** (`What matters in this video? (optional)`) and **URL Encode** it.
4. Add **Open URLs** with `https://YOUR-APP-URL/?c=[URL Encoded Note]&u=[Shortcut Input]` (without a note: `https://YOUR-APP-URL/?u=[Shortcut Input]`).
5. In TikTok, tap **Share → More → your shortcut**. Safari opens Guardados and saves the card.

## 2. Android Phone (Native Share Menu)

1. Open Guardados in Chrome and tap **Add to Home screen / Install app**.
2. In TikTok (or any browser/app), tap **Share → Guardados**.
3. The link saves straight into your phone's local IndexedDB storage.

## 3. Desktop Browser (One-Click Bookmarklet)

1. Open **Settings** in Guardados.
2. Drag **"+ Save to Guardados"** to your bookmarks bar.
3. Click it on any TikTok, restaurant page, product, or article to save its link, title, description/selection, and cover image immediately.

## 4. Videos Without Captions or Subtitles (In-Browser Frame Slicing)

If a saved TikTok only shows the restaurant name or product on screen without mentioning it in the caption or subtitles:

1. Save the video to your phone (or take a quick clip) and tap **Analyze video file** on the saved card.
2. Guardados extracts **6 evenly spaced frames directly in your browser** (the raw video file never leaves your phone) and sends only those lightweight frames to your BYOK AI key.
