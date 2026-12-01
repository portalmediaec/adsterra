import ZAI from 'z-ai-web-dev-sdk';
async function main() {
  const zai = await ZAI.create();
  const r1 = await zai.functions.invoke('web_search', { query: 'api3.adsterratools.com publisher stats.json response fields impressions clicks cpm revenue example', num: 8 });
  for (const item of r1) console.log('- ' + item.name + '\n  ' + item.url + '\n  ' + (item.snippet||'').slice(0,200));
}
main().catch(e => { console.error(e.message); process.exit(1); });
