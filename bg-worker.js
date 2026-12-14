importScripts('./bg-engine.js', './bg-master.js');
onmessage = ({ data: { pos, level } }) => {
  if (level !== 10) {
    postMessage(rankBG(pos, level)[0]?.seq || []);
    return;
  }
  try {
    const ranked = rankMaster(pos, {
      budgetMs: 6000,
      onProgress: seq => postMessage({ seq, done: false })
    });
    postMessage({ seq: ranked[0]?.seq || [], done: true });
  } catch {
    postMessage({ seq: rankBG(pos, 5)[0]?.seq || [], done: true });
  }
};
