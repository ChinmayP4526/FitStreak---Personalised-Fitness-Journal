export default function Bunny({ mood }) {
  return (
    <svg className={`bunny ${mood}`} viewBox="0 0 240 260" role="img" aria-label="Bunny mascot">
      <g className="line">
        <g className="ears">
          <ellipse cx="90" cy="52" rx="21" ry="50" /><ellipse cx="150" cy="52" rx="21" ry="50" />
          <ellipse className="pink" cx="90" cy="56" rx="9" ry="34" /><ellipse className="pink" cx="150" cy="56" rx="9" ry="34" />
        </g>
        <path d="M20 160H220" />
        <rect className="weight" x="24" y="138" width="16" height="44" rx="7" />
        <rect className="weight" x="200" y="138" width="16" height="44" rx="7" />
        <rect x="64" y="150" width="112" height="88" rx="42" />
        <ellipse cx="90" cy="238" rx="20" ry="11" /><ellipse cx="150" cy="238" rx="20" ry="11" />
        <ellipse cx="120" cy="128" rx="56" ry="48" />
        <g className="eyes"><circle className="ink" cx="98" cy="122" r="6" /><circle className="ink" cx="142" cy="122" r="6" /></g>
        <ellipse className="pink" cx="84" cy="140" rx="11" ry="7" /><ellipse className="pink" cx="156" cy="140" rx="11" ry="7" />
        <path d="M114 134l6 6 6-6M108 148q6 7 12 0 6 7 12 0" />
        <ellipse className="paw left" cx="70" cy="174" rx="15" ry="24" />
        <ellipse className="paw right" cx="170" cy="174" rx="15" ry="24" />
      </g>
    </svg>
  )
}
