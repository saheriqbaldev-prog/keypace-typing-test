# KeyPace — Typing speed test

Test how fast and how accurately you type.

**Live:** https://saheriqbaldev-prog.github.io/keypace-typing-test/

![KeyPace](screenshot.png)

## Features

- Timed tests (15, 30 or 60 seconds) or word-count tests (25 or 50 words)
- Optional punctuation and numbers
- Letters turn dark when right and red when wrong. Extra letters show up, and wrong words are underlined.
- A smooth caret, and lines that scroll as you type
- Backspace goes back into the previous word only if it has a mistake. `Ctrl` + `Backspace` clears a word.
- Results: WPM, raw WPM, accuracy, correct / incorrect / extra / missed characters, and a speed chart with error marks
- A personal best for each test type, saved in the browser
- `Tab` + `Enter` or `Esc` restarts. Works with a phone keyboard too.

## How the score works

WPM counts the characters of correctly typed words (plus their spaces) divided by 5, per minute. Raw WPM counts everything typed. Accuracy is correct keystrokes divided by all keystrokes.

## Tech

Plain HTML, CSS and JavaScript. Typing goes into a hidden `<input>`, and the words are redrawn from it, so it works with any keyboard. The chart is SVG.

Made by [Saher Iqbal](https://saheriqbaldev-prog.github.io/).
