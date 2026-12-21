// Each scene contains a subject and five phrases that fit that subject, in its focus sound.
const scenes=[
 ['Thrushes in the thorn hedge','TH','bird','thrushes','thread through thorny thickets|thump their feet on thick branches|throw thin twigs through the thorns|thrive on the thickest hawthorn hedge|thrust their beaks through the thorny growth'],
 ['Moths by moonlight','TH','moth','moths','flutter through thin moonlight|brush their wings against the heather|settle beneath three thick leaves|thread through the white heather|fold their wings beneath the thorns'],
 ['Turtles in shallow water','TH','turtle','turtles','push through the shallows|rest beneath thick reeds|thrust their heads through the water|float by three thin stems|slip beneath the thickest weeds'],
 ['The three-thread web','TH','web','spiders','stretch thin threads together|thread their silk through three thorny stems|throw a thread across the thistle|strengthen the threads beneath the leaves|tether thin threads to the thickest twig'],
 ['Feathers in the breeze','TH','bird','feathers','flutter through the air|float beneath three branches|brush the heather on the way down|twirl through thin stems|drift together into the thicket'],
 ['Beetles under bark','B','beetle','beetles','bump beneath birch bark|burrow below a broken branch|balance on brittle bark|browse by brown buds|bring bits of bark back below the branch'],
 ['Butterflies by the bluebells','B','moth','butterflies','bob by the bluebells|brush past the blackberry bushes|balance briefly on blue blossoms|beat their wings beside the brook|breeze beyond the bright buttercups'],
 ['Bumblebees in bloom','B','bee','bumblebees','buzz by big blue blooms|bob between bright blossoms|brush the broadest bluebells|buzz back beyond the blackberry bush|bump by the buttercups beside the brook'],
 ['Shells on the shoreline','SH','shell','shells','shine in the shallow sea|shift as the shore gets washed|show their shapes in the sunshine|shelter tiny shrimps in the shallows|shimmer on the sheltered shore'],
 ['Snails after sunset','S','snail','snails','slide across soft stems|slip silently under smooth stones|seek shelter beside silver sage|slowly scale six sloping stones|settle under small sun-warmed stems'],
 ['Three thistles','TH','plant','thistles','thrive in the thickest thicket|thrust their stems through thin grass|throw their seeds through the thorns|stand beside three thick stems of heather|spread through the thinning meadow'],
 ['Feathered flocks','TH','bird','thrushes','gather beneath the tall hawthorn|thread between three thorny branches|thrill the woods with their song|thump their wings through the thick hedge|thrive where the heather grows thick'],
 ['Thin ice on the pond','TH','pond','thin flakes of ice','gather near three thick reeds|float beneath the branches|thaw along the edge of the path|drift through a thin layer of mist|touch the thinnest reeds by the bank'],
 ['The little frog chorus','F','frog','frogs','float among fresh ferns|follow flies across the field|find five flies near the flat rocks|flick their tongues at flying insects|flip through the ferns beside the fence'],
 ['Caterpillars crossing','K','caterpillar','caterpillars','crawl across curled clover|climb cool cabbage leaves|curl close to cracked bark|creep carefully across the curb|chew crisp clover close to the creek'],
 ['Beavers by the bank','B','pond','beavers','bring branches to the bank|break brittle branches beside the brook|build barriers between big boulders|bundle branches below the bank|bite brown bark beside the bubbling brook'],
 ['Under the lily pads','TH','frog','frogs','float beneath thick lily pads|push through three thin stems|thrust their feet through the shallow water|catch their breath beneath the reeds|rest together by the thickest stems'],
 ['The blackberry patch','B','plant','blackberries','bunch beside brown branches|brush against the brookside bank|bob on brittle brambles|brighten the bramble bush by the barn|bend the broadest branches beside the brook'],
 ['Three threads of silk','TH','web','threads','stretch through a thorny thicket|twist together beneath the leaf|tether three stems to the thorn|thicken where the strands cross|tremble when the wind threads through'],
 ['Crabs near the creek','K/R','shell','crabs','creep across cracked rocks|crawl around a crooked coral ridge|crack crumbs close to the creek|cross the creaking wooden ramp|creep beneath a cluster of rocks'],
 ['Buttercups and clover','B','plant','buttercups','brighten the bank by the brook|bob beneath broad branches|bend beside the bright bluebells|bunch together by the brown bark|brush the boots beside the bridge'],
 ['Heather at sunrise','TH','plant','heather stems','thrive on the thin hillside soil|brush against three thorny twigs|thrust through patches of thin grass|tremble together beneath the breeze|thicken beside the thorny thicket'],
 ['Turtles on the riverbank','TH','turtle','turtles','thump onto the thick mud|stretch their necks beneath the thin branches|breathe through their nostrils by the bank|shuffle through thistles by the path|rest beneath thorny bushes near the water'],
 ['Ferns by the fence','F','plant','ferns','fill the foot of the fence|fold fresh fronds after frost|frame the field with feathery fronds|flutter in the wind beside the farm|flourish where fine fog follows the fence'],
 ['The brown bumblebee nest','B','bee','bees','buzz back to the bank|brush the buds by the brambles|beat their wings above the brown bark|bring bright pollen back to the burrow|bump into buds between the big branches'],
 ['Green grasshoppers','G','caterpillar','grasshoppers','gather among green grasses|grip the greenest blades near the gate|glide above the grass by the garden|go around the gravel at the edge|gather near the green plants by the grove'],
 ['The thorny branch','TH','plant','thorny branches','thicken beneath the tree|thread through the thin wire|brush the path where the thistles grow|thrust through three gaps in the fence|tangle together beneath the thick leaves'],
 ['Fish in the shallows','SH','pond','fish','shelter in the shaded shallows|shift past the shining shells|shoot beneath the shivering reeds|show their shadows in the shallow water|shelter beside a shelf of shells'],
 ['The snail trail','TH','snail','snails','slide through the thin grass|thread around the thistle stems|settle beneath the thick leaves|crawl through the wet earth together|leave thin trails beneath the heather'],
 ['Birds beyond the bridge','B','bird','blackbirds','bounce beyond the bridge|bathe beside the brook|browse beneath broad branches|bring bits of bark back to their nests|burst into song by the blackberry bush'],
 ['Feathers beneath the wing','TH','bird','thrushes','smooth their feathers beneath their wings|breathe softly through the thinning mist|thread their way through the thorny hedge|settle beneath three thick branches|gather together where three trails meet'],
 ['Sea foam and smooth stones','S','shell','smooth stones','sit beside the salty sea|shine as the sun sets|shift beneath the soft sea foam|slide down the slope as the sea swells|settle silently beside the smallest shells'],
 ['Three leaves on the path','TH','plant','leaves','flutter through thin autumn mist|slide beneath the thorny hedge|gather on the path by three thistles|brush together under the heather|tumble through the thin grass by the path'],
 ['Dragonflies at dusk','D','pond','dragonflies','dart down to the dark water|dip beside drifting duckweed|dodge drops near the damp bank|dart down the ditch beside the daisies|dance above the dark pond as dusk deepens'],
 ['Moth wings on the wall','TH','moth','moths','rest beneath the thick brick shelf|flutter through the thinnest gap|gather together near the warmth|brush their wings against the smooth wall|slip through the doorway beneath the wreath'],
 ['Tiny toads','T','frog','toads','toddle toward tall reeds|turn toward the trickling stream|tuck themselves under the tangled twigs|take tiny turns along the trail|tap their toes beside the tilted tree'],
 ['Bright beetle shells','B','beetle','beetles','blink in the bright light by the bank|bump between bits of broken bark|back beneath a bundle of birch twigs|brush the base of the broadest branch|bury themselves below the brown bracken']
];

