export function Toast({ message }: { message: string | null }) {
  // The live region stays mounted so screen readers announce each new message.
  return (
    <div role="status" aria-live="polite" className="fixed bottom-6 right-6 z-50 max-w-sm">
      {message && (
        <div className="rounded-lg border border-gray-200 bg-gray-900 px-4 py-3 text-sm text-white shadow-lg">
          {message}
        </div>
      )}
    </div>
  )
}
