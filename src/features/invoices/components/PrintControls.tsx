"use client"

import Link from "next/link"
import { ArrowLeft, Printer, Download } from "lucide-react"

interface PrintControlsProps {
  filename: string
  pdfHref: string
  backHref: string
}

export function PrintControls({ filename, pdfHref, backHref }: PrintControlsProps) {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white px-6 py-3 print:hidden">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-sm text-gray-600 transition-colors hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div className="flex gap-2">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50"
        >
          <Printer className="h-4 w-4" />
          Print
        </button>
        <a
          href={pdfHref}
          download={filename}
          className="inline-flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white transition-colors hover:bg-gray-700"
        >
          <Download className="h-4 w-4" />
          Download PDF
        </a>
      </div>
    </div>
  )
}
