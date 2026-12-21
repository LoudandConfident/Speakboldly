export const tongueTwisterGroups=[
 ['s-z','S and Z',[
  'Six sleepy seals slide south.',
  'Zoe sees seven zebras.',
  'Sam saves six silver spoons.',
  'Suzie zips six small suitcases.',
  'Six zebras zigzag past seven sleepy seals.',
  'Sam sees Zoe sort six sets of silver scissors.',
  'Seven sleepy zebras squeeze past six snoring seals.',
  'Zoe zips six silver suitcases while Sam counts seven sleepy seals.'
 ]],
 ['sh-ch','SH and CH',[
  'Shy sheep shop for shoes.',
  'Charlie chops chilled cherries.',
  'She chooses shiny shells.',
  'Shelly shares cheese chips with Charlie.',
  'Charlie checks the shiny chairs in Shelly’s shop.',
  'Shy sheep chew cherries while cheerful chicks chase shadows.',
  'Shelly shops for shiny shells, and Charlie shops for cherry chips.',
  'Which cheerful chef chose chips, chopped cherries, and shiny shaker lids?'
 ]],
 ['l-r','L and R',[
  'Lara rolls a lemon.',
  'Red ribbons roll right.',
  'Little rabbits like lettuce.',
  'Lara lays red ribbons along the railing.',
  'Rory rarely rolls little lemons down long ramps.',
  'Red roosters race little rabbits around the round lake.',
  'Lara and Rory roll large lemons around a low, round rail.',
  'Little rabbits rarely race red roosters along a long, rocky road.'
 ]],
 ['p-b','P and B',[
  'Ben bakes berry buns.',
  'Poppy picks purple plums.',
  'Blue birds peck blackberries.',
  'Bella packs pink pears in a big blue bag.',
  'Poppy puts purple plums beside Ben’s blueberry pies.',
  'Ben bakes a big batch of buns while Poppy peels pears.',
  'Busy blue birds bring big berries back to Poppy’s purple porch.',
  'Poppy packs pepper pots, purple plums, and blueberry buns in a big brown basket.'
 ]],
 ['f-v','F and V',[
  'Five frogs find flowers.',
  'Vera visits five farms.',
  'Four foxes follow Vera.',
  'Vera fills five vases with fresh flowers.',
  'Five furry foxes visit four farms for fresh fruit.',
  'Vera finds five velvet vests in a very fine fabric shop.',
  'Four fast foxes follow Vera’s van through five fields of flowers.',
  'Vera visits five farmers, finds four fine vases, and fills them with violets.'
 ]],
 ['th','TH sounds',[
  'Three thin threads.',
  'These three things shine.',
  'Theo thinks things through.',
  'Three thick threads tangle together.',
  'Those three thoughtful thinkers thank Theo.',
  'Theo thought those three thick threads were thinner.',
  'Three thoughtful brothers threaded thin thread through three leather loops.',
  'Those three thoughtful brothers thought the thick threads were thinner than these.'
 ]],
 ['t-d','T and D',[
  'Tina taps tin tins.',
  'Dina draws dancing ducks.',
  'Ten ducks trot to town.',
  'Tina taps twice while Dina draws dots.',
  'Ten tired ducks tiptoe down a dusty trail.',
  'Dina dots the top of ten tiny drawings, then turns them.',
  'Twelve tiny ducks trot down the dusty track before tea.',
  'Tina taps ten tin tins while Dina draws twelve tiny dancing ducks.'
 ]],
 ['k-g','K and G',[
  'Kit counts green cups.',
  'Grace grabs green grapes.',
  'Cool cooks cut cakes.',
  'Kit keeps green grapes in a clean glass.',
  'Grace cooks crisp carrots in a green cooking pot.',
  'Kit counts cups while Grace carries green glass jars.',
  'Quick cooks cut kiwi cakes and give Grace green grapes.',
  'Grace’s guests guess which cook cut the crisp carrots and kept the kiwi cake.'
 ]],
 ['clusters','Consonant clusters',[
  'Spry sprites sprint.',
  'Three green trains glide.',
  'Small stars sparkle.',
  'Fresh croissants cross the counter.',
  'Bright spring sprouts sprout beside striped strawberries.',
  'Six crisp crackers crack as the brass band starts.',
  'Three swift swallows sweep past bright spring blossoms.',
  'Strict snack scouts stack six crisp crackers beside spring sprouts and striped strawberries.'
 ]]
];

const levels=['Warm-up','Tricky','Challenge'];
export const tongueTwisters=tongueTwisterGroups.flatMap(([key,sound,lines])=>lines.map((line,index)=>({
 id:key+'-'+(index+1),sound:key,label:sound,line,level:levels[index<3?0:index<6?1:2]
})));
