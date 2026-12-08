import {AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import narration from './narration.json';
import {ProblemIllustration} from './ProblemIllustration';
import {Sticker, type Kind} from './Stickers';

const fps = 60;
const durations = narration.map(({duration}) => Math.ceil(duration * fps));
export const durationInFrames = durations.reduce((sum, duration) => sum + duration, 0);
type Beat = [string, string, Kind, Kind?];
const visualBeats: Beat[][] = [
  [
    ['¿Bitcoin en Binance?', 'ECUADOR', 'coin', 'paper'],
    ['Cambió el reglamento', '4 DE NOVIEMBRE', 'paper', 'coin'],
  ],
  [
    ['¿Qué cambió?', 'BINANCE', 'coin'],
    ['Antes de la reforma', 'SOLICITUD DE INFORMACIÓN', 'paper'],
    ['Auditorías puntuales', 'REVISIÓN DE CASOS', 'scan'],
    ['Cambió la resolución', 'NUEVO REGLAMENTO', 'paper'],
    ['Dos tipos de cuentas', 'ACTIVOS DIGITALES Y BANCA', 'bank'],
    ['Reporte de la plataforma', 'INFORMACIÓN DE ACTIVIDAD', 'report'],
    ['Con motivos previos', 'INVESTIGACIÓN PUNTUAL', 'scan'],
    ['Reporte automático', 'INFORMACIÓN QUE LLEGA AL SRI', 'report'],
    ['Alcance temporal', 'EFECTO DE LA RESOLUCIÓN', 'calendar'],
    ['Actividad en Binance', 'ANTES Y DESPUÉS DE 2026', 'coin'],
  ],
  [
    ['¿Y en una billetera fría?', 'AUTOCUSTODIA · CONTROL DE CLAVES', 'wallet', 'coin'],
  ],
];
const colors = ['#ffbb52', '#94f1d7', '#c2baff'];

const Scene = ({index}: {index: number}) => {
  const frame = useCurrentFrame();
  const time = frame / fps;
  const scene = narration[index];
  const part = scene.cuts.reduce((current, start, i) => time >= start ? i : current, 0);
  const [title, note, art, extra] = visualBeats[index][part];
  const cutFrame = Math.ceil(scene.cuts[part] * fps);
  const beatEnd = Math.ceil((scene.cuts[part + 1] ?? scene.duration) * fps);
  const local = Math.max(0, frame - cutFrame);
  const motionFrame = interpolate(local, [0, Math.min(75, Math.max(1, beatEnd - cutFrame - 1))],
    [0, 75], {extrapolateRight: 'clamp'});
  const bounce = spring({fps, frame: motionFrame, config: {damping: 14, stiffness: 160}});
  const travel = interpolate(motionFrame, [0, 44], [125, 0], {extrapolateRight: 'clamp'});
  const route = interpolate(motionFrame, [12, 75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const caption = scene.captions.find(({start, end}) => time >= start && time < end)?.text;

  const accent = colors[index];
  const phase = interpolate(local, [0, Math.max(1, beatEnd - cutFrame - 1)], [0, 1],
    {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{color: '#fffaf1', fontFamily: 'Arial, sans-serif',
    background: 'radial-gradient(ellipse at 50% 47%, ' + accent + '38 0%, #171a32 40%, #101124 78%)'}}>
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(#b0bfd1 1.4px,transparent 1.4px)', backgroundSize: '38px 38px', opacity: 0.14}}/>
    <div style={{position: 'absolute', left: 86, right: 86, top: 111, display: 'flex', justifyContent: 'space-between',
      font: '700 28px Consolas, monospace', letterSpacing: 2, color: accent}}>
      <span>BITCOIN MEDIA</span><span>BORRADOR EDITORIAL</span>
    </div>
    <div style={{position: 'absolute', left: 84, right: 84, top: 230, borderTop: '3px solid ' + accent, paddingTop: 37}}>
      <div style={{font: '700 25px Consolas, monospace', color: accent, letterSpacing: 1.2}}>{note}</div>
      <div style={{fontSize: 104, fontWeight: 900, lineHeight: .99, letterSpacing: -5, marginTop: 25,
        transform: 'translateY(' + Math.max(0, 16 - local * 2) + 'px)'}}>{title}</div>
    </div>
    <div style={{position: 'absolute', top: 580, left: 82, width: 916, height: 680}}>
      {index === 1 ? <ProblemIllustration beat={part} phase={phase} accent={accent}/> : <>
      <svg viewBox="0 0 916 650" width="916" height="650" style={{position: 'absolute'}}>
        <ellipse cx="458" cy="535" rx="370" ry="88" fill="#0b1021" stroke={accent} strokeOpacity=".26" strokeWidth="2"/>
        <circle cx="458" cy="310" r="260" fill="none" stroke={accent} strokeOpacity=".26" strokeWidth="2" strokeDasharray="5 12"/>
        <path d="M66 118v40m-20-20h40m756 259v44m-22-22h44M47 251h145m532 0h145" stroke={accent} strokeWidth="4" opacity=".55"/>
        {extra && <path d="M250 545Q445 380 753 500" fill="none" stroke={accent} strokeWidth="7" strokeDasharray="13 13" opacity={route}/>}
      </svg>
      {extra && <div style={{position: 'absolute', width: 365, right: 12, top: 231,
        transform: 'translateX(' + travel + 'px) rotate(13deg) scale(' + bounce + ')'}}>
        <Sticker kind={extra} color="#b6c7ff"/>
      </div>}
      <div style={{position: 'absolute', width: 576, left: extra ? 38 : 170, top: 43,
        transform: 'translateY(' + travel / 2 + 'px) rotate(' + (-10 + bounce * 5) + 'deg) scale(' + bounce + ')',
        filter: 'drop-shadow(0px 22px 16px #0008)'}}><Sticker kind={art} color={accent} progress={route}/></div>
      {art === 'scan' && <div style={{position: 'absolute', width: 340, left: extra ? 124 : 254, top: 182 + route * 160,
        height: 4, opacity: Math.sin(route * Math.PI) * .8, background: accent, boxShadow: '0 0 26px ' + accent}}/>}
      </>}
    </div>
    {caption && <div style={{position: 'absolute', top: 1335, left: 100, right: 100, padding: '30px 40px',
      textAlign: 'center', fontSize: 61, lineHeight: 1.1, fontWeight: 800, borderRadius: 30,
      backgroundColor: '#0c1022', border: '3px solid ' + accent + '70'}}>{caption}</div>}
    <div style={{position: 'absolute', bottom: 223, left: 106, right: 106, height: 6, background: '#fff2', borderRadius: 3}}>
      <div style={{width: frame / durations[index] * 100 + '%', height: '100%', background: accent, borderRadius: 3}}/>
    </div>
  </AbsoluteFill>;
};

const sceneNames = ['Hook', 'Problem', 'Solution'];

export const Explainer = () => <AbsoluteFill>
  {durations.map((duration, index) =>
    <Sequence key={narration[index].file} from={durations.slice(0, index).reduce((sum, frames) => sum + frames, 0)}
      name={sceneNames[index]} durationInFrames={duration} premountFor={0}><Scene index={index}/></Sequence>)}
  <Audio name="Voice Studio · Narration" src={staticFile('narration/sv-001-audio-first.wav') + '?v=complete-tails'}
    pauseWhenBuffering showInTimeline />
</AbsoluteFill>;
