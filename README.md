# Speed Typing Game

A modern speed typing game built with vanilla HTML, CSS, and JavaScript.

## Features

- Random sentence generator with Easy, Medium, and Hard difficulty levels
- Timer that starts on the first keystroke
- WPM and accuracy tracking in real time
- Character-by-character visual feedback with green and red highlighting
- Monkeytype-style floating typing mirror above the sentence
- Local high scores stored with `localStorage`
- Top 5 leaderboard
- Results screen with time taken, WPM, and accuracy
- Responsive dark UI with smooth animations
- Theme selector with persisted visual presets
- Optional typing sound effects using the Web Audio API

## Files

- `index.html` - main page structure
- `style.css` - all styling and animations
- `script.js` - game logic, scoring, and storage
- `README.md` - documentation

## How to Run

1. Open `index.html` in a browser.
2. Choose a difficulty level.
3. Click **Start Game**.
4. Type the sentence shown on the screen.
5. Review your results and high score placement when you finish.

## Scoring Rules

- WPM = `(total_characters / 5) / (time_in_minutes)`
- Accuracy = `(correct_characters / total_characters) * 100`

## Notes

- The game disables input after each completed round.
- High scores are stored locally in the browser and persist between sessions.
- The leaderboard keeps the top 5 runs sorted by WPM, then accuracy, then fastest time.
