import { Chess } from "chess.js";
export interface OpponentMoveObservation { positionKey:string; player:string; color:"w"|"b"; san:string; uci:string; moveNumber:number; }
export interface OpponentGame { white:string; black:string; result:"1-0"|"0-1"|"1/2-1/2"|"*"; date:string|null; eco:string|null; opening:string|null; plies:number; whiteFirstMove:string|null; blackFirstMove:string|null; observations:OpponentMoveObservation[]; }
export interface OpeningTendency { name:string; eco:string|null; games:number; wins:number; draws:number; losses:number; percentage:number; }
export interface FirstMoveTendency { move:string; games:number; percentage:number; }
export interface OpponentReport { player:string; games:number; whiteGames:number; blackGames:number; wins:number; draws:number; losses:number; decisiveGames:number; winRate:number|null; scoreRate:number; averagePlies:number; openings:OpeningTendency[]; firstMoves:{white:FirstMoveTendency[];black:FirstMoveTendency[]}; confidence:"insufficient"|"low"|"moderate"|"strong"; confidenceLabel:string; dateRange:{from:string|null;to:string|null}; }
export interface PgnCorpusResult { games:OpponentGame[]; reports:OpponentReport[]; skipped:number; }
export interface ResponseCandidate { san:string; uci:string; games:number; wins:number; draws:number; losses:number; percentage:number; scoreRate:number|null; sampleSize:"single"|"limited"|"observed"; }
export interface ResponsePrediction { player:string; positionKey:string; observations:number; candidates:ResponseCandidate[]; message:string; }
export function positionKey(fen:string):string { const fields=fen.trim().split(/\s+/); if(fields.length<4) throw new Error("Invalid FEN: expected at least four fields"); return fields.slice(0,4).join(" "); }
export function parsePgnCorpus(source:string):PgnCorpusResult {
 const text=source.replace(/^\uFEFF/,"").trim(); if(!text)return {games:[],reports:[],skipped:0};
 const starts=[...text.matchAll(/^\[Event\s/gm)].map(m=>m.index??0);
 const chunks=starts.length>1?starts.map((s,i)=>text.slice(s,starts[i+1]??text.length).trim()).filter(Boolean):[text];
 const games:OpponentGame[]=[]; let skipped=0;
 for(const chunk of chunks)try{
  const chess=new Chess(); chess.loadPgn(chunk); const h=chess.getHeaders(); const history=chess.history({verbose:true});
  const white=h.White?.trim()||"Unknown", black=h.Black?.trim()||"Unknown";
  const raw=h.Result??(chess.isDraw()?"1/2-1/2":"*");
  const result=raw==="1-0"||raw==="0-1"||raw==="1/2-1/2"?raw:"*";
  const observations=history.map((m,i)=>({positionKey:positionKey(m.before),player:m.color==="w"?white:black,color:m.color,san:m.san,uci:m.from+m.to+(m.promotion??""),moveNumber:Math.floor(i/2)+1}));
  games.push({white,black,result,date:h.Date&&!h.Date.includes("?")?h.Date:null,eco:h.ECO||null,opening:h.Opening||h.Variation||null,plies:history.length,whiteFirstMove:history[0]?.san??null,blackFirstMove:history[1]?.san??null,observations});
 }catch{skipped++;}
 return {games,reports:buildOpponentReports(games),skipped};
}
export function predictObservedResponses(games:OpponentGame[],player:string,fen:string,limit=5):ResponsePrediction {
 const key=positionKey(fen), who=player.trim().toLocaleLowerCase();
 const seen=games.flatMap(g=>g.observations.filter(o=>o.player.toLocaleLowerCase()===who&&o.positionKey===key).map(o=>({...o,result:g.result,isWhite:g.white.toLocaleLowerCase()===who})));
 const map=new Map<string,{san:string;uci:string;games:number;wins:number;draws:number;losses:number}>();
 for(const o of seen){const x=map.get(o.uci)??{san:o.san,uci:o.uci,games:0,wins:0,draws:0,losses:0};x.games++;if(o.result!=="*"){if(o.result==="1/2-1/2")x.draws++;else if((o.result==="1-0")===o.isWhite)x.wins++;else x.losses++;}map.set(o.uci,x);}
 const candidates=[...map.values()].map(x=>{const n=x.wins+x.draws+x.losses;return {...x,percentage:seen.length?Math.round(x.games/seen.length*100):0,scoreRate:n?Math.round((x.wins+x.draws/2)/n*100):null,sampleSize:(x.games===1?"single":seen.length<5?"limited":"observed") as ResponseCandidate["sampleSize"]};}).sort((a,b)=>b.games-a.games||a.san.localeCompare(b.san)).slice(0,Math.max(1,limit));
 return {player,positionKey:key,observations:seen.length,candidates,message:!seen.length?"No matching position was found in the supplied games.":seen.length<5?"Limited evidence: this position appeared fewer than five times in the supplied games.":"Observed frequencies from supplied games; not a calibrated prediction of the opponent's next move."};
}
export function buildOpponentReports(games:OpponentGame[]):OpponentReport[]{
 const names=new Map<string,string>(); for(const g of games){if(g.white!=="Unknown")names.set(g.white.toLocaleLowerCase(),g.white);if(g.black!=="Unknown")names.set(g.black.toLocaleLowerCase(),g.black);}
 return [...names.entries()].map(([key,player])=>{
  const played=games.filter(g=>g.white.toLocaleLowerCase()===key||g.black.toLocaleLowerCase()===key);
  let wins=0,draws=0,losses=0,whiteGames=0,blackGames=0,totalPlies=0;
  const om=new Map<string,{name:string;eco:string|null;games:number;wins:number;draws:number;losses:number}>(), fw=new Map<string,number>(),fb=new Map<string,number>();
  const dates=played.map(g=>g.date).filter((d):d is string=>Boolean(d)).sort();
  for(const g of played){const white=g.white.toLocaleLowerCase()===key;const r=g.result==="*"?"unknown":g.result==="1/2-1/2"?"draw":(g.result==="1-0")===white?"win":"loss";
   if(white)whiteGames++;else blackGames++;if(r==="win")wins++;else if(r==="draw")draws++;else if(r==="loss")losses++;totalPlies+=g.plies;
   const name=g.opening||(g.eco? "ECO "+g.eco:"Unclassified opening"), k=(g.eco??"")+"| "+name, e=om.get(k)??{name,eco:g.eco,games:0,wins:0,draws:0,losses:0};e.games++;if(r==="win")e.wins++;else if(r==="draw")e.draws++;else if(r==="loss")e.losses++;om.set(k,e);
   const first=white?g.whiteFirstMove:g.blackFirstMove;if(first){const m=white?fw:fb;m.set(first,(m.get(first)??0)+1);}
  }
  const tendencies=(m:Map<string,number>)=>[...m].map(([move,n])=>({move,games:n,percentage:Math.round(n/Math.max(1,played.length)*100)})).sort((a,b)=>b.games-a.games||a.move.localeCompare(b.move)).slice(0,5);
  const openings=[...om.values()].map(x=>({...x,percentage:Math.round(x.games/Math.max(1,played.length)*100)})).sort((a,b)=>b.games-a.games||a.name.localeCompare(b.name)).slice(0,6);
  const confidence:OpponentReport["confidence"]=played.length<3?"insufficient":played.length<10?"low":played.length<30?"moderate":"strong", known=wins+draws+losses;
  return {player,games:played.length,whiteGames,blackGames,wins,draws,losses,decisiveGames:wins+losses,winRate:wins+losses?Math.round(wins/(wins+losses)*100):null,scoreRate:known?Math.round((wins+draws/2)/known*100):0,averagePlies:played.length?Math.round(totalPlies/played.length):0,openings,firstMoves:{white:tendencies(fw),black:tendencies(fb)},confidence,confidenceLabel:confidence==="insufficient"?"Insufficient sample":confidence==="low"?"Low confidence":confidence==="moderate"?"Preliminary pattern":"Stronger descriptive sample",dateRange:{from:dates[0]??null,to:dates[dates.length-1]??null}};
 }).sort((a,b)=>b.games-a.games||a.player.localeCompare(b.player));
}
export interface ResponseBacktest {
  player:string; totalPlayerMoves:number; evaluatedMoves:number; coveragePct:number; candidatePositions:number;
  top1AccuracyPct:number; top3AccuracyPct:number; meanLogLoss:number; meanBrierScore:number; note:string;
}
/**
 * Leave-one-game-out validation. Every observation in a test game is scored only
 * against matching observations from other games, preventing same-game leakage.
 * Laplace smoothing spans all legal moves in the exact position.
 */
export function evaluateObservedResponseModel(games:OpponentGame[],player:string):ResponseBacktest {
 const who=player.trim().toLocaleLowerCase();
 let totalPlayerMoves=0,evaluatedMoves=0,top1=0,top3=0,logLoss=0,brier=0;
 const positions=new Set<string>();
 for(let heldOut=0;heldOut<games.length;heldOut++){
  const testGame=games[heldOut];
  const testMoves=testGame.observations.filter(o=>o.player.toLocaleLowerCase()===who);
  totalPlayerMoves+=testMoves.length;
  for(const actual of testMoves){
   const training=games.flatMap((g,index)=>index===heldOut?[]:g.observations.filter(o=>o.player.toLocaleLowerCase()===who&&o.positionKey===actual.positionKey));
   if(!training.length)continue;
   let legalUci:string[];
   try{
    const position=new Chess(actual.positionKey+" 0 1");
    legalUci=position.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion??""));
   }catch{continue;}
   if(!legalUci.includes(actual.uci)||!legalUci.length)continue;
   const counts=new Map<string,number>();
   for(const move of training)if(legalUci.includes(move.uci))counts.set(move.uci,(counts.get(move.uci)??0)+1);
   const denominator=training.length+legalUci.length;
   const ranked=legalUci.map(uci=>({uci,count:counts.get(uci)??0,probability:((counts.get(uci)??0)+1)/denominator}))
     .sort((a,b)=>b.count-a.count||a.uci.localeCompare(b.uci));
   const probability=ranked.find(x=>x.uci===actual.uci)!.probability;
   const rank=ranked.findIndex(x=>x.uci===actual.uci);
   if(rank===0)top1++;
   if(rank<3)top3++;
   logLoss-=Math.log(Math.max(probability,1e-15));
   for(const candidate of ranked){const target=candidate.uci===actual.uci?1:0;brier+=(candidate.probability-target)**2;}
   evaluatedMoves++;positions.add(actual.positionKey);
  }
 }
 const pct=(value:number)=>evaluatedMoves?Math.round(value/evaluatedMoves*1000)/10:0;
 return {
  player,totalPlayerMoves,evaluatedMoves,coveragePct:totalPlayerMoves?Math.round(evaluatedMoves/totalPlayerMoves*1000)/10:0,
  candidatePositions:positions.size,top1AccuracyPct:pct(top1),top3AccuracyPct:pct(top3),
  meanLogLoss:evaluatedMoves?Math.round(logLoss/evaluatedMoves*10000)/10000:0,
  meanBrierScore:evaluatedMoves?Math.round(brier/evaluatedMoves*10000)/10000:0,
  note:evaluatedMoves<20?"Small validation sample: treat all metrics as preliminary.":"Leave-one-game-out validation; each test game is excluded from its own training data. Metrics describe this corpus, not future-game guarantees."
 };
}
