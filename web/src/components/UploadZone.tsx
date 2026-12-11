import { useRef, useState } from 'react'
import { Button } from './ui/Button'
import { compressScreenshot } from '../lib/compress'

export function UploadZone({
  onImage,
  busy,
  disabled,
}: {
  onImage: (dataUrl: string) => void
  busy?: boolean
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      const dataUrl = await compressScreenshot(file)
      setPreview(dataUrl)
      onImage(dataUrl)
    } catch (err) {
      setError(
        (err as Error).message === 'image_too_large'
          ? 'That image is too big. Try a screenshot instead.'
          : 'Use a PNG, JPG or WebP image.',
      )
    }
  }

  return (
    <div>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          void handleFile(e.dataTransfer.files?.[0])
        }}
        className="rounded-3xl border border-dashed border-line bg-charcoal p-4 text-center"
      >
        {preview ? (
          <img src={preview} alt="Selected screenshot" className="mx-auto max-h-72 w-auto rounded-2xl" />
        ) : (
          <div className="py-8">
            <p className="mb-1 text-2xl">📸</p>
            <p className="text-sm text-white">Upload a screenshot of a chat or bio</p>
            <p className="mt-1 text-xs text-mist">WhatsApp, Instagram, Tinder, Bumble. Anything.</p>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <Button
          variant="solid"
          full
          className="mt-4"
          onClick={() => inputRef.current?.click()}
          disabled={busy || disabled}
        >
          {preview ? 'Choose another' : 'Upload a Screenshot'}
        </Button>
      </div>
      {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
    </div>
  )
}
