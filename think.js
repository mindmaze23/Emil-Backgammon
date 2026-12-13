importScripts('./chess.js','./engine.js');
onmessage=({data:{fen,historyMoves,board,turn,level}})=>{
 const game=fen?new Chess(fen):null;
 if(game&&historyMoves.length<=7&&historyMoves.length){
  const start=new Chess();
  if(historyMoves.every(m=>start.move(m))&&start.fen()===fen){
   postMessage(search(start,null,turn,level));return
  }
 }
 postMessage(search(game,board,turn,level))
}