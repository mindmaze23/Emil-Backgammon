importScripts('./chess.js','./engine.js','./anti.js');
onmessage=({data:{anti,fen,historyMoves,board,turn,level}})=>{
 if(anti){postMessage(searchAnti(new Anti(fen),level));return}
 const game=fen?new Chess(fen):null;
 if(game&&historyMoves.length<=7&&historyMoves.length){
  const start=new Chess();
  if(historyMoves.every(m=>start.move(m))&&start.fen()===fen){
   postMessage(search(start,null,turn,level));return
  }
 }
 postMessage(search(game,board,turn,level))
}