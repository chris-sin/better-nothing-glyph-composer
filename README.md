<div align="center">

<img src="demo/title.svg" alt="BNGC" width="640" />

# Better Nothing Glyph Composer (ツ)

**Turn your songs into light for every Nothing Phone.**

[**Open the app**](https://better-nothing-glyph-composer.pages.dev/) · [Features](#-features) · [How to use](#-how-to-use) · [Discord](https://discord.com/channels/930878214237200394/1275717674634051661)

<img src="demo/effects.gif" alt="Ten of the light effects for the Glyph Matrix, moving to a song" width="720" />

</div>

Make your own ringtones with light patterns for the back of your Nothing Phone, known as "Glyphs". Drop in a song, let the app make a light show or build it block by block, and import it in Nothing's Composer app. Everything runs in your browser, and your songs stay there.

## 👾 Demo

**A timeline for every light**, or a whole show made from the music:

![The timeline with a light show for Phone (2)](demo/timeline.png)

**83 light effects** for the Glyph Matrix, which follow your song:

![The effects for Phone (3), with their settings](demo/effects.png)

**Draw it yourself**, frame by frame. The previous drawing shows in red:

![A smiling face, drawn on the matrix of Phone (4a) Pro](demo/drawing.png)

<details>
<summary>Videos</summary>

https://github.com/user-attachments/assets/c1c50cbe-a1ae-49be-8d99-273252b56eb7

https://github.com/user-attachments/assets/c75d99f3-87ec-4478-bbb7-96d15cb12880

https://github.com/user-attachments/assets/0dbcb302-aa48-467d-81e9-e0b2097639b0

</details>

## 📱 Supported phones

| Phone | Lights |
| --- | --- |
| Phone (1) | 5, or 15 separate zones |
| Phone (2) | 33 zones |
| Phone (2a), Phone (2a) Plus | 26 zones |
| Phone (3a), Phone (3a) Pro | 36 zones |
| Phone (4a) | 6, or 7 with the red light (unofficial) |
| Phone (4b) | 4 (beta) |
| Phone (3) | 25×25 Glyph Matrix, in its own editor |
| Phone (4a) Pro | 13×13 Glyph Matrix, in the same editor (beta) |

Phone (3a) Lite has a single notification light and the CMF phones have none, so there is nothing to compose for.

## 🚀 Features

**For all phones**

- **Your music**: drop an audio file, trim it, or open a finished glyph `.ogg` to change it
- **Undo and redo** for everything, with the name of each step
- **Floating phone**: puts the phone in a small window, so that your work gets the whole screen
- **Projects**: save your work as a file and go on later
- **Quick tour** on your first visit. Settings can replay it

**Phones with light bars**

- **Timeline**: drag, resize, split and copy blocks that snap to each other and to the beat
- **Auto mode**: makes a light show from the music. Five styles with their own settings: choose the sound to follow, the lights and the part of the song, and build up a show in layers
- **Play along**: hold the keys 1 to 9 while the song plays
- **Collapsible lights**: edit a long light, such as the ring of Phone (2), as one row, or each of its segments

**Phones with a Glyph Matrix**

- **83 effects** that follow your song, with live previews, a search, their own settings and animations for the start and end
- **Drawing**: pen, lines, shapes, fill and mirrors in both directions, over an effect or on black. The previous drawing shows in red, to help you with the next one
- **Video**: turns a video into light

## 🎨 How to use

1. **Pick Your Phone and a Song**:

   - Choose your phone at the top, then drop a song (or a glyph `.ogg`) anywhere on the page and trim it.

2. **Make the Lights**:

   - Let the app do it in the **Auto** tab, or **tap a light** on the phone to add a block at the playhead.
   - **Double click** a timeline row to add a block there.
   - **Drag** a block to move it, also to another row, or drag either end to change its length. Blocks snap to each other and to the beat.
   - **Hold keys 1 to 9** while the song plays to play the lights along with it.
   - **Right click** for effects and more, or change the selected blocks in the side panel.
   - On a phone with a **Glyph Matrix**, pick an effect, or press **Draw frames** and draw on the matrix.
   - The **Help** tab lists every shortcut.

3. **Save Your Creation**:

   - Press **Export .ogg**.

4. **Apply Your Ringtone**:
   - Open the official Composer app from Nothing.
   - Go to 'Library' via the 3-dash icon (make sure you have existing recordings for the icon to appear).
   - Use the top-right 3-dot menu to import your saved file.
   - Scroll to the top of 'Library' if you can’t find your file, preview it, and set it as your default ringtone.

## 🛠️ Development

Uses [Bun](https://bun.sh), and nothing else, as its package manager.

```bash
bun install
bun run dev                       # Start the dev server
bun run build                     # Type check and build to dist/
bun run lint

bun run test --run                # Unit tests (not `bun test`, which skips the setup)
bunx playwright install chromium  # Once, before the browser tests
bun run test:e2e:update           # Take your own reference screenshots
bun run test:e2e                  # Browser tests
```

`e2e/assets/` has a few short songs, made for this project, to try things out with. `bun run readme-images` takes the pictures of this page again (needs FFmpeg and a running `bun run preview`).

## 🤝 Contributors

<table>
  <tr>
    <td align="center"><a href="https://github.com/chris-sin"><img src="https://github.com/chris-sin.png?size=160" width="80" alt="" /><br />chris-sin</a></td>
    <td align="center"><a href="https://github.com/TheKekMan"><img src="https://github.com/TheKekMan.png?size=160" width="80" alt="" /><br />TheKekMan</a></td>
    <td align="center"><a href="https://github.com/SebiAi"><img src="https://github.com/SebiAi.png?size=160" width="80" alt="" /><br />SebiAi</a></td>
  </tr>
</table>

Want to join? Issues and pull requests are welcome, or say hi on [Discord](https://discord.com/channels/930878214237200394/1275717674634051661).

The glyph format is documented by SebiAi's [custom-nothing-glyph-tools](https://github.com/SebiAi/custom-nothing-glyph-tools). This app wouldn't exist without it.

## 📄 License

GNU General Public License v3.0. The phone drawings have [their own license](src/components/phone/LICENSE.txt).

A hobby project, not affiliated with Nothing. *Made with ❤️ by chris.\_.sin*
