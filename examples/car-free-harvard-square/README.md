# Car-free Harvard Square

**A traffic scenario to discuss, not a City plan.** Draft, December 25, 2026.

Could the middle of Harvard Square close to cars, and could the streets around it cope? A first-pass model built from public data suggests **rerouting may be possible, but at least three constraints need to be addressed first**. The full-area option with buses in the tunnel is estimated to add 2.6–2.9 minutes of network-wide driving time per diverted vehicle (including delay to other drivers), not a measured delay for each individual driver.

1. **Rework the turnaround beside the Old Burying Ground.** It would have to carry about 1,235 vehicles in the morning peak hour. The busiest hour the City's sensor recorded there this fall was 968.
2. **Send the last southbound buses through the MBTA tunnel** that already runs under the Square.
3. **Protect the small streets west of the Square,** Hawthorn Street above all.

This is good enough to help decide what to test. It is not good enough to decide what to build.

![Map of Harvard Square. The closed area is yellow, streets that gain traffic are red, streets that lose traffic are blue, and the bus route is black, dashed where it runs in the tunnel.](scenario.jpg)

*Modeled change in weekday morning peak traffic. Wider lines mean bigger changes.*

## What would close

- **Massachusetts Avenue and Peabody Street** from Dunster Street to just south of the turnaround at Garden Street
- **Brattle Street** from Massachusetts Avenue to Brattle Square
- **JFK Street** from Massachusetts Avenue to Mount Auburn Street, beside Winthrop Square

That is about 1.9 acres of roadway. Emergency vehicles would keep access, and shops would need a delivery window.

The turnaround itself has to stay open. It feeds the eastbound Cambridge Street underpass. Closing it too raises the average delay to four or five minutes and overloads Mount Auburn Street.

## Where the cars go

The model estimates that about 1,400 to 1,900 vehicles pass through the Square in a peak hour today. The model sends most of them to Memorial Drive, Mason Street, Quincy Street and Broadway.

| Weekday morning peak, vehicles per hour in one direction | Today | Scenario | Rough limit | |
| --- | ---: | ---: | ---: | --- |
| Hawthorn Street, southbound | 295 | 435 | 350 | Over |
| Turnaround at Garden Street, into Peabody Street | 955 | 1,235 | 1,100 | Over |
| Plympton Street near the river, northbound | 460 | 620 | 600 | At its limit |
| Ash Street, northbound | 195 | 325 | 350 | Nearly full, and over in the evening |
| Mason Street, eastbound | 510 | 645 | 700 | Nearly full |
| Memorial Drive west of JFK Street, northbound | 415 | 675 | 1,700 | Has room |

The limits are rules of thumb, not signal studies. [All streets, both peaks and the other options](flows.csv).

## Where the buses go

