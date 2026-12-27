# All the art in the game

Every place, person and thing that is drawn, with its name in the code in `this style`.

**To see them:** start the game, open **Settings** and press **See all the art**. You can walk round every place and room there, and change the hour and the weather. Click a person to see all their faces.

## Places

| Name | What is there |
|---|---|
| `town` Phulera | The home town: 12 buildings, stream, bridge |
| `city` The city | Main road with traffic, towers, mall, cinema, metro, market street, park, building site, small houses, sea front |
| `junction` Railway junction | Platforms, trains that come, wait and leave, shops, autos outside |
| `highway` Highway dhaba | Dhaba with charpais, trucks, petrol pump, tyre shop, toll plaza, mustard fields |
| `ride-bus` Journey by bus | You watch your bus go past villages, a river bridge, mustard and windmills, dry hills and a temple, then a town. It repeats |
| `ride-train` Journey by train | The same land, from the railway line |
| `yard` Show yard | Every vehicle, prop, animal and thing in rows, with names |

The city is called **Mahanagar** for now. Change it in one line at the top of `src/world/city.ts`, and every board changes with it.

The city's railway station leads to the junction, and the junction leads back. You reach the city from the map, once you buy the tapri there.

**Weather for any place:** rain, dust, fireworks, haze, wet ground, festival decorations, and any hour from 4 in the morning to 11 at night.

## Rooms

**Town:** Hostel room `1`, Polytechnic classroom `2`, Town bank `3`, Cyber cafe `4`, Home `6`, Your office `8`, Rented room `9`, Hospital `12`

**City:** Open office `102`, Phone showroom `103`, Cinema hall `104`, Police station `106`, City bank branch `107`, Cafe `108`, Bhojanalaya `109`, Post office `110`, Jewellery shop `111`, Coaching class `112`, Shared PG room `113`, Metro coach `114`, Call centre `115`, Supermarket `116`, Wedding hall `117`, City flat `118`, The top floor `119`

**Highway:** Highway dhaba, inside `153`

**Journey and others:** Sleeper coach `201`, Bus, inside `202`, HR cabin `203`, Station waiting room `204`

The sleeper coach, bus and metro have moving views in their windows.

## People (66)

Dhanraj, the rival `dhanraj`, Sweet shop owner `clerk`, Masterji `masterji`, Amma `amma`, Baba `baba`, Guddi `guddi`, Imran `imran`, Shanta ma’am `shanta`, Pillai uncle `pillai`, Rocky `rocky`, Mehra uncle `mehra`, Night walker `stranger`, Shopkeeper `shop`, Chai bhaiya `chai`, Schoolgirl `girl`, Pet shop owner `cyber`, Hospital desk `desk`, Morning walker `man1`, Neighbour `woman1`, Farmer `farmer`, Boy with a kite `boy`, Bus conductor `cond`, HR manager `hr`, Office boss `boss`, Office friend `coder`, New intern `intern`, Police officer `inspector`, Constable `constable`, Security guard `guard`, Ticket examiner `tte`, Porter `porter`, Auto driver `autodriver`, Taxi driver `taxidriver`, Delivery rider `delivery`, Cafe worker `barista`, Dhaba cook `cook`, Waiter `waiter`, PG owner `landlady`, Roommate `roommate`, Second roommate `roommate2`, Jeweller `jeweller`, Office lady `banker`, Phone shop seller `salesgirl`, Gym trainer `recovery`, Man in a hurry `agent`, Caller at a desk `callagent`, Coaching teacher `teacher`, Doctor `doctor`, Nurse `nurse`, Postman `postman`, Building worker `builder`, Site engineer `engineer`, Street cleaner `sweeper`, Street seller `vendor`, Fisherwoman `fisher`, Truck driver `trucker`, Toll collector `tollman`, Soldier going home `soldier`, Grandmother on the train `grandma`, College student `student`, City aunty `aunty`, Shop owner `sardar`, Bride `bride`, Groom `groom`, Singer `busker`, Little boy `child1`, Little girl `child2`

**Faces, for everyone:** `calm`, `happy`, `push`, `worry`, `sad`, `cry`, `angry`, `shock`, `shy`, `tired`

## Vehicles (36)

**Two and three wheels:** Auto rickshaw `auto`, Green auto `autogreen`, E-rickshaw `erickshaw`, Scooter `scooter`, Motorbike `bike`, Motorbike with rider `riderbike`, Delivery scooter `delivery`, Cycle rickshaw `cyclerickshaw`, Handcart `handcart`

