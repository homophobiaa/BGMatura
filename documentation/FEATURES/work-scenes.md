# Living scenes: a picture for every work and theme

Every work has a small picture that shows **what its text describes**, and the picture moves gently (#294). The nine
themes have one each. The rules are in [DESIGN.md](../../.claude/DESIGN.md), sections 10.9 (movement) and 11 (drawing).

## How it fits together

`page → sceneForWork() → WorkScene (still image) → player → movers → wind`

| File | Owns |
| --- | --- |
| `src/features/scenes/scene-names.ts` | Which picture a work or an author gets. Own scene, else the theme's picture, else a general one that is always the same for the same work. |
| `src/features/scenes/drawing/kit.ts` | The shared pieces: sky, houses, trees, horses, flames. |
| `src/features/scenes/drawing/poem-scenes.ts`, `prose-scenes.ts`, `theme-scenes.ts` | One entry per picture, with a comment on what it shows. |
| `src/features/scenes/motion/wind.ts` | One wind per scene, noise and springs. |
| `src/features/scenes/motion/movers.ts` | How each kind of thing moves. A part asks for a mover with `data-move`, and gives its numbers in `data-with`. |
| `src/features/scenes/motion/player.ts` | One clock for all scenes on a page; stops off screen, in hidden tabs, when paused, with reduced motion and on slow devices. |
| `src/features/scenes/components/work-scene.tsx` | The component pages use. |
| `src/features/scenes/still-scene.ts`, `scripts/draw-scenes.ts` | Write `public/scenes/<name>.svg`: the drawing at the moment its movement starts. |

The page arrives with a plain lazy image. When the picture comes near the screen, the script loads the same file, puts
it on top in the same pose and starts moving it, so nothing jumps. That pose needs four simulated seconds of wind, which are
worked out in pieces of about 6 ms so that a slow device never freezes. Without JavaScript, with reduced motion, or if a
request fails, the finished picture stays. Drawing code never reaches the browser; only the movement code does.

Authors are shown through one of their works, so no photographs with unknown rights are needed (#272, #275).

## The landscape at the head of a page

`panorama.ts` continues a work's scene to the left, so that the same picture can cross the whole window at the head of the
work's or author's page (#298). It is made from the scene's own drawing: hills roll on from the height and slope they have at
the frame, floors, walls and water go straight on, stars and clouds are repeated, and rain and snow fall over the full width.
Objects are never repeated. The file is `panorama-<scene>.svg`, and `panoramaOf(scene)` gives its name. After changing a
scene, look at its panorama too.

## Landscapes of pages

`wide-scenes.ts` holds landscapes that cross a whole page, such as `wide-practice` above the questions. They are not tied to
a work. `WorkScene` takes `awake={false}` to keep one at rest. Parts with the classes `scene-sun` and `scene-warmth`
answer to the page through CSS (`src/app/notebook.css`).

## Adding or changing a picture

1. Read the text, or a reliable source, and note its place, season, hour, weather and objects.
2. Add or edit the entry in `poem-scenes.ts` or `prose-scenes.ts`; the key is the work's slug.
3. Add the slug to `scene-names.ts` and a row below.
4. Run `npm run scenes:draw` and look at the file. `scenes.test.ts` fails when a file is out of date.

In a part that bends (`tree`), use only absolute `M L C Q Z` in paths: the mover shifts pairs of numbers.

## What each picture shows, and how well it was checked

**Read** = the whole text was read. **In part** = only some chapters or poems were. **Summary** = the text is in
copyright and could not be opened lawfully, so the details come from published summaries and need a check against a
printed copy. Movement that the text does not mention is marked *ours*.

WS = [Уикизточник](https://bg.wikisource.org/), CH = [Читанка](https://chitanka.info/).

| Work | From the text | What moves | Checked |
| --- | --- | --- | --- |
| albena | Whitened houses with blue trim before Easter, one neglected, the waiting cart, the mill's iron chimney | Chimney smoke; horses shift (*ours*) | Read, WS |
| andreshko | The cart sunk in the marsh at night without horses, the bailiff in a wolf-fur coat, icy stars, village lights | Ripples round the cart, stars in sky and water, ducks | Read, CH 5283 |
| az-iskam-da-te-pomnya-vse-taka | Two people on a hill at nightfall, trembling trees, bats, the city in murky smoke | Bats, trees, the haze | Read, CH 6166 |
| balada-za-georg-henih | The poor workshop, an unfinished viola d'amore, visiting shadows | Shadows; a string and dust in the light (*ours*) | Summary |
| balkanski-sindrom | An interrupted performance, spectators taking over the stage | The tugged curtain, the crowd; the searching light (*ours*) | Summary |
| bay-ganyo | The vaulted station, Bay Ganyo at the window of the shunting train waving his cap | The train, the cap, steam | In part, WS |
| bay-ganyo-zhurnalist | Lines written and struck out, mastika and snacks, „Народно величие“ | The pen; the drink trembles (*ours*) | Read, WS |
| borba | Chains, bread and lead, the struggle that boils. No place is given, so a still life | The straining chain, the glow (*ours*) | Read, WS |
| cherna-pesen | Storms over a dark sea, a fiery dawn | Waves; the dawn flares and dims | Read, CH 6147 |
| chesten-krast | A lowered latch, papers and pen, a small chest and bag | The latch; a sheet of paper (*ours*) | Summary, the least certain |
| cis-moll | An open piano, drawn curtains, branches and stars on a summer night | Curtains, branches, stars | Read, WS |
| da-se-zavarnesh-v-bashtinata-kashta | The father's house in the fading evening, the old mother on the threshold | Light in the doorway (*ours*) | Read, WS |
| do-moeto-parvo-libe | Forest, storm, broken branches, deep valleys | Trees, rain, leaves, lightning (*leaves ours*) | Read, WS |
| dve-dushi | Two struggling flames, ash over the tracks | The flames, the ash | Read, WS |
| dve-hubavi-ochi | Two eyes, rays, the veil that never covers them | Rays, the veil | Read, WS |
| epopeya-na-zabravenite | The rocky peak of Shipka, thrown stones and trees, the storm in which the Balkan remembers | Clouds, trees, lightning | In part, WS |
| geratsite | The one tall pine from Rila, the white-walled yard, geese, harvest dawn | The pine, pigeons, geese | In part, CH 5624 |
| gradushka | Heavy ears under the last yellow sun, the climbing cloud | The cloud, the ears, lightning, bursts of hail | Read, WS |
| hadzhi-dimitar | Moon, stars, forest, samodivi in white, the wounded hero with a rifle and broken sabre | Robes, forest, stars | Read, WS |
| istoria | Yellowed pages, thorns and weeds, factories and fields | Weeds; a page (*ours*) | Read, CH 11418 |
| kolko-si-hubava | A comb in long hair full of electricity, a dark room, windows | The comb, sparks | Read, CH 7627 |
| kradetsat-na-praskovi | The old hut under a walnut among vines, peaches, the scarecrow with a hidden bell, heat | The scarecrow twitches, a lizard; almost no wind | In part, CH 4127 |
| molitva | A child catching the first snowflakes | Sparse snow | Read, CH 12119 |
| moyata-molitva | Freedom as a fire in the breast; church, candle and priest are what the poem rejects | The fire, the slipping chain (*our images*) | Read, WS |
| noev-kovcheg | A small ark in fog under stars, a dim lantern, drops into a rusty tin, a hoopoe | Rocking, lantern, drops, fog | In part, CH 52650 |
| novoto-grobishte-nad-slivnitsa | Plain fresh mounds, stormy Vitosha. No crosses: the poem has none | Clouds, grass | Read, CH 4493 |
| obesvaneto-na-vasil-levski | Bare winter field by Sofia, the black gallows, a raven, thorns, mist. The gallows are empty and far off | Thorns, mist, the raven's beak | Read, WS |
| paisiy | A cell on Athos in 1762, the monk with a quill, lamp and icon lamp, stars over a sleeping sea. His face is hidden | Lamp, quill, stars | Read, WS |
| pesenta-na-koleletata | A painted cart coming home, a red moon, acacias, the old master with a cigarette | Turning wheels, moonlight under the trees, the glowing cigarette | Read, WS |
| pismo | Evening sea from a ship, gulls, sails going down behind the horizon, big stars | Gulls, sail, stars | Read, WS |
| po-zhitsata | The road, black swallows crowded on the wire, the small cart. The white swallow is never seen | Swallows, the cart | Read, WS |
| pod-igoto | Zli Dol above Klisura: the hooped cherry-trunk cannon staked to the ground, blue smoke, the lion banner | Fuse, smoke, banner | In part, WS and CH 3753 |
| posveshtenie | The darkened moon, the sea night of Burgas, a ship | Clouds leave the moon, swell, the ship | Read, CH 5991 |
| potomka | Two riders at midnight on the plains by the Danube | Gallop, grass in the wind | Read, CH 11688 |
| predi-da-se-rodya-i-sled-tova | A snowy Dobrudzha night, two riders on mares, a low house, two dogs | Horses, dogs, the lit window | In part, CH 15974 |
| pri-rilskia-manastir | Pointed Elenin peak, bald Tsarev peak, giant firs, a foaming stream. The poem does not describe the monastery | The stream, treetops | Read, WS |
| prikazka-za-stalbata | The white marble staircase with pink veins, the grey crowd, the youth, the Devil with green eyes, yellow dust | The crowd, dust, his eyes | Read, WS |
| shibil | The cobbled street, the blue mountains, the white cloth (mercy), the red carnation | The cloth, the carnation, an eagle | Read, WS |
| spasova-mogila | The steep hill, the oak, the white chapel, a tall cross, fires, dense stars, a falling star | Fires, stars, the falling star | Read, CH 5297 |
| spi-ezeroto | Beeches lowering curved branches over dark still water; nothing else is in the poem | One leaf falls and makes one ring; the branches tremble | Read, CH 6557 |
| stihiya | The muddy river breaking its ice and flooding the town, the wind over the roofs | Water, ice floes, dust | Read, CH 11675 (titled „Стихии“ there) |
| tyutyun | October between vineyards and reddish tobacco fields, a scarecrow, a basket of grapes, the town by the river | Falling leaves, rags, the river | In part, CH 2760 |
| vetrenata-melnitsa | The never-finished windmill with torn wings, a parched hill, Vitosha, a small white cloud | The wings only rock: they never turned | Read, CH 5301 |
| vyara | A test plane in a blue sky | The plane, clouds | Read, WS |
| zatochenitsi | The ship leaving over a sunset-red sea, Athos fading in mist | Tired waves, the ship, mist | Read, WS |
| zhelezniyat-svetilnik | A fire in the hearth, the iron tallow lamp on the hood above it | Both flames and their light | Summary: one quoted sentence |
| zimni-vecheri | A poor foggy street, a frosted poplar, silvered wires, two children with sacks under a lamp | Snow in the lamplight, fog, the window | Read, WS |

„Стих за обикновеното“ has no scene of its own: neither its text nor its author could be confirmed. It shows a theme
picture until someone checks the poem in a printed collection.

## Costs

Pictures are 1 to 10 KB each when compressed. The movement code is loaded after the page and shared by all pages.
Checked by `scenes.test.ts` (every file), `wind.test.ts` and `tests/browser/scenes.spec.ts`.
