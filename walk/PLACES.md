# Walking to a landmark

Pick a place in [Walk](https://burhanazeem.github.io/open-cambridge/walk.html), search for it by name, or approach it along the city street network. Drag to look around. For first-person controls, enable **Capture mouse on click** in **Display**, then click the view. Press Esc to release it. Use WASD to move relative to the camera, the left and right arrow keys to turn, or Walk to follow the street. Faster cycles through 1×, 2× and 4×, with an optional slower stroll in the guide. Turn lists connected streets ahead. Pick the turn you want, keep walking or use Go now. Next junction shows choices farther along your route.

| Place | What opens | Nearby street |
| --- | --- | --- |
| [Central Square](https://burhanazeem.github.io/open-cambridge/walk.html#place=central) | The modern intersection, with a switch to an interpretation of 1916 | Massachusetts Avenue at Prospect Street |
| [Harvard Square](https://burhanazeem.github.io/open-cambridge/walk.html#place=harvard) | The kiosk facing the Coop, looking toward Harvard Yard | Massachusetts Avenue |
| [MIT](https://burhanazeem.github.io/open-cambridge/walk.html#place=mit) | The Stata Center terrace | Vassar Street |
| [Hampshire Street](https://burhanazeem.github.io/open-cambridge/walk.html#place=hampshire) | A protected bike lane near Oleana | Hampshire Street |
| [Alewife](https://burhanazeem.github.io/open-cambridge/walk.html#place=alewife) | The present street view. Choose **View potential** for a park over the tracks, then **Add station** for a possible Fitchburg Line stop | Fawcett Street |

The detailed views follow short illustrated paths. City streets, Turn or moving beyond an end of the path returns you to the nearby mapped street. This transition skips the space between the two views. The [Harvard tunnel](https://burhanazeem.github.io/open-cambridge/tour/?scene=empty) and the [MIT student](https://burhanazeem.github.io/open-cambridge/tour/?scene=study) remain separate camera studies.

## On the city street network

[The Foundry at 101 Rogers Street](FOUNDRY.md) opens directly on Rogers Street. Search for **The Foundry**, click the gold entrance for its history, or choose **Geometry** to see the 2018 model.

## Adding a place

- [places.mjs](../viewer/places.mjs) records the search aliases, street entry, local origin, rotation and path. Choose a connected street and test its name and direction. Street coordinates use local east and north in US survey feet. A model uses metres with Y up. Its path gives camera eye positions and either a fixed direction or a target.
- [place-view.js](../viewer/place-view.js) loads models from [the camera tour](../tour/README.md) into the Walk renderer on demand. Share geometry and assets with the camera scene. Document references, reconstruction limits and rights. Leave potential changes behind a separate choice.
- [walk.js](../viewer/walk.js) handles entry, travel, the map and return to a city street. The street graph stays independent. [navigation.mjs](../viewer/navigation.mjs) uses connected endpoints for turns, so passing under a bridge does not create a junction.
- Run `node --test viewer/places.test.mjs viewer/walking.test.mjs`, rebuild with `python3 street_build.py` after [preparing the snapshot](../README.md#rebuild-the-snapshot), and check both directions of travel at phone and desktop sizes.
