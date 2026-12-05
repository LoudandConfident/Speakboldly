// One original storyboard, displayed through six SVG viewports without changing the image.
const sheet='/images/studio/gift-of-magi-storyboard.webp';
const descriptions=[
 'Della counts her savings at the kitchen table, her long hair falling over her shoulder',
 'Della has a short haircut while the hairdresser holds the long hair she has sold',
 'Della chooses a silver watch chain at a shop counter',
 'Jim sells his treasured pocket watch to a shopkeeper',
 'Jim chooses a pair of decorative combs for Della’s hair',
 'Della and Jim exchange the combs and watch chain and discover each other’s sacrifice'
];
export function storySceneArt(index,id='story'){
 const col=index%3,row=Math.floor(index/3);
 return '<svg viewBox="'+(col*512)+' '+(row*512)+' 512 512" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="'+id+'-scene-'+index+'"><title id="'+id+'-scene-'+index+'">'+descriptions[index]+'</title><image href="'+sheet+'" x="0" y="0" width="1536" height="1024"/></svg>';
}
