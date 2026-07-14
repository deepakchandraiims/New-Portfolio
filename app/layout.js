import './globals.css'
import { Providers } from './providers'
import { Inter, Instrument_Serif } from 'next/font/google'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-serif',
  display: 'swap',
})

export const metadata = {
  title: 'Aarav Mehta — Strategic Finance, M&A & AI-driven Corporate Strategy',
  description: 'Portfolio of a strategic finance and corporate strategy operator. Financial modelling, valuation, M&A research, market intelligence, AI automation, and executive dashboards.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${serif.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{__html:'window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);'}} />
      </head>
      <body className="font-sans antialiased bg-[#0A0A0B] text-neutral-100 selection:bg-amber-400/30 selection:text-amber-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