**Cars:** Small car `hatch`, Car `sedan`, City taxi `taxi`, Big car `suv`, Wedding car `wedding`, Police jeep `police`, Ambulance `ambulance`, School van `van`

**Buses and trucks:** City bus `citybus`, AC bus `acbus`, Country bus `statebus`, Night bus `sleeperbus`, Painted truck `truck`, Delivery van `tempo`, Vegetable pickup `vegtruck`, Water tanker `tanker`, Garbage truck `trash`

**Rail:** Railway engine `loco`, Sleeper coach `coach`, General coach `coachred`, Metro coach `metro`, Metro front `metrohead`

**Work and water:** Tractor and trolley `tractor`, Road roller `roller`, Digger `digger`, Fishing boat `boat`, Red boat `boatred`

## Props (67)

**Street:** Bench `bench`, Two bins `dustbin`, Traffic light `trafficlight`, Bus shelter `busshelter`, Police barrier `barricade`, Traffic cones `cone`, Letter box `letterbox`, Transformer `transformer`, Mobile tower `tower`, Generator `generator`, Row of cycles `parkedbikes`

**Stalls:** Pani puri cart `panipuri`, Juice stall `juice`, Sugarcane juice `sugarcane`, Chai stall `chaistall`, Fruit stall `fruit`, Flower stall `flowers`, Second-hand books `books`, Clothes rail `clothes`, Phone covers and SIMs `covers`, Coconut water `coconut`, Ice cream cart `icecream`, Roasted corn `corn`

**Station:** Platform bench `platformbench`, Luggage trolley `trolley`, Weighing machine `scale`, Drinking water `watertap`, Railway signal `signal`, End of the line `buffer`, Ticket gates `gate`, Heap of bags `luggage`

**Building site:** Cement mixer `mixer`, Bricks `bricks`, Sand heap `sand`, Concrete pipes `pipes`, Steel rods `rods`, Bamboo scaffolding `scaffold`, Tower crane `crane`, Cement bags `cement`, Sheet fence `hoarding`

**Village and road:** Charpai `charpai`, Dhaba table `dhabatable`, Tandoor `tandoor`, Hand pump `handpump`, Well `well`, Haystack `haystack`, Scarecrow `scarecrow`, Roadside temple `shrine`, Petrol pump `petrolpump`, Toll booth `tollbooth`, Milestone `milestone`, Mud hut `hut`, Wind turbine `windmill`, Electric pylon `pylon`, Brick kiln `chimney`

**Park and sea:** Fountain `fountain`, Swings `swing`, Slide `slide`, Statue `statue`, Flower bed `flowerbed`, Sea wall blocks `tetrapod`, Sea telescope `telescope`, Balloon seller's pole `balloons`

**Festival:** Festival tent `shamiana`, Dhol drums `dhol`, Rows of diyas `diyas`, Loudspeakers `speakers`

## Things (57)

**Money:** Note `note`, Bundle of notes `notes`, Coins `coins`, Wallet `wallet`, Clay money pot `gullak`, Gold bangles `gold`, Debit card `card`, Shop bill `bill`

**Papers:** Identity card `idcard`, Rubber stamp `stamp`, Letter from home `letter`, Newspaper `newspaper`, Family photo `photo`

**Phone and tech:** Phone `phone`, Cracked phone `oldphone`, SIM card `sim`, Laptop `laptop`, Headset `headphones`, Charger `charger`

**Travel:** Train ticket `trainticket`, Bus ticket `busticket`, Metro card `metrocard`, Backpack `backpack`, Suitcase `suitcase`, Tin trunk `trunk`, Umbrella `umbrella`, Helmet `helmet`, Room keys `keys`, Folded map `map`

**Home:** Gas cylinder `gas`, Sewing machine `sewing`, Old radio `radio`, Table fan `fan`, Medicine `medicine`, School books `book`, Blouse to stitch `blouse`, Cycle tools `tools`

**Food:** Cutting chai `chai`, Samosa `samosa`, Thali `thali`, Tiffin `tiffin`, Box of sweets `sweets`, Mango `mango`, Green coconut `coconut`

**Work:** Safety helmet `hardhat`, Office badge `badge`, Bucket and mop `mop`, Parcel `parcel`, Clock `clock`

**Festival:** Diya `diya`, Gift `gift`, Garland `garland`, Kite `kite`, Sparkler `cracker`

**Signs:** Heart `heart`, Safe `lock`, Idea `idea`

## Animals (11)

Cow `cow`, Buffalo `buffalo`, Street dog `dog`, Cat `cat`, Goat `goat`, Pigeon `pigeon`, Crow `crow`, White egret `egret`, Monkey `monkey`, Hen `hen`, Camel `camel`
