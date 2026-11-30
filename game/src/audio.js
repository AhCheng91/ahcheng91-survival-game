// All sound is synthesized after a gesture. Its private RNG cannot perturb a game or screenshot.
import { AUDIO } from './config.js';
import { createRandom } from './random.js';

export function createAudio(seed) {
  let context, master, noise, wind, started = false, enabled = true, crackle = 0;
  const rng = createRandom(seed ^ 0x51a7);
  function start() {
    if (started) { if (context?.state === 'suspended') context.resume().catch(()=>{}); return; }
    started = true;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context = new Audio(); master = context.createGain(); master.gain.value = AUDIO.master; master.connect(context.destination);
      noise = context.createBuffer(1,context.sampleRate*AUDIO.noiseSeconds,context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=rng()*2-1;
      const source=context.createBufferSource();source.buffer=noise;source.loop=true;
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=AUDIO.windFrequency;
      wind=context.createGain();wind.gain.value=AUDIO.wind;
      source.connect(filter);filter.connect(wind);wind.connect(master);source.start();
      context.resume().catch(()=>{});
    } catch { context = null; }
  }
  function tone(freq,duration,gain,type='sine',end=freq,delay=0) {
    if (!context || !enabled) return;
    const t=context.currentTime+delay,o=context.createOscillator(),g=context.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,end),t+duration);
    g.gain.setValueAtTime(AUDIO.floor,t);g.gain.exponentialRampToValueAtTime(gain,t+AUDIO.attack);g.gain.exponentialRampToValueAtTime(AUDIO.floor,t+duration);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+AUDIO.tail);
  }
  function hiss(duration,gain,frequency) {
    if (!context || !enabled) return;
    const t=context.currentTime,s=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();
    s.buffer=noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=AUDIO.noiseQ;
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(AUDIO.floor,t+duration);
    s.connect(f);f.connect(g);g.connect(master);s.start(t,rng());s.stop(t+duration);
  }
  function play(type) {
    if (!context || !enabled) return;
    const name=AUDIO.aliases[type]||type;
    if(name==='dawn')AUDIO.dawnNotes.forEach((f,i)=>tone(f,AUDIO.dawnDuration,AUDIO.dawnGain,'sine',f,i*AUDIO.dawnSpacing));
    const sound=AUDIO.sounds[name];
    if(sound?.noise)hiss(...sound.noise);
    for(const voice of sound?.voices||[])tone(...voice);
  }
  function tick(dt,nearFire) {
    if(!context)return;
    crackle-=dt;
    if(crackle<=0) {
      crackle=AUDIO.crackleInterval+rng()*AUDIO.crackleJitter;
      const [g0,g1]=AUDIO.crackleGain,[f0,f1]=AUDIO.crackleFrequency;
      if(nearFire)hiss(AUDIO.crackleDuration,g0+rng()*(g1-g0),f0+rng()*(f1-f0));
    }
  }
  return {start,play,tick,mute(value){enabled=!value;if(master)master.gain.value=enabled?AUDIO.master:0;}};
}
