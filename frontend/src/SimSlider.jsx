const adjustKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']

// A labelled range input. onRelease runs when the user lets go of the slider.
export default function SimSlider({ label, display, ends, onChange, onRelease, ...input }) {
  return (
    <label className="sim-slider">
      <span className="sim-slider-head"><span>{label}</span><span>{display}</span></span>
      <input
        type="range"
        {...input}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onRelease}
        onKeyUp={(event) => { if (adjustKeys.includes(event.key)) onRelease?.() }}
      />
      <span className="sim-slider-ends"><span>{ends[0]}</span><span>{ends[1]}</span></span>
    </label>
  )
}
