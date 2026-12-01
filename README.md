# Jholamanav — झोला मानव!

An original cartoon 3D browser brawler set in a lively Indian vegetable bazaar. Jump straight into the final showdown with Jholamanav, the giant stitched jute-bag boss. Human vendors and shoppers bring the market to life, while the animated chair characters cheer from the sidelines.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`.

## Deploy to Vercel

Import the repository into Vercel or run `vercel` from the project directory. The included `vercel.json` configures Vite's production build and `dist` output directory.

## Controls

- **WASD / arrow keys:** Move
- **Shift:** Sprint
- **Space:** Attack with your current weapon
- **R:** Cycle the spoon, wok pan, and rolling pin; each has different hit strength and reach
- **C:** Dance emote with rotating Hindi dialogue
- **F:** Kick
- **Q:** Dodge (briefly invulnerable)
- **J:** Jump; attack while airborne for a jump attack
- **E:** Weapon special: throw the spoon, smash with the wok, or bonk with the rolling pin
- **Right mouse drag:** Orbit the camera; mouse wheel adjusts distance
- **Escape:** Pause
- **Fullscreen button (⛶):** Enter/exit browser fullscreen during a fight; supported browsers hide their address bar and browser controls.
- On touch screens, use the directional pad, RUN, and the on-screen fight buttons; drag the scene to look around.
- Mobile play requests landscape orientation; if the browser blocks it, rotate the phone when prompted.

Choose an outfit and bag skin in the lobby; the 3D hero preview updates immediately and your choices are saved on this device. During a fight, cycle between the spoon, wok pan, and rolling pin; each changes the hero's held weapon, normal attack strength, and special move. Use the dance emote to show off and hear a Hindi market line. Choose any of five standalone fights: Aloo Topi, Mirchi Rocket, Maharaja Jhola, Dhol Jhola, or Karela Ninja. Each has a distinct silhouette, costume, color, size, and combat style, plus its own entrance and taunt. Collect vegetables to restore health. Market vendors and shoppers greet you up close, panic and run when a boss attacks or falls, and the friendly chair characters flinch or celebrate from the sidelines.

Each boss has four escalating phases: Normal, Angry, Vegetable Powered, and Giant. Bag swings, ground slams, fast charges, and aimed three-shot vegetable volleys are telegraphed; bright, spinning projectiles leave visible trails and turn toward the player. Bosses can also eat collected vegetables to restore health. The player swings a market spoon and can throw it at the boss; hits cause a strong knockback, and the player falls in a death animation when health runs out. Use spoon swings, kicks, jump attacks, the returning-spoon throw, and timed dodges to win your selected fight.

## Settings and performance

Sound on/off, music volume, sound-effects volume, and graphics quality are saved in LocalStorage. Low quality disables real-time shadows and lowers render resolution; Medium and High enable larger shadow maps and higher render-resolution caps. Repeated scenery uses instanced meshes, and the renderer caps pixel density to keep mobile and integrated graphics in mind.

Music and effects are synthesized in-browser; the game does not require external audio assets. All 3D characters and scenery are built from original Three.js geometry.

Dialogue is spoken in Hindi using the browser's available speech voice when supported. The Sound toggle and sound-effects volume control dialogue playback; voice availability depends on the device and browser.

The bazaar includes colorful produce stalls with Hindi price boards and varied vegetables, crates, human vendors and strolling shoppers, animated chair side characters, a moving day/night lighting cycle, fog, drifting clouds, the original animated cardboard-box hero, a giant woven market-bag boss with green handles, red piping, and a printed Hindi label, synthesized combat cues, and pooled hit/pickup particle bursts.

## Credits

Designed and Created by **Yatharth**  
Creative Head **Neeraj**  
**Full credit**
