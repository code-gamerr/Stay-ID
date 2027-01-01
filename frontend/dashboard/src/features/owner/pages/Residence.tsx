/** Architectural illustration for the owner overview. */
export function Residence() {
  return (
    <svg className="residence" viewBox="0 0 560 220" preserveAspectRatio="xMaxYMax meet" fill="none" aria-hidden="true">
      <defs>
        <g id="balcony">
          <path fill="#254949" d="M0 0h79v43H0z" />
          {[3, 28, 53].map(x => <path key={x} fill="#89b4ad" d={`M${x} 3h22v37h-22z`} />)}
          <path fill="#406c6b" d="M3 3h72L3 24z" />
          <path fill="#fff4d5" d="M8 3h11v37H8zM60 3h12v37H60z" opacity=".8" />
          <path fill="#a4c1b9" d="M-6 25h90v17H-6z" opacity=".38" />
          <path stroke="#27504d" strokeWidth="1.8" d="M-6 43V24h90v19M16 24v19m24-19v19m23-19v19" />
          <path fill="#fffcee" d="M-10 41h100v6H-10z" />
          <path fill="#254949" opacity=".27" d="M-10 47h100l-7 4H-10z" />
          <path fill="#b76540" d="M3 35h13l-2 6H5z" />
          <path fill="#256553" d="M9 36Q-2 34 0 27Q6 27 8 32Q5 20 11 21Q15 24 12 31Q17 25 21 28Q18 36 9 36" />
        </g>
        <g id="canopy">
          <path fill="#428775" d="M0 79C-54 73-38 19-21 6C-7-6 13-5 25 16C52 68 29 82 0 79" />
          <path fill="#76ab83" d="M-3 79C-52 68-34 13-14 4Q-5 0 2 0C-19 28 21 45-3 79" />
          <path stroke="#214e46" strokeWidth="2.8" d="M0 114V24m0 40-18-22M0 52l14-18M0 79l22-20" />
        </g>
      </defs>
      <circle cx="160" cy="88" r="55" fill="#f5c66f" />
      <path fill="#fff" opacity=".78" d="M36 88q7-12 22-10q17-28 42-7q20-3 24 11h17v6zM421 54q11-12 18-9q18-20 32 0q20-1 24 9z" />
      <path stroke="#376059" strokeWidth="1.8" strokeLinecap="round" d="M70 46q7-1 10 5q3-8 11-9m4-11q4-1 7 3q3-6 9-6m84-8q5 0 8 4q4-6 11-6" />
      <path fill="#acd1bc" d="M0 220q63-93 137-85l61-23l243 44q99-69 153-27v91z" />
      <path fill="#92bfae" d="M55 206v-90h25v25h11v-39h23v83h345v-76h17V82h29v74h12v-48h34v112z" />
      <path fill="#518d76" d="M8 220q8-30 38-25q1-49 46-34q25-30 68-10l255 18q42-59 79-25q43-24 78 17v59z" />
      <path fill="#fff7e5" d="M136 220V101l72-22h55v141z" />
      <path fill="#c38a5b" d="M136 101l72-22v141h-72z" />
      {[113,155,197].map(y => <g key={y} transform={`translate(148 ${y}) skewY(-11)`}>
        <path fill="#254949" d="M0 0h16v25H0zM30-2h16v27H30z"/><path fill="#7aa49c" d="M2 3h9v17H2zM32 1h9v20h-9z" />
      </g>)}
      <path fill="#d99a64" d="M210 220V56l68-18v182z" />
      <path fill="#fff6dd" d="M277 38h158v182H277z" />
      <path fill="#e5ddc4" d="M435 38l49 20v162h-49z" />
      <path fill="#356459" d="M298 20h67v18h-67z" />
      <path fill="#558a78" d="M290 17h84v4h-84z" />
      <path fill="#326258" d="M202 55l73-22h166l50 22v5l-52-18H277l-75 19z" />
      <path fill="#fffdf0" d="M202 55l73-22h166v6H276l-74 21z" />
      <path fill="#b0c4b5" d="M280 43h153v177H280z" />
      <path fill="#ebead9" d="M281 43h12v177h-12zM382 43h8v177h-8z" />
      {[54,108,162].map(y => <g key={y}>
        <use href="#balcony" x="299" y={y} />
        <path fill="#244946" d={`M397 ${y}h24v39h-24zM229 ${y+11}l19-5v34l-19 4zM452 ${y+6}l15 6v30l-15-4z`} />
        <path fill="#7da39c" d={`M399 ${y+3}h9v33h-9zM412 ${y+3}h7v33h-7zM232 ${y+15}l12-4v25l-12 3z`} />
      </g>)}
      <path fill="#fff7df" d="M266 43h12v177h-12zM428 42h8v178h-8z" />
      <path fill="#25584c" d="M0 220q50-18 92-8q14-22 47-14q39-21 69 5q14-21 51-9q8-44 42-8q19 14 17 34h69q12-44 47-29q39-36 74 6q44-17 64-6v29z" />
      <use href="#canopy" transform="translate(119 123) scale(.89)" />
      <use href="#canopy" transform="translate(199 102) scale(.86 1.1)" />
      <use href="#canopy" transform="translate(489 94) scale(1.1 1.2)" />
      <use href="#canopy" transform="translate(544 151) scale(.75)" />
      <path fill="#8ab579" d="M64 220q23-37 46-16q39-18 53 16zm100 0q13-25 47-18q36-17 50 18zm267 0q22-30 45-14q34-18 47 14z" />
    </svg>
  );
}
