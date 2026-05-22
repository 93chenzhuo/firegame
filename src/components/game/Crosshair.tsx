export default function Crosshair({ hitMarker }: { hitMarker: boolean }) {
  const color = hitMarker ? '#ff4444' : '#f4a460'
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
      <div
        className="w-5 h-5 relative"
        style={{
          filter: hitMarker
            ? 'drop-shadow(0 0 3px #ff4444)'
            : 'drop-shadow(0 0 2px #f4a460)',
        }}
      >
        <div
          className="absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2"
          style={{ backgroundColor: color }}
        />
        <div
          className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  )
}
