import type {ReactNode} from 'react';
import {Easing, interpolate} from 'remotion';

type SceneProps = {phase: number; accent: string};
const ink = '#111b30';
const paper = '#e9f1e9';
const cyan = '#80ecd9';
const gold = '#ffd27b';
const muted = '#7385a5';
const stage = '#202e48';
const move = (value: number, from: number, to: number) =>
  interpolate(value, [from, to], [0, 1], {
    easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

const Label = ({x, y, children, color = paper}: {x: number; y: number; children: ReactNode; color?: string}) =>
  <text x={x} y={y} fill={color} fontFamily="Consolas, monospace" fontSize="23" fontWeight="700" textAnchor="middle">{children}</text>;

const Sheet = ({x, y, rotation = 0, checked = false}: {x: number; y: number; rotation?: number; checked?: boolean}) =>
  <g transform={'translate('+x+' '+y+') rotate('+rotation+' 55 68)'}>
    <path d="M8 9h73l29 30v111H8Z" fill="#0a1325" opacity=".65"/>
    <path d="M0 0h73l29 30v111H0Z" fill={paper} stroke={ink} strokeWidth="5"/>
    <path d="M73 0v30h29M18 49h66M18 68h66M18 87h49" fill="none" stroke="#798a9b" strokeWidth="5" strokeLinecap="round"/>
    {checked && <path d="m55 112 9 9 20-23" fill="none" stroke="#198274" strokeWidth="7" strokeLinecap="round"/>}
  </g>;

const Terminal = ({x, y, children}: {x: number; y: number; children: ReactNode}) =>
  <g transform={'translate('+x+' '+y+')'}>
    <path d="M28 12h236v177H28Z" fill="#0a1325"/>
    <rect width="252" height="173" rx="15" fill={stage} stroke={muted} strokeWidth="4"/>
    <path d="M0 38h252" stroke={muted} strokeWidth="3"/>
    {[19, 35, 51].map((dot) => <circle key={dot} cx={dot} cy="19" r="4" fill={muted}/>)}
    {children}
  </g>;

const Wallet = ({x, y, lit}: {x: number; y: number; lit: boolean}) =>
  <g transform={'translate('+x+' '+y+')'}>
    <rect x="7" y="8" width="93" height="66" rx="9" fill="#101a2d"/>
    <rect width="93" height="66" rx="9" fill={lit ? '#46796e' : '#293b59'} stroke={lit ? cyan : muted} strokeWidth="3"/>
    <path d="M0 18h93m-65 30h18" stroke={lit ? cyan : muted} strokeWidth="3"/>
    <rect x="58" y="25" width="39" height="22" rx="5" fill={ink}/>
    <circle cx="69" cy="36" r="3" fill={lit ? cyan : muted}/>
  </g>;

const Trace = ({d, progress, color = cyan}: {d: string; progress: number; color?: string}) =>
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={muted} strokeOpacity=".45" strokeWidth="3" strokeDasharray="6 9"/>
    <path d={d} pathLength="1" stroke={color} strokeWidth="5" strokeDasharray={progress+' 1'}/>
  </g>;

const Exchange = ({phase}: SceneProps) => {
  const reveal = move(phase, .06, .52);
  const sweep = move(phase, .42, .93);
  return <>
    <Terminal x={111} y={156}>
      <path d="M25 138l32-22 24 10 34-45 29 13 43-37 33 7" fill="none" stroke={gold} strokeWidth="5"/>
      <path d="M27 151h196M27 55v96" fill="none" stroke={muted} strokeWidth="2"/>
    </Terminal>
    <Trace d="M363 245h67l64-52h90m-154 52 66 66h88" progress={reveal} color={gold}/>
    <Terminal x={583} y={156}>
      {[0, 1, 2].map((row) => <g key={row} opacity={.22 + .78 * move(phase, .24 + row * .16, .48 + row * .14)}>
        <rect x="24" y={56+row*33} width="203" height="24" rx="5" fill="#344963"/>
        <path d={'M36 '+(68+row*33)+'h99m21 0h58'} stroke={row===1 ? gold : cyan} strokeWidth="4"/>
      </g>)}
    </Terminal>
    <path d={'M'+(594+sweep*228)+' 199v119'} stroke={gold} opacity={.27} strokeWidth="13"/>
    <Label x={237} y={385}>OPERACIONES</Label><Label x={709} y={385}>ACTIVIDAD REGISTRADA</Label>
  </>;
};

const Request = ({phase}: SceneProps) => {
  const progress = move(phase, .07, .72);
  const y = 390 - 184 * progress;
  const x = 124 + 610 * progress;
  return <>
    <path d="M104 441h205v-65h190v-68h177v-65h131v210H104Z" fill="#334663" stroke={muted} strokeWidth="3"/>
    {[0, 1, 2].map((step) => <g key={step}>
      <path d={'M'+(314+step*181)+' '+(374-step*66)+'h143'} stroke={muted} strokeWidth="7"/>
      <circle cx={333+step*181} cy={346-step*66} r="10" fill={progress > .23 + step*.24 ? gold : muted}/>
    </g>)}
    <Sheet x={x} y={y-115} rotation={-11+11*progress} checked={phase>.72}/>
    <circle cx="382" cy="182" r="65" fill={ink} stroke={gold} strokeWidth="4"/>
    <path d={'M382 182V140 M382 182l'+(36*Math.sin(progress*4))+' '+(36*Math.cos(progress*4))} stroke={gold} strokeWidth="5" strokeLinecap="round"/>
    <Label x={204} y={499}>SOLICITUD</Label><Label x={737} y={499}>REVISIÓN MANUAL</Label>
  </>;
};

const Audit = ({phase}: SceneProps) => {
  const reveal = move(phase, .06, .74);
  return <>
    <path d="M109 140h698v373H109Z" fill="#17243e" stroke={muted} strokeWidth="3"/>
    {Array.from({length: 15}, (_, index) => <Wallet key={index} x={145+(index%5)*133} y={180+Math.floor(index/5)*103}
      lit={(index===1 && reveal>.18) || (index===8 && reveal>.53) || (index===12 && reveal>.78)}/>)}
    <rect x={125+reveal*626} y="148" width="17" height="357" fill={cyan} opacity=".28"/>
    <path d={'M'+(133+reveal*626)+' 148v357'} stroke={cyan} strokeWidth="3"/>
    <Label x={458} y={552}>SOLO ALGUNOS CASOS SE REVISABAN</Label>
  </>;
};

const Reform = ({phase}: SceneProps) => {
  const slide = move(phase, .03, .55);
  const stamp = move(phase, .45, .78);
  return <>
    <path d="M137 453h644l-74 60H213Z" fill="#344865" stroke={muted} strokeWidth="3"/>
    <path d="M218 167h212v265H218ZM491 167h212v265H491Z" fill={stage} stroke={muted} strokeWidth="3"/>
    <g transform={'translate('+(-38*slide)+' 0)'} opacity={1-.56*slide}>
      <Sheet x={278} y={215} rotation={-9}/>
      <Label x={326} y={400}>ANTES</Label>
    </g>
    <g transform={'translate(0 '+(72*(1-slide))+')'} opacity={slide}>
      <Sheet x={547} y={211} checked={stamp>.6}/>
      <Label x={596} y={400} color={cyan}>REFORMA</Label>
    </g>
    <Trace d="M401 296h110l-21-23m21 23-21 23" progress={slide} color={gold}/>
    <g opacity={stamp} transform={'translate(0 '+(-52*(1-stamp))+')'}>
      <path d="M600 191h95v50h-95Z" fill="#20594f" stroke={cyan} strokeWidth="3"/>
      <Label x={647} y={225} color={cyan}>SRI</Label>
    </g>
  </>;
};

const ParallelAccounts = ({phase}: SceneProps) => {
  const bank = move(phase, .04, .62);
  const crypto = move(phase, .18, .83);
  return <>
    <Terminal x={111} y={141}><path d="m72 84 54-26 54 26ZM78 96h96m-83 0v43m35-43v43m35-43v43M75 144h102" fill="none" stroke={paper} strokeWidth="5"/></Terminal>
    <Terminal x={552} y={141}><g transform="translate(79 65)"><Wallet x={0} y={0} lit/></g></Terminal>
    <Trace d="M237 315v69h221v54" progress={bank}/>
    <Trace d="M678 315v69H458v54" progress={crypto} color={gold}/>
    <rect x="315" y="436" width="286" height="61" rx="12" fill="#254742" stroke={cyan} strokeWidth="3"/>
    <Label x={237} y={349}>CUENTA BANCARIA</Label><Label x={678} y={349}>ACTIVOS DIGITALES</Label>
    <Label x={458} y={475}>REPORTE</Label>
  </>;
};

const PlatformReport = ({phase}: SceneProps) => {
  const flow = move(phase, .1, .88);
  return <>
    <Terminal x={99} y={215}>
      {[0, 1, 2].map((row) => <path key={row} d={'M25 '+(60+row*35)+'h200v19H25Z'} fill={row===1?'#3f6b64':'#354865'}/>)}
    </Terminal>
    <path d="M599 198h195v210H599Z" fill="#263c55" stroke={muted} strokeWidth="3"/>
    {[0, 1, 2].map((row) => <g key={row}>
      <rect x="619" y={221+row*54} width="155" height="37" rx="6" fill={ink} stroke={muted} strokeWidth="2"/>
      <circle cx="750" cy={239+row*54} r="5" fill={flow>.35+row*.22 ? cyan : muted}/>
    </g>)}
    <Trace d="M351 320h248" progress={flow}/>
    <g opacity={move(phase,.07,.16)} transform={'translate('+(369+157*flow)+' 244) scale(.68)'}>
      <Sheet x={0} y={0} checked={flow>.65}/>
    </g>
    <Label x={225} y={449}>PLATAFORMA</Label><Label x={695} y={449}>REPORTE AL SRI</Label>
  </>;
};

const Investigation = ({phase}: SceneProps) => {
  const open = move(phase, .31, .72);
  return <>
    <path d="M126 176h300v268H126Z" fill={stage} stroke={muted} strokeWidth="3"/>
    <path d="M475 176h312v268H475Z" fill="#182740" stroke={muted} strokeWidth="3"/>
    <Sheet x={210} y={214} rotation={-8} checked={open>.45}/>
    <Label x={272} y={402}>MOTIVO PREVIO</Label>
    <Trace d="M320 276h246" progress={open} color={gold}/>
    <rect x="453" y={235-open*44} width="42" height="82" rx="5" fill="#8d6648" stroke={gold} strokeWidth="4"/>
    <path d="M466 263h16m-8-7v20" stroke={gold} strokeWidth="3"/>
    <g opacity={.21+.79*open}><Sheet x={579} y={214} rotation={5} checked/></g>
    <Label x={631} y={402}>INVESTIGACIÓN</Label>
  </>;
};

const Automatic = ({phase}: SceneProps) => {
  const arrive = move(phase, .04, .71);
  const receipt = move(phase, .57, .96);
  return <>
    <path d="M168 244h106v174H168Z M305 199h110v219H305Z M447 266h96v152h-96Z" fill="#293e5b" stroke={muted} strokeWidth="3"/>
    {[0,1,2].map((row) => <path key={row} d={'M187 '+(277+row*36)+'h68m72-36h67m72 54h59'} stroke={cyan} strokeWidth="4" strokeOpacity=".6"/>)}
    <Trace d="M225 244v-75h373l60 68m-298-38v-30m135 97v-72l35-25" progress={arrive}/>
    <circle cx={231+arrive*367} cy="169" r="9" fill={cyan} opacity={arrive}/>
    <path d="M599 259l86-54 86 54Z" fill="#37506d" stroke={cyan} strokeWidth="4"/>
    <path d="M613 271h144v134H613Z" fill={stage} stroke={cyan} strokeWidth="3"/>
    <path d="M639 284v92m47-92v92m46-92v92M616 386h138" stroke={paper} strokeWidth="4"/>
    <g opacity={receipt} transform={'translate(0 '+(24*(1-receipt))+')'}>
      <circle cx="735" cy="375" r="31" fill="#285748" stroke={cyan} strokeWidth="3"/>
      <path d="m721 375 10 10 18-22" fill="none" stroke={cyan} strokeWidth="5" strokeLinecap="round"/>
    </g>
    <Label x={354} y={466}>DATOS DE LAS PLATAFORMAS</Label><Label x={685} y={466}>SRI</Label>
  </>;
};

const Retroactive = ({phase}: SceneProps) => {
  const reveal = move(phase, .08, .69);
  return <>
    <path d="M124 251h669v174H124Z" fill="#24334f" stroke={muted} strokeWidth="3"/>
    <path d="M159 339h604" stroke={muted} strokeWidth="6" strokeLinecap="round"/>
    <Trace d="M760 339H518" progress={reveal} color={gold}/>
    <path d="M498 221v229" stroke={cyan} strokeWidth="9"/>
    <circle cx="498" cy="339" r="25" fill={ink} stroke={cyan} strokeWidth="5"/>
    <path d="M485 339h26" stroke={cyan} strokeWidth="5" strokeLinecap="round"/>
    <Label x={314} y={304}>PERÍODO ANTERIOR</Label><Label x={644} y={304} color={gold}>NUEVA RESOLUCIÓN</Label>
    <Label x={458} y={504} color={cyan}>SIN EFECTO RETROACTIVO</Label>
  </>;
};

const Activity = ({phase}: SceneProps) => {
  const save = move(phase, .37, .92);
  const cutoff = move(phase, .01, .29);
  return <>
    <Trace d="M198 99h520" progress={cutoff} color={gold}/>
    <path d="M452 75v48" stroke={gold} strokeWidth="4" opacity={cutoff}/>
    <Label x={306} y={66}>ANTES DE 2026</Label>
    <g opacity={cutoff}><Label x={588} y={66} color={gold}>2026</Label></g>
    <Terminal x={92} y={155}>
      {[0, 1, 2].map((row) => <g key={row} opacity={.24+.76*move(phase,.03+row*.09,.28+row*.12)}>
        <path d={'M22 '+(62+row*34)+'h208'} stroke={muted} strokeWidth="3"/>
        <path d={'M25 '+(74+row*34)+'h71m31 0h88'} stroke={row % 2 ? gold : cyan} strokeWidth="5"/>
      </g>)}
    </Terminal>
    <Trace d="M343 249h126l77 107h84" progress={save} color={gold}/>
    <g transform={'translate('+(465+121*save)+' '+(211+47*save)+') scale(.75)'} opacity={save}>
      <Sheet x={0} y={0} checked={save>.73}/>
    </g>
    <path d="M561 362h68l20 20h112v116H561Z" fill="#6e593d" stroke={gold} strokeWidth="4"/>
    <path d="M564 404h211l-19 94H561Z" fill="#9d7849" stroke={gold} strokeWidth="4"/>
    <Label x={218} y={377}>COMPRAS Y VENTAS</Label><Label x={665} y={545}>REGISTROS</Label>
  </>;
};

const illustrations = [Exchange, Request, Audit, Reform, ParallelAccounts, PlatformReport, Investigation, Automatic, Retroactive, Activity];

export const ProblemIllustration = ({beat, ...props}: SceneProps & {beat: number}) => {
  const Illustration = illustrations[beat];
  return <svg viewBox="0 0 916 650" width="916" height="650" aria-hidden>
    <path d="M90 476 458 370l368 106-368 110Z" fill="#15223c" stroke={props.accent} strokeOpacity=".25" strokeWidth="2"/>
    {[0,1,2,3,4].map((n) => <path key={n} d={'M'+(152+n*68)+' '+(494+n*19)+'l370-109'} stroke="#556481" strokeOpacity=".24" strokeWidth="2"/>)}
    <Illustration {...props}/>
  </svg>;
};
