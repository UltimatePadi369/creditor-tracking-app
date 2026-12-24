import { t } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { documentLines, makePdf, type DocKind } from '../lib/pdf'
import type { Contact, Entry } from '../db/ledger'

type Props = { kind: DocKind; contact: Contact; entries: Entry[]; onClose: () => void }

export function Preview({ kind, contact, entries, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [file, setFile] = useState<File>()
  const [message, setMessage] = useState('')
  const lines = documentLines(kind, contact, entries)
  const text = lines.join('\n')
  const name = `${kind.toLowerCase()}-${contact.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`

  useEffect(() => dialog.current?.showModal(), [])
  // Made in advance: phones only allow sharing straight after a tap.
  useEffect(() => {
    makePdf(text.split('\n'), name).then(setFile, () => setMessage('Could not make the PDF.'))
  }, [text, name])

  const canShare = file && navigator.canShare?.({ files: [file] })

  function download() {
    if (!file) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`${kind} preview`}
      className="m-auto w-[min(92vw,26rem)] bg-white p-4 text-ink backdrop:bg-black/50">
      <div className="max-h-[55dvh] overflow-y-auto border border-rule p-3 text-sm whitespace-pre-wrap">{text}</div>
      <div className="mt-3 flex gap-2">
        {canShare && (
          <button type="button" className="flex-1 bg-ink p-3 text-white"
            onClick={() => navigator.share({ files: [file] }).catch(() => {})}>{t('Share')}</button>
        )}
        <button type="button" disabled={!file} onClick={download} className="flex-1 border border-ink p-3">Download</button>
        <button type="button" onClick={() => dialog.current?.close()} className="flex-1 p-3 underline">{t('Close')}</button>
      </div>
      <p role="alert">{message}</p>
    </dialog>
  )
}
