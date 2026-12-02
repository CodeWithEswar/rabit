const colorRoles = ["Canvas", "Surface", "Text", "Secondary text", "Accent"]

export function Palette({
  colors,
  label = "Theme colors",
  roles = colorRoles,
}: {
  colors: readonly string[]
  label?: string
  roles?: readonly string[]
}) {
  const summary = colors.map((color, index) => roles[index] + " " + color)

  return (
    <div
      className="studio-palette"
      role="img"
      aria-label={label + ". " + summary.join(", ")}
    >
      {colors.map((color, index) => (
        <span
          key={index}
          style={{ backgroundColor: color }}
          title={summary[index]}
        />
      ))}
    </div>
  )
}
