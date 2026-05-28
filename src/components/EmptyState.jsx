import { FileText } from 'lucide-react'

export default function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-5">
        <FileText size={28} className="text-apple-text-secondary" />
      </div>
      <h3 className="text-xl font-semibold text-apple-text mb-2">{title}</h3>
      <p className="text-apple-text-secondary mb-6 max-w-sm">{description}</p>
      {action}
    </div>
  )
}
