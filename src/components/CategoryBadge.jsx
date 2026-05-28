export default function CategoryBadge({ name, onRemove, size = 'sm' }) {
  return (
    <span className={`
      inline-flex items-center gap-0.5 rounded-full bg-gray-100 text-apple-text-secondary
      ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'}
    `}>
      {name}
      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="ml-0.5 hover:text-red-500 transition-colors"
        >
          ×
        </button>
      )}
    </span>
  )
}
