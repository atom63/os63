import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { pdfjs } from 'react-pdf'

// Its worker comes with the app: a PDF opens offline, and nothing is asked of another site.
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export { Document, Page, pdfjs } from 'react-pdf'
