import { useRef, type ReactNode } from 'react'
import { FileUp } from 'lucide-react'
import { Button } from './controls'

export function FileButton({
  accept,
  onFile,
  children,
}: {
  accept: string
  onFile: (file: File) => void
  children: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button onClick={() => input.current?.click()}>
        <FileUp size={18} /> {children}
      </Button>
      <input
        ref={input}
        hidden
        type="file"
        accept={accept}
        onChange={event => {
          const file = event.target.files?.[0]
          // Cleared so that picking the same file again still counts as a change.
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
    </>
  )
}
