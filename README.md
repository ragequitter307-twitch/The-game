# Mini Mayhem — Multiplayer 3D Party Game

A browser game starter project. Players on Windows, ChromeOS, Mac, or phones can join the same hosted game using a normal browser.

## Run it on your computer

1. Install Node.js (the server host needs Node.js).
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000` in Chrome.

The browser game itself does not need to be installed. Other devices cannot join your local `localhost` address; use a public host for that.

## Put it online so friends can join

A simple option is Render:

1. Create a GitHub account if you don't have one.
2. Upload this entire project folder to a new GitHub repository.
3. Sign in to Render and choose **New → Web Service**.
4. Connect the repository.
5. Set **Build Command** to `npm install`.
6. Set **Start Command** to `npm start`.
7. Deploy. Render will give you a public `https://...` website address.
8. Share that address with friends. Everyone opens it in Chrome and enters a name.

Keep the server running while people play. The public website is the shared multiplayer room.

## Controls

- W A S D or arrow keys: move
- Mouse: rotate camera (click the game first to lock the mouse)
- Space: jump
- Shift: sprint
- Escape: release mouse lock

## Current prototype notes

This is a playable multiplayer foundation with shared player positions, lobby, round rotation, Color Block, Don't Fall, Obstacle Rush, and Rising Floor themes. It is an early prototype, not a finished commercial Fall Guys-scale game. The server currently handles joining, player state, round timers, and basic elimination checks. The next development pass should add dedicated mechanics and testing for each minigame, reconnect handling, room codes, winner selection, and anti-cheat validation.