export const dailyArtLabels={bird:'A bird on a branch',moth:'A winged insect with patterned wings',turtle:'A turtle swimming among reeds',web:'An orb web between stems',beetle:'A beetle on a leaf',bee:'A bumblebee beside blossoms',shell:'A shell in the shallows',snail:'A snail moving along a leaf',plant:'A cluster of plants with flowers',pond:'Water with reeds and ripples',frog:'A frog by the pond',caterpillar:'An insect on a stem'};
const capitalize=text=>text[0].toUpperCase()+text.slice(1);
export const dailyTwisters=Array.from({length:365},(_,index)=>{
 const round=Math.floor(index/scenes.length),at=(index+round*11)%scenes.length;
 const [title,sound,art,subject,verbs]=scenes[at];
 const phrases=verbs.split('|'),phrase=round%5;
 const lead=round<5?'Three':'Those three';
 const easy=lead+' '+subject+' '+phrases[phrase]+'.';
 const hard=easy+' '+capitalize('then they '+phrases[(phrase+1+(round>=5?1:0))%5])+' and '+phrases[(phrase+3)%5]+'.';
 return {id:'day-'+(index+1),title,sound,art,easy,hard};
});
const cairoDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
const cycleStart=Date.UTC(2026,0,1),dayMs=86400000;
export function dailyTwisterIndex(now=new Date()){
 const parts=cairoDate.formatToParts(now);
 const number=type=>Number(parts.find(part=>part.type===type).value);
 const days=(Date.UTC(number('year'),number('month')-1,number('day'))-cycleStart)/dayMs;
 return ((days%dailyTwisters.length)+dailyTwisters.length)%dailyTwisters.length;
}
