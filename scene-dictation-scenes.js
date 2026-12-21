// Source titles and publishers verified with YouTube oEmbed.
const scenes=[
 ["Pivot!", "8w3wmQAMoxQ", "TBS", "Write down one direction Ross gives while they carry the sofa."],
 ["Ross Gets a Spray Tan", "hc1C0I6x3lI", "Friends", "Write down one instruction Ross hears before the spray tan."],
 ["Ross Flirts With the Pizza Lady", "c3hh1AYMo7o", "TBS", "Write down one line Ross uses to start the conversation."],
 ["Joey Asks Phoebe To Teach Him French", "QtY22npY-8M", "Friends", "Write down one English line Joey uses to ask for help."],
 ["The Importance of Unagi", "9vhQsGK7X2U", "TBS", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["Lightning Round", "uYM1uQ7QrTc", "TBS", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Joey Doesn't Share Food", "dGLObch14e4", "Friends", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["Rachel Quits Her Job", "52bI5n8CWlc", "TBS", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["Ross Can't Get His Leather Pants Back On", "QXG6NvBRcrI", "Friends", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["They Don’t Know That We Know They Know We Know", "jFlzE6tg0S8", "Friends", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Bracelet", "0nD2mjZ1dIo", "TBS", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["Rachel and Phoebe Take a Literature Class", "5xiYuZJU4n4", "TBS", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["Chandler is Transferred to Yemen", "ImN2ze6opHE", "TBS", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["The Smelly Cat Jingle", "ukiD7YyCK9g", "TBS", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Rachel Hires Tag As Her Assistant", "MIreiuR-Db0", "TBS", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["Ross Debuts His Music Skills", "z0PJnc8BFTk", "TBS", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["Monica's Thanksgiving Dinner is Ruined", "oFKbvpXJ83w", "TBS", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["Joey’s Most Embarrassing Acting Job?", "j6n4k70fNV4", "Friends", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Phoebe Asks How Joey and Mike Know Each Other", "n-_1CYpjyIo", "TBS", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["Ross Gives the Gift of Bagpipes", "KvyF2PIJ694", "Friends", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["The Girls Take Their Apartment Back", "o-NuXSWtL2s", "TBS", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["Chandler And Monica’s Proposal", "ZalJQs4odMU", "TBS", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Everyone Crashes Chandler's Bath", "GHqpgxMWHRM", "Friends", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["Monica’s Thousand Dollar Tip", "vdBOcOtmWjw", "TBS", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["Rachel Works On Her Gossiping Problem", "XbywiblA1eQ", "TBS", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["Ross Says Rachel", "L81XWiDgmTk", "TBS", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Joey Tries to Hide His New Job as a Waiter", "vvz8SPg6CEw", "TBS", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["What Happened To Ross At Disneyland?", "c9xMC7lx7sY", "TBS", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
 ["Joey Gets His Head Stuck in a Turkey", "Q1JwgIsQb5M", "Friends", "Listen for a question. Replay it, then write it exactly as you hear it."],
 ["Chandler Doesn’t Like Dogs", "yd0STRJW8i0", "TBS", "Pick one short reply and write it down. Listen again for the words that run together."],
 ["Joey and Phoebe Scheme Over Baby Food", "wBMrFpklx5U", "Friends", "Write down a line that shows how a character feels. Read it back in the same tone."],
 ["The New Year's Resolution Bet", "TLPdxz2wioA", "HBO Max", "Listen for a word or phrase you could use in your own conversation. Write the whole line."],
].map(([title,videoId,publisher,prompt])=>({title,videoId,publisher,prompt}));

const rotationStart=Date.UTC(2026,11,21);
const fortnight=14*86400000;
const cairoDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});

export function friendsSceneRotation(now=new Date()){
 const parts=Object.fromEntries(cairoDate.formatToParts(now).map(({type,value})=>[type,value]));
 const localDay=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));
 const period=Math.max(0,Math.floor((localDay-rotationStart)/fortnight));
 const start=period*4%scenes.length;
 return {period,scenes:scenes.slice(start,start+4),nextDate:new Date(rotationStart+(period+1)*fortnight)};
}
