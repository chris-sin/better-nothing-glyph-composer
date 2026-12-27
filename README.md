# 🌟 Better Nothing Glyph Composer (ツ)

Bring your Nothing Phone's tones to life with light and sound! This side project is my attempt to add a fun and creative twist to my Nothing Phone (1) experience. As an already overworked developer, I put this together in my spare time, so any help is greatly appreciated. With this app, you can craft custom ringtones from your favorite audio files and synchronize them with the light patterns on the back of your Nothing phone, known as "Glyphs".

## 👾 Demo

Screenshot:

![Screenshot BNGC](demo/SS.png)

Videos:

https://github.com/user-attachments/assets/c1c50cbe-a1ae-49be-8d99-273252b56eb7

https://github.com/user-attachments/assets/c75d99f3-87ec-4478-bbb7-96d15cb12880

https://github.com/user-attachments/assets/0dbcb302-aa48-467d-81e9-e0b2097639b0

## 📱 Supported phones

| Phone | Lights |
| --- | --- |
| Phone (1) | 5, or 15 separate zones |
| Phone (2) | 33 zones |
| Phone (2a), Phone (2a) Plus | 26 zones |
| Phone (3a), Phone (3a) Pro | 36 zones |
| Phone (4a) | 6, or 7 with the red light (unofficial) |
| Phone (4b) | 4 (new, not tried on a real phone yet) |
| Phone (3) | 25×25 Glyph Matrix, in its own editor |
| Phone (4a) Pro | 13×13 Glyph Matrix, in the same editor (new, not tried on a real phone yet) |

Phone (3a) Lite has a single notification light and the CMF phones have none, so there is nothing to compose for.

## 🚀 Features

- **Load Audio Files**: Import your favorite `.mp3` or `.ogg` files to start creating.
- **Media Controls**: Easily play, pause, stop, and seek through your audio tracks.
- **Auto mode**: Makes a light show from the music, for all Nothing Phones with light bars. Five styles, each with its own settings: choose the sound to follow, the lights and the part of the song, and build up a show in layers. Rhythm adds normal blocks that are easy to edit
- **Collapsible lights**: Edit all segments of a long light as one row, for example the ring of Phone (2), and expand it again for the details
- **Floating phone**: Puts the phone preview in a small window, so that the timeline gets the whole screen
- **Glyph Matrix**, for Phone (3) and (4a) Pro:
  - 83 light effects that follow your song, with live previews, their own settings and animations for the start and end
  - Draw single frames by hand, over an effect or on black, with a pen, lines, shapes, fill, mirrors in both directions and copy and paste
  - Turn a video into light, or open a finished ringtone and draw on it
- **Quick tour**: Shows newcomers around on their first visit, with a demo show to look at. Settings can replay it
- **Glyph Editing**: Customize Glyphs with an intuitive editor that feels like a professional timeline tool.
- **Interactive Glyph Blocks**:
  - Add as many glyph blocks as you'd like
  - Don't like a glyph block? Delete it.
  - Drag to move a block around
  - Select to Trim and adjust
  - Keyboard gestures like spacebar to play/pause
  - Auto Generate Glyph effects
  - Generate Glyph Blocks on basis of custom parameters
  - ...and tons more
- **Visual Navigation**: Scroll to explore your glyph edits on track effortlessly.
- **Tip**: Hovering over elements for a while will show a helpful pop up with tips in most cases!

## 🎨 How to Use (Instructions)

1. **Pick Your Phone and a Song**:

   - Choose your phone at the top, then drop a song (or a glyph `.ogg`) anywhere on the page and trim it.

2. **Make the Lights**:

   - Let the app do it in the **Auto** tab, or **tap a light** on the phone to add a block at the playhead.
   - **Double click** a timeline row to add a block there.
   - **Drag** a block to move it, also to another row, or drag either end to change its length. Blocks snap to each other and to the beat.
   - **Hold keys 1 to 9** while the song plays to play the lights along with it.
   - **Right click** for effects and more, or change the selected blocks in the side panel.
   - The **Help** tab lists every shortcut.

3. **Save Your Creation**:

   - Press **Export .ogg**.

4. **Apply Your Ringtone**:
   - Open the official Composer app from Nothing.
   - Go to 'Library' via the 3-dash icon (make sure you have existing recordings for the icon to appear).
   - Use the top-right 3-dot menu to import your saved file.
   - Scroll to the top of 'Library' if you can’t find your file, preview it, and set it as your default ringtone.

