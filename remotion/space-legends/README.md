# Space Legends

A 30-second vertical clip (1080×1920, 30 fps) about five NASA spacecraft, in Thai. Built with Remotion and Three.js from the 3D models in this repository.

The project also holds **Voyager**, a 44.5-second clip about Voyager 1 with a Thai voice-over and word-by-word captions. See [Voyager](#voyager).

Four more narrated clips follow the same pattern: **Cassini** and **Ingenuity** (41.5 s each), **CassiopeiaA** (35 s) and **Webb** (44.5 s). See [The other narrated clips](#the-other-narrated-clips).

## Run it

```bash
npm install
npm run assets   # builds public/ from ../../3D Models and ../../Images and Textures
npm run dev      # preview in Remotion Studio
npm run render   # writes out/space-legends.mp4 and the smaller out/space-legends-upload.mp4
```

Each narrated clip has its own render command: `npm run render:voyager`, `render:cassini`, `render:ingenuity`, `render:cassiopeia-a` and `render:webb`.

`npm run assets` and the render commands need `ffmpeg` on the PATH. `public/` is generated and not committed, so run it once after cloning.

If Remotion cannot download its own browser, add `--browser-executable=<path to Chrome> --chrome-mode=chrome-for-testing` to the render command.

## Structure

| Path | What it holds |
| --- | --- |
| `src/SpaceLegends.tsx`, `src/Voyager.tsx` | Scene order and cut times of each clip |
| `src/Clips.tsx` | The list of the other narrated clips |
| `src/scenes/` | One component per scene; Voyager has its own folder, and each newer clip has one file with its scenes and cut times |
| `src/captions/` | Word timings of the voice-over |
| `src/components/` | 3D stage, model loader, stars, flame, captions, grain |
| `src/theme.ts` | Colours, font, easing |
| `scripts/prepare-assets.mjs` | Copies models and images, and paints logos out of textures |
| `scripts/synth.mjs` | The synthesiser all scores use |
| `scripts/make-audio.mjs` | Space Legends score and sound effects |
| `scripts/make-audio-voyager.mjs` | Voyager score, ducked under the voice, and the levelled voice track |
| `scripts/make-audio-clips.mjs` | The same for the other four narrated clips |

Cuts sit on the beats of the 120 BPM score. If you move a cut in `src/SpaceLegends.tsx`, move it in `scripts/make-audio.mjs` too.

## On-screen facts

| Scene | Claim | Source |
| --- | --- | --- |
| Hook, Saturn V | 111 m tall, about a 36-story building; sent people to the Moon | [NASA: What Was the Saturn V?](https://www.nasa.gov/learning-resources/for-kids-and-students/what-was-the-saturn-v-grades-5-8/) |
| Lunar Module | Apollo 11 was the first mission to land astronauts on the Moon, in 1969 | Same page |
| Space Shuttle | 135 missions, 1981 to 2011 | [NASA: Space Shuttle](https://www.nasa.gov/space-shuttle/) |
| Hubble | 27,000 km/h, one orbit about every 95 minutes | [NASA: Hubble FAQs](https://science.nasa.gov/mission/hubble/overview/faqs/) |
| Perseverance | Landed on Mars on 18 February 2021 | [NASA: Mars 2020](https://science.nasa.gov/mission/mars-2020-perseverance/) |

The pictures are illustrations. The flame, the Martian ground and the camera positions are invented, and sizes between scenes are not to scale.

## Voyager

Put the voice recording at `voiceover/voyager.mp3` before `npm run assets`. The folder is not committed; without the file the Voyager audio is skipped and the clip cannot render.

Cut times follow the phrases in `src/captions/voyager.json`. A new recording needs new word timings, new cut times in `src/Voyager.tsx`, and the same changes in `scripts/make-audio-voyager.mjs`.

| Scene | Claim | Source |
| --- | --- | --- |
| Hook, Distance | One light-day from Earth on 18 November 2026, almost 26,000 million km; a signal takes 24 hours each way | [NASA: Voyager 1 reaches one light-day](https://www.nasa.gov/news-release/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/) |
| Journey | Launched in 1977 | [NASA: Voyager 1](https://science.nasa.gov/mission/voyager/voyager-1/) |
| Speed | About 61,155 km/h, which is 17 km/s. The running figure is 17 km times the seconds since the clip began | Same news release |
| Signal | Science data lost on 14 November, back on 19 December 2026 after 35 days, with help from 1981 records | Press only: [CNN](https://www.cnn.com/2026/12/23/science/voyager-1-resumes-science-data), [Interesting Engineering](https://interestingengineering.com/space/voyager-1-science-data-returns) |
| Signal (record) | Greetings in 55 languages, Thai among them, and what the Thai one says | [NASA: Greetings](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/) |

One line runs through the whole Signal scene: the signal, the silence, the line in the 1981 records, the 35-day calendar, the signal again and the rim of the record. Change `src/scenes/voyager/Signal.tsx` with that in mind.

The Earth and the probe are not to scale. The chat bubbles, the signal trace, the paper records and the gold disc are drawings, not real data or documents. The Thai line on the record scene is a translation of NASA's English gist, not the recorded words.

## The other narrated clips

Put the recordings at `voiceover/cassini.mp3`, `ingenuity.mp3`, `cassiopeia-a.mp3` and `webb.mp3` before `npm run assets`. They are not committed. Cut times sit at the end of each scene file; move a cut there and in `scripts/make-audio-clips.mjs`.

Each clip keeps one visual rule: Cassini's gold path, Ingenuity's gold hops, the orange iron of Cassiopeia A, and Webb's red points that turn gold.

| Clip | Claim | Source |
| --- | --- | --- |
| Cassini | 22 orbits through a gap about 2,000 km wide | [NASA: Grand Finale](https://science.nasa.gov/mission/cassini/grand-finale/overview/) |
| Cassini | Enceladus is about 500 km wide and has a global saltwater ocean | [NASA: Enceladus](https://science.nasa.gov/saturn/moons/enceladus/) |
| Cassini | The last signal took 83 minutes to reach Earth | [NASA: End of mission timeline](https://science.nasa.gov/mission/cassini/grand-finale/cassini-end-of-mission-timeline/) |
| Ingenuity | 72 flights, 17.0 km, almost 1,000 Martian days against a plan of 30; blade damage at the last landing | NASA's end-of-mission release, January 2024 |
| Ingenuity | 1.8 kg, which weighs as much on Mars as 0.68 kg on Earth; 2,537 rpm; a piece of the Wright brothers' aircraft under the solar panel; first flight to 3 m | JPL press material for the first flight, 2021 |
| Cassiopeia A | What the model is built from, and green for iron in the original file | [Chandra: Cassiopeia A in 3D](https://chandra.si.edu/photo/2009/casa2/) |
| Cassiopeia A | Iron of 70,000 Earth masses, oxygen of one million; oxygen is about 65% of the body | [Chandra: Elements of life](https://chandra.si.edu/photo/2017/casa_life/) |
| Webb | Sunshield 21.2 × 14.2 m, 85 °C and −233 °C; 5.4 m fairing; 178 release mechanisms; over 300 single points of failure | [NASA: Sunshield](https://science.nasa.gov/mission/webb/webbs-sunshield/), [NASA: Webb](https://science.nasa.gov/mission/webb/) |
| Webb | 18 segments, 6.5 m, against Hubble's 2.4 m | [NASA: Webb's mirrors](https://science.nasa.gov/mission/webb/webbs-mirrors/) |
| Webb | Coldest air temperature measured on Earth, −89.2 °C at Vostok in 1983 | [Guinness World Records](https://www.guinnessworldrecords.com/world-records/66137-lowest-temperature-recorded-on-earth) |

What is drawn rather than real data:

- **Cassini:** flight paths, plumes, the cut through Enceladus (not to scale), the fuel gauge and the entry glow.
- **Ingenuity:** the ground, the route on the map, the aircraft drawing, the size of the cloth and the shape of the blade damage.
- **Cassiopeia A:** the model's colours are changed so that iron stands out. In the squares, one pixel of the full-size frame is one Earth. The body, blood vessels and bones are simplified.
- **Webb:** the folding, the rocket, the positions of the red points (300 stand for "over 300"), the spacing of the five layers and the galaxies.

## Usage rights

- **NASA material:** the end card credits NASA and says NASA did not make or endorse the clip. NASA and JPL logos are painted out of the Space Shuttle, Perseverance, Voyager and Ingenuity textures. Check [NASA's media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media) before using the clip in an advertisement.
- **Font:** Kanit, SIL Open Font License.
- **Audio:** generated by code in this folder, with no samples.
- **Remotion:** free for individuals and small teams; larger companies need a [licence](https://www.remotion.dev/license).
