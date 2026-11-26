import { DotLottie } from './vendor/index.js';
DotLottie.setWasmUrl(new URL('./vendor/dotlottie-player.wasm',import.meta.url).href);
const $=s=>document.querySelector(s);
const assets={hearts:{src:'./assets/galya-hearts-transparent.lottie',title:'Сердечки без фона',bytes:756296},thinking:{src:'./assets/galya-thinking-figma-transparent.lottie',title:'Галя думает · по Figma',bytes:774365},cookThinking:{src:'./assets/galya-cook-thinking-transparent.lottie',title:'Повар думает без фона',bytes:876500},discount:{src:'./assets/galya-discount-transparent.lottie',title:'Скидка без фона',bytes:908660},cook:{src:'./assets/galya-cook-transparent.lottie',title:'Повар без фона',bytes:911420},transparent:{src:'./assets/galya-laugh-transparent.lottie',title:'Смех без фона',bytes:755710},basket:{src:'./assets/galya-basket-new-transparent.lottie',title:'Новая корзина без фона',bytes:890959}};
let active='hearts',paused=false,detailPlayer=null,customUrl=null,loadVersion=0;
let sequenceOn=false,sequenceReady=false,sequenceItems=[],sequenceIndex=0,sequenceRun=0;
const cachedData=new Map();
const base={autoplay:true,loop:true,useFrameInterpolation:false,renderConfig:{autoResize:true,freezeOnOffscreen:false,devicePixelRatio:Math.max(2,window.devicePixelRatio||1),quality:100}};
const player=new DotLottie({...base,canvas:$('#galya'),src:assets.hearts.src});
window.galyaPlayer=player;
function config(){const src=assets[active].src;return {...base,...(cachedData.has(src)?{data:cachedData.get(src)}:{src}),speed:Number($('#speed').value),loop:sequenceOn?false:$('#loop').checked,autoplay:!paused};}
function updateMeta(){const a=assets[active];$('#meta').textContent=`${a.title} · ${new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(a.bytes/1000)} КБ\nВ интерфейсе: 64 × 64 · ${player.totalFrames} кадров\n${player.duration.toFixed(2)} с · растровые кадры`;}
function sync(){paused?player.pause():player.play();if(detailPlayer){paused?detailPlayer.pause():detailPlayer.play();}document.body.classList.toggle('paused',paused);$('#play-toggle').textContent=paused?'Продолжить':'Пауза';}
player.addEventListener('load',()=>{updateMeta();sync();$('#notice').textContent='';});
player.addEventListener('loadError',()=>{stopSequence();paused=true;sync();$('#notice').textContent='Не удалось воспроизвести этот файл. Попробуйте другой .lottie или .json.';$('#meta').textContent='Ошибка загрузки';});
player.addEventListener('complete',()=>{
  if(sequenceOn){
    if(!sequenceReady)return;
    if(sequenceIndex+1<sequenceItems.length){sequenceIndex++;playSequenceItem();}
    else if($('#loop').checked){sequenceIndex=0;playSequenceItem();}
    else {stopSequence();paused=true;sync();$('#sequence-status').hidden=false;$('#sequence-status').textContent='Все анимации показаны';}
  }else if(!$('#loop').checked){paused=true;sync();}
});
function load(){loadVersion++;$('#meta').textContent='Загружаю анимацию…';player.load(config());if(detailPlayer)detailPlayer.load(config());}
function updateSequenceUI(){
  $('#sequence-toggle').textContent=sequenceOn?'Остановить показ':'Запустить все';
  $('#sequence-toggle').setAttribute('aria-pressed',String(sequenceOn));
  $('#sequence-status').hidden=!sequenceOn;
  $('#loop').parentElement.lastChild.textContent=sequenceOn?' Повторять весь показ':' Повторять';
}
function stopSequence(){sequenceRun++;sequenceOn=false;sequenceReady=false;updateSequenceUI();player.setLoop($('#loop').checked);detailPlayer?.setLoop($('#loop').checked);}
function playSequenceItem(){active=sequenceItems[sequenceIndex];$('#animation').value=active;$('#sequence-status').textContent=`${sequenceIndex+1} / ${sequenceItems.length} · ${assets[active].title}`;load();}
async function startSequence(){
  const run=++sequenceRun;
  sequenceOn=true;sequenceReady=false;paused=false;updateSequenceUI();sync();
  sequenceItems=['basket','discount','cook','transparent','hearts',...(assets.custom?['custom']:[])].flatMap((key,index,items)=>[items[index-1]==='cook'?'cookThinking':'thinking',key]);
  $('#sequence-status').textContent='Готовлю анимации…';
  try{
    await Promise.all([...new Set(sequenceItems)].map(async key=>{const src=assets[key].src;if(cachedData.has(src))return;const res=await fetch(src);if(!res.ok)throw new Error('load');const data=await res.arrayBuffer();if(run===sequenceRun)cachedData.set(src,data);}));
    if(run!==sequenceRun)return;
    sequenceReady=true;sequenceIndex=0;playSequenceItem();
  }catch(error){if(run!==sequenceRun)return;stopSequence();$('#notice').textContent='Не удалось загрузить все анимации. Попробуйте запустить показ ещё раз.';}
}
$('#sequence-toggle').addEventListener('click',()=>{if(sequenceOn){stopSequence();paused=true;sync();}else startSequence();});
$('#animation').addEventListener('change',e=>{stopSequence();active=e.target.value;load();});
$('#play-toggle').addEventListener('click',()=>{paused=!paused;sync();});
function restart(){player.setFrame(0);detailPlayer?.setFrame(0);paused=false;sync();}
$('#restart').addEventListener('click',restart);$('#avatar-replay').addEventListener('click',restart);
$('#speed').addEventListener('change',e=>{player.setSpeed(Number(e.target.value));detailPlayer?.setSpeed(Number(e.target.value));});
$('#loop').addEventListener('change',e=>{if(!sequenceOn){player.setLoop(e.target.checked);detailPlayer?.setLoop(e.target.checked);}});
$('#detail-toggle').addEventListener('click',()=>{const open=$('#detail').hidden;$('#detail').hidden=!open;$('#detail-toggle').setAttribute('aria-expanded',String(open));$('#detail-toggle').textContent=open?'Скрыть увеличенный просмотр':'Увеличить до 256 × 256';if(open){detailPlayer=new DotLottie({...config(),canvas:$('#detail-canvas')});detailPlayer.addEventListener('load',()=>{detailPlayer.setFrame(player.currentFrame);sync();});}else{detailPlayer?.destroy();detailPlayer=null;}});
$('#file').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;stopSequence();if(customUrl){cachedData.delete(customUrl);URL.revokeObjectURL(customUrl);}customUrl=URL.createObjectURL(file);assets.custom={src:customUrl,title:file.name,bytes:file.size};const option=$('#animation option[value="custom"]');option.hidden=false;option.textContent=file.name;$('#animation').value='custom';active='custom';load();});
$('#composer').addEventListener('submit',e=>{e.preventDefault();const text=$('#prompt').value.trim();if(!text)return;$('#message').textContent=text;$('#prompt').value='';$('#notice').textContent='Это экран проверки анимации, без подключения к ответам Гали.';restart();});
$('#back').addEventListener('click',()=>{$('#message').textContent='Дай рецепт борща';$('#notice').textContent='';restart();});
$('#history').addEventListener('click',()=>{$('#notice').textContent='Локальный пример для проверки качества Lottie. История чата не подключена.';});

$('#background-toggle').addEventListener('click',()=>{const dark=$('.detail-surface').classList.toggle('dark');$('#background-toggle').textContent=dark?'Светлая подложка':'Тёмная подложка';});

startSequence();
