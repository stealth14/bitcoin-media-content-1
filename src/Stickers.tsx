import {useId} from 'react';
export type Kind = 'coin' | 'paper' | 'scan' | 'bank' | 'wallet';
const outlines = {
  coin: 'M206 58a141 141 0 1 0 0 282c90 0 154-57 154-142S296 58 206 58Z',
  paper: 'M106 55h149l67 68v224H106z',
  scan: 'M164 50a114 114 0 1 0 65 208l90 94a28 28 0 0 0 40-39l-90-94A114 114 0 0 0 164 50Z',
  bank: 'm59 142 151-93 151 93v51h-26v104h27v48H58v-48h27V193H59z',
  wallet: 'M76 112h171l95 43v132H76a29 29 0 0 1-29-29V141a29 29 0 0 1 29-29Z',
};
const details = {
  coin: <><circle cx="200" cy="198" r="137"/><circle cx="200" cy="198" r="109" strokeWidth="4" strokeDasharray="5 8"/><path d="M159 144h48c48 0 49 54 0 54h-39m39 0c59 0 56 56 0 56h-48m19-110v110m13-130v19m29-19v19m-29 111v21m29-21v21" strokeWidth="13"/><path d="m334 159 20 3m-16 24 21 3m-22 24 22 3m-29 25 20 3" strokeWidth="5"/></>,
  paper: <><path d="M255 57v70h65M140 111h79m-79 46h143m-143 77h143m-143 27h143m-143 44h72" strokeWidth="6"/><path d="M140 195h137" stroke="#ec674a" strokeWidth="17"/><path d="m253 304 12 12 26-30" strokeWidth="7"/></>,
  scan: <><circle cx="164" cy="164" r="113"/><circle cx="164" cy="164" r="90" fill="#b7f1ec"/><path d="m281 265-36 34M111 163c27-39 78-39 106 0-28 39-79 39-106 0Z" strokeWidth="6"/><circle cx="164" cy="163" r="17" fill="#17162a"/><path d="M99 133q10-21 31-31" stroke="white" strokeWidth="8"/></>,
  bank: <><path d="M59 148h302M85 193h250M85 297h250M109 203v84m56-84v84m32-84v84m57-84v84m32-84v84m33-84v84" strokeWidth="7"/><circle cx="210" cy="112" r="14" strokeWidth="5"/></>,
  wallet: <><path d="M247 112v175"/><rect x="77" y="147" width="114" height="88" rx="10" fill="#172d32"/><path d="M96 182h38m-38 19h71" stroke="#a1f1d5" strokeWidth="6"/><circle cx="215" cy="194" r="10" fill="#fff"/><path d="m261 153 67 25v86h-67m23-68v36m22-23v23" strokeWidth="6"/></>,
};
export const Sticker = ({kind, color}: {kind: Kind; color: string}) => {
  const paint = useId();
  return <svg viewBox="0 0 420 420" width="100%" height="100%" aria-hidden>
    <defs><linearGradient id={paint} x2=".85" y2="1"><stop stopColor="#fff"/><stop offset=".38" stopColor={color}/><stop offset="1" stopColor="#66708f"/></linearGradient></defs>
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={outlines[kind]} fill={'url(#' + paint + ')'} stroke="#fff9e7" strokeWidth="24" paintOrder="stroke"/>
      <g fill="none" stroke="#17162a" strokeWidth="9"><path d={outlines[kind]}/>{details[kind]}</g>
    </g>
  </svg>;
};
