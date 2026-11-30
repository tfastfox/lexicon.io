# Lexicon

Lexicon is a word game. A secret word is hidden. You guess real English words, and the game tells you how many letters those guesses share with it. Order does not matter, and the game does not mark letters the way Wordle does.

## Files

- `lexicon-v13.html` is the full game (daily word, challenge codes, multiplayer rooms, leaderboards, saved logins). This copy does not change how it plays.
- `lexicon-easy.html` is a separate file for new and casual players. It uses the same Firebase project, so rooms, challenges, the daily leaderboard, and saved usernames still work. Playing alone does not require a sign-in, and it still works if you are offline.

Once this is on GitHub Pages, the easy game is at [https://tfastfox.github.io/lexicon.io/lexicon-easy](https://tfastfox.github.io/lexicon.io/lexicon-easy).

## What the easy copy makes easier

The hard part for a new player is the rule, and how long it takes to try it. The full game explains the shared-letter count in small type under a menu of modes, then asks you to pick one of 10 levels. Levels 7–10 also hide how long the word is. There is no hint if you get stuck, and a rejected word only says it was not found.

`lexicon-easy.html` changes the way you start and the help you get. The secret-word rule itself is the same, so a room or a daily word still matches the full game.

- The first visit opens a three-step how-to-play. The middle step shows the word CATS and lets you tap guesses, including a scramble that scores a perfect number but is not a win.
- The menu leads with a large **Play** button. Easy (4 letters) is selected already. Medium and Hard are one tap. You are a guest until you choose to add a name.
- After each guess, a sentence says what the number means. Zero means none of those letters are in the word. The right letters in the wrong order are spelled out.
- On Easy, Medium, and Hard you can reveal a letter (up to two), ask for a real word to try, or tap one of three starter words. Showing the answer asks you to confirm first.
- A word the dictionary does not know gets a plain suggestion of what to do next, including a close spelling when one is available. Guessing the same word again is pointed out instead of scored twice.
- Guesses can be 3 letters long. The letter tracker is one tap to cross a letter off, a second tap to mark it as in the word, and a third tap to clear it.
- Buttons, the guess box, and the letter tiles are larger, and the text is lighter.
- Today’s word, friend challenges, online rooms, and the leaderboard are under **Other ways to play**. The 10-level list is still there. Expert puzzles still hide the word length, and letter hints stay off for those.
- The easy copy remembers its own tutorial and last screen, so opening it does not move you around inside the full game.
