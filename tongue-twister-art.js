// Original vector-like drawings rendered on canvas. Scene palettes rotate with the challenge.
const palettes=[
 ['#f9e6c7','#d1b4db','#f4a768','#683e72','#406859'],
 ['#dfede0','#adc7c3','#efab74','#566175','#2d6956'],
 ['#e8ddef','#d2bad8','#ffb58a','#614776','#52756e'],
 ['#f5e2d0','#d0ba9c','#c9896f','#723e57','#4e715c']
];

export function drawTwisterArt(canvas,entry,day,motion=0){
 const ctx=canvas.getContext('2d');
 const [sky,soft,accent,ink,green]=palettes[day%palettes.length];
 const W=canvas.width,H=canvas.height;
 const ellipse=(x,y,rx,ry,color,rotation=0)=>{
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 };
 const path=(steps,fill,stroke=ink,width=3)=>{
  ctx.beginPath();
  for(const [cmd,...args] of steps)ctx[cmd](...args);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
 };
 const line=(x1,y1,x2,y2,color=ink,width=3)=>path([['moveTo',x1,y1],['lineTo',x2,y2]],null,color,width);
 const curve=(x1,y1,x2,y2,x3,y3,color=ink,width=3)=>path([['moveTo',x1,y1],['quadraticCurveTo',x2,y2,x3,y3]],null,color,width);
 const sprig=(x,y,lean,color=green)=>{
  curve(x,y,x+lean*.15,y-85,x+lean,y-150,color,5);
  for(let i=1;i<=4;i++){
   const side=i%2?1:-1;
   ellipse(x+lean*i/8+side*14,y-i*27,21,7,color,side*-.7);
  }
 };
 const flower=(x,y,size)=>{
  for(let i=0;i<5;i++){
   const a=2*Math.PI*i/5;ellipse(x+Math.cos(a)*size,y+Math.sin(a)*size,size*.7,size*.45,accent,a);
  }
  ellipse(x,y,size*.37,size*.37,ink);
 };
 const eye=(x,y)=>{ellipse(x,y,5,5,ink);ellipse(x+1.5,y-1.5,1.5,1.5,'#fff8e6');};
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ellipse(575,84+day%27,67,67,'#fff7dc');
 path([['moveTo',0,304],['quadraticCurveTo',170,195,360,306],['quadraticCurveTo',510,357,720,269],['lineTo',720,430],['lineTo',0,430]],soft,null);
 path([['moveTo',0,360],['quadraticCurveTo',180,293,395,371],['quadraticCurveTo',580,395,720,335],['lineTo',720,430],['lineTo',0,430]],green,null);
 sprig(63,380,-10);sprig(644,390,31);sprig(684,394,-15);
 for(let i=0;i<15;i++){
  const x=60+((day*17+i*83)%615),y=39+((day*7+i*29)%175);
  ellipse(x,y,1.6+i%2,1.6+i%2,i%3===0?accent:'#fff9e9');
 }
 const artwork={
  bird(){
   path([['moveTo',85,372],['quadraticCurveTo',298,326,555,344]],null,ink,10);
   for(const x of [145,527])sprig(x,350,x<300?-40:42);
   path([['moveTo',293,258],['lineTo',159,292],['lineTo',243,218]],accent,ink,4);
   ellipse(348,243,119,68,green,-.12);ellipse(399,258,66,50,accent,-.23);ellipse(433,191,59,58,green);
   path([['moveTo',468,192],['lineTo',518,204],['lineTo',469,218]],accent,ink);
   ellipse(338,221,75,30,ink,-.15);curve(290,225,355,241,400,212,soft,3);
   eye(453,181);line(378,287,367,338,ink,5);line(407,286,405,340,ink,5);
   curve(349,342,370,329,383,340);curve(391,343,412,334,430,341);
  },
  moth(){
   for(const side of [-1,1]){
    ellipse(360+side*94,208,106,57,green,side*.42);
    ellipse(360+side*65,287,76,49,accent,side*-.57);
    for(const offset of [0,1,2])ellipse(360+side*(54+offset*36),195+offset*14,12+offset*2,8+offset*2,sky,side*.5);
    curve(360+side*15,212,360+side*65,176,360+side*165,245,soft,4);
    curve(360+side*9,196,360+side*45,135,360+side*53,123,ink,4);
   }
   ellipse(360,237,15,83,ink);ellipse(360,180,25,22,green);eye(353,174);eye(367,174);
  },
  bee(){
   flower(536,280,34);flower(565,340,22);sprig(534,390,9);
   ellipse(300,170,82,34,'#fff7dc',.63);ellipse(402,160,72,32,'#fff7dc',-.73);
   ellipse(347,238,109,63,accent,-.12);
   for(const x of [297,337,377])ellipse(x,237+(x-337)*-.12,11,54,ink,-.08);
   ellipse(424,224,38,37,ink);eye(432,212);curve(437,195,438,167,462,163);
   for(let i=0;i<4;i++)curve(120+i*24,260,129+i*24,248,143+i*24,250,ink,3);
  },
  beetle(){
   ellipse(355,264,159,70,'#77907a',-.44);
   for(const side of [-1,1])for(let i=0;i<3;i++){
    curve(355+side*51,204+i*38,355+side*(85+i*7),185+i*39,355+side*122,207+i*39,ink,6);
   }
   ellipse(355,251,74,100,accent);ellipse(355,166,42,34,green);
   line(355,179,355,340,ink,5);curve(341,144,313,101,292,109,ink,4);curve(369,144,397,101,418,109,ink,4);
   for(const side of [-1,1])for(const y of [209,258,302])ellipse(355+side*32,y,9,10,ink);
  },
  turtle(){
   for(let i=0;i<4;i++)curve(140+i*107,325,195+i*107,314,226+i*107,325,sky,5);
   ellipse(462,271,77,34,green,-.14);ellipse(503,249,53,38,green);
   ellipse(274,301,38,24,green,-.2);ellipse(412,305,36,26,green,.45);
   ellipse(343,251,124,71,accent);curve(227,263,356,302,460,254,ink,5);
   for(let i=0;i<3;i++)curve(264+i*48,237,287+i*48,174,320+i*48,230,ink,3);
   eye(520,241);curve(511,261,526,267,539,258);
  },
  shell(){
   ellipse(358,329,183,31,soft);
   path([['moveTo',359,340],['bezierCurveTo',205,259,215,155,295,152],['bezierCurveTo',323,109,405,105,431,151],['bezierCurveTo',505,161,517,250,359,340],['closePath']],accent,ink,5);
   for(let i=0;i<7;i++)curve(244+i*38,171+Math.abs(3-i)*8,258+i*31,241,359,332,ink,3);
   for(const x of [132,171,519,551,582])ellipse(x,351-x%24,8+x%8,4,sky);
  },
  snail(){
   ellipse(350,319,190,56,'#88a587',-.19);
   path([['moveTo',211,301],['quadraticCurveTo',285,281,431,278],['quadraticCurveTo',454,276,470,220],['quadraticCurveTo',495,197,524,231],['lineTo',533,285],['quadraticCurveTo',528,329,427,331],['quadraticCurveTo',300,342,211,301],['closePath']],green,ink,4);
   ellipse(345,235,100,88,accent);
   path([['moveTo',270,242],['bezierCurveTo',271,161,397,146,415,238],['bezierCurveTo',431,309,308,320,306,244],['bezierCurveTo',305,208,369,204,373,239],['quadraticCurveTo',375,265,347,258]],null,ink,5);
   line(480,220,472,188);line(511,221,526,186);eye(472,187);eye(526,185);
  },
  frog(){
   ellipse(360,324,170,57,'#8fac8c');
   ellipse(359,266,100,69,green);ellipse(303,207,35,36,green);ellipse(414,207,35,36,green);
   ellipse(280,315,67,26,green,-.25);ellipse(438,315,67,26,green,.25);
   ellipse(350,291,52,39,accent);ellipse(299,211,13,14,'#fff7dc');ellipse(418,210,13,14,'#fff7dc');eye(299,211);eye(418,210);
   curve(309,253,355,285,414,252,ink,5);
   for(const x of [162,528])curve(x,345,x+38,335,x+68,345,sky,4);
  },
  plant(){
   for(let i=0;i<5;i++){
    const x=216+i*69,top=129+((i*57+day*3)%76);
    curve(352,380,x+22,300,x,top,green,7);
    ellipse(x+18,259,34,10,green,-.46);
    ellipse(x-15,297,31,9,green,.51);
    flower(x,top,21+(i%3)*4);
   }
  },
  pond(){
   ellipse(366,293,242,105,'#8faeb7');
   for(let i=0;i<5;i++)curve(176+i*76,287+(i%2)*27,214+i*67,270+(i%2)*31,250+i*65,286+(i%2)*27,sky,4);
   [205,250,485,537].forEach((x,i)=>sprig(x,344,i%2?25:-36));
   ellipse(315,259,41,15,green,-.14);ellipse(417,316,50,15,green,.1);flower(422,296,14);
  },
  web(){
   const cx=362,cy=209;
   const point=(a,r)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];
   for(let i=0;i<10;i++){const a=i*Math.PI/5;line(cx,cy,...point(a,151),'#fff7dc',2.5);}
   for(let radius=32;radius<151;radius+=24){
    const pts=Array.from({length:10},(_,i)=>point(i*Math.PI/5,radius));
    path([['moveTo',...pts[0]],...pts.slice(1).map(pt=>['lineTo',...pt]),['closePath']],null,'#fff7dc',2.5);
   }
   for(const side of [-1,1])for(let i=0;i<4;i++)curve(361+side*6,211+i*7,361+side*27,190+i*11,361+side*34,204+i*12,ink,3);
   ellipse(361,224,17,21,ink);ellipse(361,203,13,12,green);
  },
  caterpillar(){
   curve(150,337,295,267,556,311,ink,10);
   for(let i=0;i<6;i++){
    const x=236+i*44,y=253-((i*11)%26);ellipse(x,y,33,32,i%2===0?accent:green);
    line(x-6,y+23,x-14,y+45,ink,4);
   }
   ellipse(493,220,44,40,green);
   line(480,194,461,164,ink,4);line(507,189,526,164,ink,4);eye(500,210);curve(490,230,504,241,521,222,ink,3);
  }
 };
 ctx.save();
 const flying=['bird','moth','bee'].includes(entry.art);
 ctx.translate(flying?0:motion*7,flying?-motion*11:-motion*2);
 artwork[entry.art]();
 ctx.restore();
}
