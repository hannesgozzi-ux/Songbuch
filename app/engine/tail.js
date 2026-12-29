/* App-Befehle (Kopfzeile, Tab-Wechsel) */
{const H=window.__host,stopAll=()=>{metStop();plStop();tpStop();tunStop();if(mic.on)micStop();if(cgSeq)cgRun();if(rec.el&&!rec.el.paused)rec.el.pause();if(atApi&&atApi.playerState===1)atApi.pause()};
Object.assign(H.cmd,{stop:stopAll,edit:()=>{const b=$('#edit');if(b)b.click()},tuner:()=>{if(!$('.ovl')){stopAll();tuner(songs.find(s=>s.id===curId)||null)}}});
H.post({t:'ready'})}
