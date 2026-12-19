// node gerar.js [chave...] → app/public/img/banners/dica-<k>-pc.webp e -cel.webp
const {chromium}=require('playwright');const path=require('path');const {execFileSync}=require('child_process');
const out=path.join(__dirname,'../../app/public/img/banners');
const TODOS=['feriados','ausencias','trocar','domingo','funcoes','plantao','todas','cores','agenda','planilha','sheets','fechar','calc','placas','noticias','virada','ajuda','horas40','celular','domrel'];
(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const k of (process.argv.length>2?process.argv.slice(2):TODOS))for(const [f,w,h] of [['pc',2400,300],['cel',1200,400]]){
 await p.setViewportSize({width:w,height:h});await p.goto('file://'+path.join(__dirname,'banners.html')+`?b=${k}&f=${f}`);
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 const png=path.join(__dirname,`amostra-${k}-${f}.png`);await p.screenshot({path:png});
 execFileSync('python3',['-c',`from PIL import Image;Image.open("${png}").convert("RGB").save("${out}/dica-${k}-${f}.webp","WEBP",quality=86,method=6)`]);
}
await b.close()})();