## 🛠️ Development

This project uses [Bun](https://bun.sh) as its only package manager. Please don't commit lockfiles from other package managers.

```bash
bun install        # Install dependencies
bun run dev        # Start the dev server
bun run build      # Type check and build to dist/
bun run lint       # Lint
bun run preview    # Preview the production build
```

## 🧪 Testing

This project includes comprehensive test coverage to ensure reliability and correctness.

### Running Tests

```bash
# Run all tests once
bun run test --run

# Run tests in watch mode
bun run test

# Run tests with UI
bun run test:ui

# Run tests with coverage
bun run test:coverage
```

> Use `bun run test`, not `bun test`. The latter starts Bun's own test runner, which ignores the Vitest setup.

### Browser Tests

These build the app and check it in Chromium, including saving and re-importing a ringtone.

```bash
# Once, to download the browser and take your own reference screenshots
bunx playwright install chromium
bun run test:e2e:update

# Run the browser tests
bun run test:e2e

# Accept changed screenshots, after looking at them
bun run test:e2e:update
```

Reference screenshots are not in Git, so take them from a version you know is good before you start changing things. Without them, the first run saves new ones and reports those tests as failed.

### What the Tests Cover

- `src/__tests__/`: the block store and undo, CSV export and import, device details, auto-generation, Glyph Matrix effects and drawings, audio analysis and video frames. Test sounds are created in code.
- `e2e/`: the real app in Chromium with real audio decoding and FFmpeg, on both editors.

### Sample Songs

`e2e/assets/` has three short songs made for this project: `house` (124 BPM), `lofi` (80 BPM, quiet) and `drum-and-bass` (174 BPM, very loud). `themes.json` holds the exact time of every drum hit, which the beat-sync tests compare with the exported light. Load them into the app to try things out by hand.

`cover.mp3` is a short sound with album art, for the effects that show it.

To change the songs, edit `e2e/scripts/generate-themes.ts` and run `bun run generate-themes` (requires FFmpeg).

## 📜 Early Release Notes

- **Stay Humorous**: Remember, this is an early version, so let's keep a light-hearted approach while using it! 😄
- **More Demo & Discussion**: Available on this forum channel on [Nothing's official discord server channel](https://discord.com/channels/930878214237200394/1275717674634051661)

## 📫 Contributing

Contributions are welcomed! Feel free to open issues or submit pull requests.

## 🙌 Credits

- The design is inspired by the work of [Nothing Glyph Studio](https://github.com/danniel4ev/Nothing-Glyph-Studio) by [danniel4ev](https://github.com/danniel4ev) and contributors. The phone drawings are adapted from it, with permission and under its [MIT license](src/components/phone/LICENSE.txt). Thank you! 💡
- Special thanks to the amazing contributors behind [custom-nothing-glyph-tools](https://github.com/SebiAi/custom-nothing-glyph-tools)! For their comprehensive technical documentation. It guided me through the process and demystified the magic behind Nothing Glyphs! 🚀
- A huge thank you to SebiAi (creator of the above) for generously dedicating time to checkout and test my project. His feedback and support were invaluable! 🙏🎉

## 📄 License

This project is licensed under the GNU General Public License v3.0.

---

Happy Composing! 🎵✨
Disclaimer: I am not affiliated with Nothing. This is just a personal hobby project.

---

_Made with ❤️ by Krishnagopal Sinha_

## 🤝 Donation Links

[![Donate with PayPal](https://raw.githubusercontent.com/stefan-niedermann/paypal-donate-button/master/paypal-donate-button.png)](https://paypal.me/krishnagopalsinha)

## TODO:

-[X] Auto Generate Glyphs

-[X] Exit confirmation feat. as while sliding on laptop one may trigger back gesture

-[X] Read glyph data from input ogg files

-[ ] Solve existing github issues

-[X] Add various effect feature

-[X] Snap to grid feature added, with BPM support and stuff!

-[X] Custom Rom Glyph Data Export

-[ ] Fix Timeline preview in composer or make it empty ish or somthing?

-[X] UI Refresh :eyes:

-[X] Add audio beat map / waveform

-[ ] Add visualizer or would that just slow the website down ?