The southbound tunnel starts in Flagstaff Park and comes out on Mount Auburn Street, just past Brattle Square. On December 13, 2026, [the MBTA moved the outbound 71 and 73 into it](https://www.mbta.com/service-changes/winter-2027-service-changes), using buses with doors on both sides. Three routes still drive south through the Square: the 66, 86 and 109. That is about 270 trips a weekday and 16 in the morning peak hour.

- **66 and 86.** The tunnel platform is on the left, so riders can't board there until these routes get two-sided buses. Until then the first pickup could be the existing stop on Eliot Street at Bennett Street.
- **109.** The turn from Cambridge Street into the tunnel is almost a U-turn. The bus could circle the Common first, about 0.6 miles longer.
- **Bennett Street** would be kept for buses, so diverted cars don't block the tunnel mouth. The hotel and garage there would still need access.
- **68 and 69.** These run north past the T, about 70 trips a day. They would have to loop back by Dunster and Mount Auburn Streets.

The tunnel's southbound level would go from about 28 to 44 buses in the peak hour. Its northbound level already handles about 40. Only the MBTA can say whether there is room. The fallback is a bus lane through the plaza.

## How this fits with City work

In January 2026 the City Council [voted 9 to 0](https://cambridgerecord.org/items/por-2026-17.html) to ask for pilot projects in 2026 and to consider closing a section of Brattle Street, with two-way traffic on JFK Street. In March the City [dropped its planned pedestrianization study](https://cambridgerecord.org/items/cma-2026-75.html). It said staff would start a high-level analysis of JFK and Brattle Streets, and that truck turns are one of the challenges.

This scenario covers a larger area. Its estimate for the Brattle Street block alone: traffic elsewhere hardly changes, but the new southbound lane on JFK Street would carry about 785 vehicles in the morning peak hour, roughly all one lane can take. Truck turns are not modeled here.

## A way to test it

1. **Count first.** Hawthorn, Ash and Mason Streets have no recent public counts that we could find.
2. **Try the buses.** Run the 66, 86 and 109 through the tunnel before closing anything.
3. **Close on summer weekends,** and count the same streets again.
4. **Consider weekdays** only if the turnaround and the small streets hold up.

## Open questions

- Which piece is worth testing first: the Brattle Street block, the bus change or a weekend closure?
- Can the City share signal timings for the turnaround, and any newer counts?
- Who at the MBTA can say whether the tunnel has room?

## How far to trust it

**Measured.** Street layout and one-way rules. A City sensor at Massachusetts Avenue and Garden Street. In all, 47 traffic counts, 35 of them from 2022 to 2026. MBTA trips from the June 2026 schedule, adjusted for the December change.

**Estimated.** Every number in the Scenario column, and the "today" figure on any street without a count.

**Known weak spots**

- The model comes within about 5% of a typical count it was fitted to. When recent counts were hidden from it, it missed them by about 25%. Expect errors at least that large on streets with no recent count, including Hawthorn.
- The sensor's northbound readings are erratic. That is why the total through the Square is a range.
- The 12 older counts were cut by 30%, because traffic fell 20 to 38% at the four places with both old and new counts.
- Signals, queues, walking and cycling are not modeled.
- The figures assume every driver still makes the trip. If 15% of the trips through the Square stopped, total driving time in the area would end slightly below today's.

## Sources and files

- Scenario ID: `car-free-harvard-square-1`. Place: Harvard Square and the streets within about 2 km. Main observation period: September 14 to October 30, 2026.
- [flows.csv](flows.csv) has modeled traffic by street, option and peak. The Scenario column above is `outline_buses_in_tunnel`. [counts.csv](counts.csv) has the counts used and what the model gives at each one.
- Buildings, streets and trees come from Open Cambridge at commit `7ff3d5c`, snapshot `cambridge-2026-12-23`. The road network is from [Overture Maps](https://overturemaps.org), December 2026, © OpenStreetMap contributors.
- Counts come from [City traffic sensors](https://data.cambridgema.gov/d/jwtp-n65u) (September and October 2026), the [Mount Auburn Street](https://www.cambridgema.gov/-/media/Files/Traffic/2019innermtauburnproject/mountauburnstreet_postimplementationanalysis.pdf) (2022), [Garden Street](https://www.cambridgema.gov/-/media/files/traffic/2022/gardenst/postinstallationdata/033023gardenstreetsafetyimprovementprojcetlocaltrafficanalysis.pdf) (2023) and [Quincy and Kirkland](https://www.cambridgema.gov/-/media/Files/Traffic/2025projects/quincykirkland/Data/240365cambridgetmc.pdf) (2024) studies, an [older City table](https://www.cambridgema.gov/~/media/files/traffic/atr_4_6_15.pdf) and the MassDOT road inventory.
- The model and this summary were made with Claude, an AI assistant. A separate arithmetic check with ChatGPT independently reproduced the 4.9% in-sample median error and approximately 25% median held-out error from the exported figures, and corroborated several City sensor counts. The package does not include executable assignment/calibration code, origin–destination matrices or unrounded full model outputs; the scenario delay estimate has not been independently rerun. No traffic engineer has reviewed them.

The map is an AI-assisted scenario illustration by the contributor, derived from the Open Cambridge scene at the cited snapshot, public Overture/OSM road data, and modeled flows. Color and route overlays are estimates, not evidence of actual traffic or a confirmed bus alignment. Credit: Cambridge parcel atlas contributors (MIT license), Overture Maps and © OpenStreetMap contributors.
