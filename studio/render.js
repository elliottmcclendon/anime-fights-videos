// usage: node render.js out.mp4            full render
//        node render.js --stills dir n,n   selected frames as jpg
const{chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.error(e);process.exit(1)});
await p.goto('file://'+path.join(__dirname,'scene.html'));const N=await p.evaluate('N');
const shot=async n=>Buffer.from((await p.evaluate(n=>{draw(n);return cv.toDataURL('image/jpeg',.95)},n)).split(',')[1],'base64');
if(process.argv[2]=='--stills'){const d=process.argv[3];fs.mkdirSync(d,{recursive:true});console.log('frames',N);
 for(const n of process.argv[4].split(',').map(Number))if(n<N)fs.writeFileSync(`${d}/${String(n).padStart(4,'0')}.jpg`,await shot(n));return b.close()}
const t=fs.mkdtempSync(path.join(os.tmpdir(),'duel-'));fs.writeFileSync(t+'/m.json',JSON.stringify(await p.evaluate('META')));
execFileSync('python3',[path.join(__dirname,'audio.py'),t+'/m.json',t+'/a.wav'],{stdio:'inherit'});
const f=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-i',t+'/a.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-preset','medium','-crf','18','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',process.argv[2]],{stdio:['pipe','inherit','inherit']});
for(let n=0;n<N;n++)if(!f.stdin.write(await shot(n)))await new Promise(r=>f.stdin.once('drain',r));
f.stdin.end();f.on('close',c=>{b.close();process.exitCode=c})})();
