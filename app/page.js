'use client'

import { useEffect, useMemo, useRef, useState, createContext, useContext } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'
import {
  ArrowUpRight, ArrowRight, Download, Mail, Linkedin,
  Search, Sparkles, Clock, TrendingUp, Target, Layers, Zap,
  FileText, BarChart3, LineChart, Brain,
  Briefcase, MapPin, Calendar, Check, Circle,
  Paperclip, Download as DownloadIcon, Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandSeparator,
} from '@/components/ui/command'
import { SEED_CONTENT } from '@/lib/portfolio-data'
import { CATEGORY_META, formatBytes, previewUrl } from '@/lib/file-utils'

const PORTRAIT = 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzZ8MHwxfHNlYXJjaHwxfHxidXNpbmVzc21hbiUyMHN1aXR8ZW58MHx8fGJsYWNrfDE3ODQwMTMxMjR8MA&ixlib=rb-4.1.0&q=85&w=900'

const SiteContext = createContext(SEED_CONTENT)
const useSite = () => useContext(SiteContext) || SEED_CONTENT

/* ------------------------- Small building blocks ------------------------- */

const SectionKicker = ({ children, num }) => (
  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-neutral-400">
    <span className="text-amber-400/80 font-mono">{num}</span>
    <span className="h-px w-8 bg-neutral-700" />
    <span>{children}</span>
  </div>
)

const RevealText = ({ children, className = '', delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-80px' }}
    transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
)

const MagneticButton = ({ children, className = '', ...props }) => {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const onMove = (e) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos({ x: (e.clientX - r.left - r.width / 2) * 0.15, y: (e.clientY - r.top - r.height / 2) * 0.2 })
  }
  return (
    <motion.button
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setPos({ x: 0, y: 0 })}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  )
}

// Parse "$4.8B+" → { prefix:'$', number:4.8, suffix:'B+', decimals:1 }
const parseMetric = (str) => {
  const m = String(str ?? '').match(/^([^\d.-]*)([\d.,]+)(.*)$/)
  if (!m) return { prefix: '', number: 0, suffix: String(str ?? ''), decimals: 0 }
  const numStr = m[2].replace(/,/g, '')
  const decimals = (numStr.split('.')[1] || '').length
  return { prefix: m[1], number: parseFloat(numStr), suffix: m[3], decimals: Math.min(decimals, 2) }
}

// Animate a number from 0 → target when scrolled into view
const CountUp = ({ raw, duration = 1600, className = '' }) => {
  const ref = useRef(null)
  const [val, setVal] = useState(0)
  const [done, setDone] = useState(false)
  const parsed = useMemo(() => parseMetric(raw), [raw])
  useEffect(() => {
    if (!ref.current || done) return
    const el = ref.current
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setDone(true)
        const start = performance.now()
        const to = parsed.number
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - t, 4)
          setVal(to * eased)
          if (t < 1) requestAnimationFrame(tick)
          else setVal(to)
        }
        requestAnimationFrame(tick)
        io.disconnect()
      }
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [parsed.number, duration, done])
  const display = parsed.decimals ? val.toFixed(parsed.decimals) : Math.round(val).toLocaleString()
  return (
    <span ref={ref} className={className}>
      <span>{parsed.prefix}</span>
      <span className="tabular-nums">{display}</span>
      <span>{parsed.suffix}</span>
    </span>
  )
}

/* --------------------------- Nav --------------------------- */

const Nav = ({ recruiterMode, setRecruiterMode, onOpenSearch }) => {
  const { owner } = useSite()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 20)
    on()
    window.addEventListener('scroll', on)
    return () => window.removeEventListener('scroll', on)
  }, [])
  const initials = (owner?.name || 'AM').split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase()
  const links = [
    { href: '#work', label: 'Work' },
    { href: '#chapters', label: 'About' },
    { href: '#skills', label: 'Skills' },
    { href: '#experience', label: 'Experience' },
    { href: '#contact', label: 'Contact' },
  ]
  return (
    <div className="fixed top-0 inset-x-0 z-40 flex justify-center px-4 pt-4">
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`glass rounded-full px-3 py-2 flex items-center gap-1 transition-all ${scrolled ? 'shadow-2xl shadow-black/40' : ''}`}
      >
        <a href="#top" className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/5 transition">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-amber-300 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <span className="text-[10px] font-bold text-neutral-900">{initials}</span>
          </div>
          <span className="text-sm font-medium tracking-tight hidden sm:inline">{owner?.name}</span>
        </a>
        <div className="hidden md:flex items-center px-1">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="px-3 py-1.5 text-[13px] text-neutral-300 hover:text-white transition rounded-full hover:bg-white/5">
              {l.label}
            </a>
          ))}
        </div>
        <button onClick={onOpenSearch} className="ml-1 flex items-center gap-2 px-3 py-1.5 text-[12px] text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full border border-white/5 transition">
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden sm:inline text-[10px] font-mono text-neutral-500 border border-white/10 rounded px-1.5 py-0.5">⌘K</kbd>
        </button>
        <div className="ml-1 flex items-center gap-2 pl-2 pr-2 h-9 border-l border-white/5">
          <label className="flex items-center gap-2 cursor-pointer group" title="Recruiter Mode: 60-second scannable view">
            <Sparkles className={`h-3.5 w-3.5 transition ${recruiterMode ? 'text-amber-400' : 'text-neutral-500 group-hover:text-neutral-300'}`} />
            <span className={`text-[12px] hidden lg:inline transition ${recruiterMode ? 'text-amber-300' : 'text-neutral-400 group-hover:text-neutral-200'}`}>Recruiter</span>
            <Switch checked={recruiterMode} onCheckedChange={setRecruiterMode} className="data-[state=checked]:bg-amber-500" />
          </label>
        </div>
      </motion.nav>
    </div>
  )
}

/* ------------------------------ HERO ------------------------------ */

const Hero = ({ onOpenContact }) => {
  const { owner, expertise } = useSite()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 500], [0, 120])
  const opacity = useTransform(scrollY, [0, 400], [1, 0])
  const chips = expertise || ['Strategic Finance', 'Valuation', 'M&A', 'Investment Banking', 'FP&A', 'Corporate Development', 'AI for Finance']
  return (
    <section id="top" className="relative min-h-[100svh] pt-32 overflow-hidden">
      <div className="absolute inset-0 noise-bg" />
      <div className="absolute inset-0 grid-bg opacity-70" />
      <motion.div style={{ y, opacity }} className="absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[900px] rounded-full bg-amber-500/[0.08] blur-[120px] animate-glow" />
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-neutral-400 mb-8">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Available for senior roles · {owner?.location}
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-10 lg:gap-16 items-start">
          <div>
            <h1 className="font-serif leading-[0.95] tracking-[-0.02em] text-[13vw] sm:text-[10vw] md:text-[88px] lg:text-[104px]">
              <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="block">
                Institutional-grade
              </motion.span>
              <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.28, ease: [0.22, 1, 0.36, 1] }} className="block">
                <span className="gold-gradient-text italic">financial intelligence</span>
              </motion.span>
              <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.42, ease: [0.22, 1, 0.36, 1] }} className="block text-neutral-500">
                — built to defend.
              </motion.span>
            </h1>

            {/* Expertise chips */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.55 }} className="mt-8 flex flex-wrap gap-1.5">
              {chips.map((c, i) => (
                <span key={c} className={`text-[11.5px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full border ${i === 0 ? 'text-amber-200 bg-amber-400/[0.08] border-amber-400/25' : 'text-neutral-300 bg-white/[0.03] border-white/10'}`}>
                  {c}
                </span>
              ))}
            </motion.div>

            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.7 }} className="mt-8 max-w-xl text-[15px] md:text-[16px] text-neutral-400 leading-relaxed">
              I&apos;m <span className="text-neutral-100">{owner?.name}</span>. {owner?.tagline}
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.85 }} className="mt-10 flex flex-wrap items-center gap-3">
              <MagneticButton onClick={() => document.getElementById('transactions')?.scrollIntoView({ behavior: 'smooth' })} className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-neutral-900 font-medium px-5 py-2.5 text-sm shadow-lg shadow-amber-500/20 hover:shadow-amber-500/40 transition">
                View Selected Transactions
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </MagneticButton>
              {owner?.resumeUrl ? (
                <MagneticButton onClick={() => window.open(owner.resumeUrl, '_blank')} className="inline-flex items-center gap-2 rounded-full glass px-5 py-2.5 text-sm text-neutral-200 hover:bg-white/[0.08] transition">
                  <Download className="h-4 w-4" /> Download Resume
                </MagneticButton>
              ) : (
                <MagneticButton onClick={() => alert('Set Resume URL in Admin → Content → Owner.')} className="inline-flex items-center gap-2 rounded-full glass px-5 py-2.5 text-sm text-neutral-200 hover:bg-white/[0.08] transition">
                  <Download className="h-4 w-4" /> Download Resume
                </MagneticButton>
              )}
              <MagneticButton onClick={onOpenContact} className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm text-neutral-300 hover:text-white transition border border-white/10 hover:border-white/20">
                <Mail className="h-4 w-4" /> Schedule Discussion
              </MagneticButton>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1.0 }} className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
              {(owner?.metrics || []).map((m) => (
                <div key={m.label} className="border-l border-white/10 pl-4">
                  <div className="text-2xl md:text-3xl font-serif tracking-tight">
                    <CountUp raw={m.value} />
                  </div>
                  <div className="text-[11px] uppercase tracking-widest text-neutral-500 mt-1">{m.label}</div>
                </div>
              ))}
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto lg:mx-0 w-full max-w-[340px] lg:max-w-none">
            <div className="relative rounded-2xl overflow-hidden shine-border">
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10" />
              <img src={owner?.portraitUrl || PORTRAIT} alt={owner?.name} className="w-full h-auto aspect-[3/4] object-cover grayscale-[15%]" />
              <div className="absolute bottom-4 left-4 right-4 z-20 flex items-end justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-amber-300/80">Currently</div>
                  <div className="text-sm text-neutral-100 mt-0.5">{owner?.currentRole || owner?.role}</div>
                </div>
                <div className="glass rounded-full px-2.5 py-1 text-[10px] text-neutral-300">v2025.06</div>
              </div>
            </div>
            <div className="absolute -inset-6 -z-10 bg-gradient-to-br from-amber-500/10 via-transparent to-violet-500/10 blur-2xl" />
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.6 }} className="mt-20 flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-neutral-500">
          <span className="h-px w-10 bg-neutral-700" />
          Scroll — the story continues
        </motion.div>
      </div>
    </section>
  )
}

/* ---------------------------- Marquee ---------------------------- */

const Marquee = () => {
  const { skills } = useSite()
  const flat = (skills || []).flatMap((g) => g.items).slice(0, 14)
  const items = flat.length >= 6 ? flat : ['Financial Modelling', 'Valuation · DCF · LBO', 'M&A Research', 'Market Intelligence', 'Corporate Strategy', 'Power BI · DAX', 'Python · SQL', 'AI Workflows']
  const line = [...items, ...items]
  return (
    <div className="relative py-10 border-y border-white/5 bg-black/20 overflow-hidden">
      <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#0A0A0B] to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#0A0A0B] to-transparent z-10 pointer-events-none" />
      <div className="flex whitespace-nowrap animate-marquee gap-12 text-sm text-neutral-500">
        {line.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-12">
            <span className="font-serif italic">{t}</span>
            <span className="h-1 w-1 rounded-full bg-amber-500/40" />
          </span>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------- Chapters ---------------------------- */

const Chapters = () => {
  const { chapters } = useSite()
  const why = chapters?.[0] || {}
  const how = chapters?.[1] || {}
  return (
    <section id="chapters" className="relative py-32 md:py-44">
      <div className="max-w-6xl mx-auto px-6 md:px-10 grid grid-cols-12 gap-8">
        <div className="col-span-12 md:col-span-3">
          <RevealText>
            <SectionKicker num="01">{why.kicker}</SectionKicker>
            <div className="mt-3 text-[13px] text-neutral-400 max-w-[220px]">A brief on what pulled me into this craft.</div>
          </RevealText>
        </div>
        <div className="col-span-12 md:col-span-9">
          <RevealText delay={0.1}>
            <h2 className="font-serif text-[42px] md:text-[64px] leading-[1.05] tracking-[-0.02em] max-w-4xl">
              {why.title}. <span className="text-neutral-500">{why.body}</span>
            </h2>
          </RevealText>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-6 md:px-10 grid grid-cols-12 gap-8 mt-32">
        <div className="col-span-12 md:col-span-3">
          <RevealText>
            <SectionKicker num="02">{how.kicker}</SectionKicker>
            <div className="mt-3 text-[13px] text-neutral-400 max-w-[220px]">Four principles I return to on every project.</div>
          </RevealText>
        </div>
        <div className="col-span-12 md:col-span-9">
          <RevealText delay={0.1}>
            <h2 className="font-serif text-[42px] md:text-[64px] leading-[1.05] tracking-[-0.02em]">{how.title}.</h2>
          </RevealText>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
            {(how.principles || []).map((p, i) => (
              <RevealText key={p.t + i} delay={0.15 + i * 0.08}>
                <div className="group relative p-6 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-amber-500/20 hover:bg-white/[0.04] transition-all">
                  <div className="text-[11px] font-mono text-amber-400/70">0{i + 1}</div>
                  <div className="mt-2 font-serif text-2xl tracking-tight">{p.t}</div>
                  <div className="mt-3 text-[14px] text-neutral-400 leading-relaxed">{p.d}</div>
                </div>
              </RevealText>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------- Projects ---------------------------- */

const categoryIcon = (c) => {
  if (c === 'M&A') return <Briefcase className="h-3.5 w-3.5" />
  if (c === 'Valuation') return <LineChart className="h-3.5 w-3.5" />
  if (c === 'Corporate Strategy') return <Target className="h-3.5 w-3.5" />
  if (c === 'AI Automation') return <Brain className="h-3.5 w-3.5" />
  if (c === 'Dashboards') return <BarChart3 className="h-3.5 w-3.5" />
  return <Layers className="h-3.5 w-3.5" />
}

const ProjectCard = ({ p, onOpen, large = false }) => (
  <motion.button
    onClick={() => onOpen(p)}
    layout
    whileHover={{ y: -4 }}
    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    className={`group text-left relative rounded-2xl overflow-hidden bg-neutral-950 border border-white/[0.06] hover:border-white/15 transition-all ${large ? 'md:col-span-2 md:row-span-2' : ''}`}
  >
    <div className={`relative ${large ? 'aspect-[16/10]' : 'aspect-[4/3]'} overflow-hidden`}>
      {p.coverImageUrl ? (
        <>
          <img src={p.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </>
      ) : (
        <>
          <div className={`absolute inset-0 bg-gradient-to-br ${p.accent}`} />
          <div className="absolute inset-0 grid-bg opacity-30" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className={`font-serif ${large ? 'text-[220px]' : 'text-[140px]'} text-white/[0.07] leading-none select-none`}>{p.coverEmoji}</div>
          </div>
        </>
      )}
      <div className="absolute top-4 left-4 flex items-center gap-2">
        <div className="glass rounded-full px-2.5 py-1 text-[10px] flex items-center gap-1.5 text-neutral-200">
          {categoryIcon(p.category)}
          {p.category}
        </div>
        {p.featured && (
          <div className="rounded-full px-2.5 py-1 text-[10px] bg-amber-400/15 text-amber-300 border border-amber-400/30 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Featured
          </div>
        )}
      </div>
      <div className="absolute top-4 right-4 text-[10px] text-white/60 font-mono">{p.year}</div>
      <div className="absolute bottom-4 right-4">
        <div className="h-9 w-9 rounded-full glass flex items-center justify-center group-hover:bg-amber-400 group-hover:text-neutral-900 transition-all">
          <ArrowUpRight className="h-4 w-4" />
        </div>
      </div>
    </div>
    <div className="p-5 md:p-6">
      <div className="text-[11px] uppercase tracking-widest text-neutral-500">{p.industry}</div>
      <div className={`mt-2 font-serif tracking-tight ${large ? 'text-2xl md:text-3xl' : 'text-xl'} leading-tight`}>{p.title}</div>
      <div className="mt-3 flex items-center gap-2 text-[12px] text-neutral-300">
        <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
        <span className="line-clamp-1">{p.impact}</span>
      </div>
      {large && (p.metrics || []).length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3 pt-4 border-t border-white/5">
          {p.metrics.map((m) => (
            <div key={m.k}>
              <div className="font-serif text-lg">{m.v}</div>
              <div className="text-[10px] uppercase tracking-widest text-neutral-500 mt-0.5">{m.k}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  </motion.button>
)

const Projects = ({ recruiterMode, onOpenProject }) => {
  const { projects, categories } = useSite()
  const [filter, setFilter] = useState('All')
  const visibleProjects = (projects || []).filter((p) => !p.hidden)
  const filtered = useMemo(
    () => (filter === 'All' ? visibleProjects : visibleProjects.filter((p) => p.category === filter)),
    [filter, visibleProjects]
  )
  const shown = recruiterMode ? visibleProjects.filter((p) => p.featured).slice(0, 4) : filtered
  return (
    <section id="work" className="relative py-24 md:py-32">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="flex items-end justify-between flex-wrap gap-6 mb-10">
          <div>
            <SectionKicker num="04">Selected work</SectionKicker>
            <RevealText delay={0.05}>
              <h2 className="mt-4 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-[-0.02em]">
                Case studies, <span className="text-neutral-500">not screenshots.</span>
              </h2>
            </RevealText>
            <RevealText delay={0.15}>
              <p className="mt-4 max-w-xl text-[14px] text-neutral-400">
                Each project opens as a decision-grade case study — problem, approach, deliverables, and impact.
                {recruiterMode && <span className="text-amber-300"> Showing the top featured pieces for a 60-second review.</span>}
              </p>
            </RevealText>
          </div>
          {!recruiterMode && (
            <div className="flex items-center gap-2 flex-wrap">
              {(categories || []).map((c) => (
                <button key={c} onClick={() => setFilter(c)} className={`px-3 py-1.5 rounded-full text-[12px] border transition ${filter === c ? 'bg-amber-400 text-neutral-900 border-amber-400' : 'text-neutral-300 border-white/10 hover:border-white/25 hover:bg-white/5'}`}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <motion.div layout className="grid grid-cols-1 md:grid-cols-3 auto-rows-fr gap-5">
          {shown.map((p, i) => (
            <ProjectCard key={p.id} p={p} onOpen={onOpenProject} large={!recruiterMode && i === 0 && filter === 'All'} />
          ))}
        </motion.div>
        {shown.length === 0 && <div className="text-center py-16 text-neutral-500 text-sm">No projects yet. Add one from Admin → Content → Projects.</div>}
      </div>
    </section>
  )
}

/* ---------------------- Case Study Dialog ---------------------- */

const CaseStudyDialog = ({ project, open, onClose, onOpenAnother }) => {
  const { projects } = useSite()
  const [attachedFiles, setAttachedFiles] = useState([])
  useEffect(() => {
    if (!open || !project) { setAttachedFiles([]); return }
    let cancelled = false
    fetch(`/api/files?projectId=${encodeURIComponent(project.id)}`)
      .then((r) => r.json())
      .then((data) => { if (!cancelled && Array.isArray(data)) setAttachedFiles(data) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [open, project])
  if (!project) return null
  const related = (projects || []).filter((p) => p.id !== project.id && p.category === project.category && !p.hidden).slice(0, 2)
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl p-0 gap-0 bg-neutral-950 border-white/10 max-h-[92vh] overflow-y-auto no-scrollbar">
        <div className="relative">
          <div className={`aspect-[21/8] w-full ${project.coverImageUrl ? '' : `bg-gradient-to-br ${project.accent}`} relative overflow-hidden`}>
            {project.coverImageUrl ? (
              <>
                <img src={project.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              </>
            ) : (
              <>
                <div className="absolute inset-0 grid-bg opacity-30" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="font-serif text-[280px] text-white/[0.08] leading-none select-none">{project.coverEmoji}</div>
                </div>
              </>
            )}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <div className="glass rounded-full px-2.5 py-1 text-[10px] flex items-center gap-1.5">{categoryIcon(project.category)} {project.category}</div>
              <div className="glass rounded-full px-2.5 py-1 text-[10px]">{project.industry}</div>
              <div className="glass rounded-full px-2.5 py-1 text-[10px]">{project.year}</div>
            </div>
          </div>
        </div>
        <div className="p-8 md:p-12">
          <DialogHeader className="text-left space-y-3">
            <DialogTitle className="font-serif text-3xl md:text-5xl tracking-tight leading-[1.05]">{project.title}</DialogTitle>
          </DialogHeader>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-neutral-400">
            <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {project.readingMinutes} min read</div>
            <span className="h-1 w-1 rounded-full bg-neutral-700" />
            <div className="flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> {project.impact}</div>
          </div>
          {(project.metrics || []).length > 0 && (
            <div className="mt-8 grid grid-cols-3 gap-4 p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              {project.metrics.map((m) => (
                <div key={m.k}>
                  <div className="font-serif text-2xl md:text-3xl">{m.v}</div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-500 mt-1">{m.k}</div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-8 p-5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.04]">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Recruiter summary
            </div>
            <p className="mt-3 text-[15px] text-neutral-200 leading-relaxed">{project.executiveSummary}</p>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-neutral-500">Situation &amp; objective</div>
              <p className="mt-3 text-[14px] text-neutral-300 leading-relaxed">{project.problem}</p>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-neutral-500">Deliverables</div>
              <ul className="mt-3 space-y-1.5">
                {(project.deliverables || []).map((d) => (
                  <li key={d} className="text-[14px] text-neutral-300 flex gap-2"><Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />{d}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-neutral-500">Tools &amp; platforms</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(project.tools || []).map((t) => (
                  <span key={t} className="text-[12px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10">{t}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-10">
            <div className="text-[11px] uppercase tracking-widest text-neutral-500">Methodology &amp; analysis</div>
            <ol className="mt-4 space-y-3">
              {(project.approach || []).map((a, i) => (
                <li key={i} className="flex gap-4">
                  <div className="mt-1 h-6 w-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[11px] font-mono text-amber-300 shrink-0">{i + 1}</div>
                  <p className="text-[14.5px] text-neutral-200 leading-relaxed">{a}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-10 p-6 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="text-[11px] uppercase tracking-widest text-neutral-500">Key insight</div>
            <p className="mt-3 font-serif text-2xl leading-snug italic">&ldquo;{project.learnings}&rdquo;</p>
          </div>
          {attachedFiles.length > 0 && (
            <div className="mt-10">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-neutral-500">
                <Paperclip className="h-3.5 w-3.5 text-amber-400" /> Documents &amp; downloads
                <span className="text-neutral-600">·</span>
                <span>{attachedFiles.length} file{attachedFiles.length === 1 ? '' : 's'}</span>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {attachedFiles.map((f) => {
                  const meta = CATEGORY_META[f.category] || CATEGORY_META.other
                  const pUrl = previewUrl(f)
                  return (
                    <div key={f.id} className="group relative rounded-xl overflow-hidden bg-neutral-950 border border-white/[0.06] hover:border-amber-400/30 transition">
                      <div className="flex gap-4 p-4">
                        <div className={`h-16 w-16 rounded-lg bg-gradient-to-br ${meta.accent} flex items-center justify-center shrink-0 relative overflow-hidden`}>
                          {f.category === 'image' ? (
                            <img src={f.publicUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
                          ) : (
                            <span className="font-serif text-3xl text-white/70">{meta.emoji}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-500">{meta.label} · {formatBytes(f.size)}</div>
                          <div className="mt-0.5 text-[14px] font-medium truncate">{f.label || f.originalName}</div>
                          <div className="mt-3 flex items-center gap-2">
                            <a href={pUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11.5px] px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/30 hover:bg-amber-400/25 transition">
                              <Eye className="h-3 w-3" /> Preview
                            </a>
                            <a href={f.publicUrl} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11.5px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition">
                              <DownloadIcon className="h-3 w-3" /> Download
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-1.5">
            {(project.tags || []).map((t) => (
              <span key={t} className="text-[11px] px-2.5 py-1 rounded-full text-neutral-400 border border-white/10">{t}</span>
            ))}
          </div>
          {related.length > 0 && (
            <div className="mt-12 pt-8 border-t border-white/5">
              <div className="text-[11px] uppercase tracking-widest text-neutral-500 mb-4">Related work</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {related.map((r) => (
                  <button key={r.id} onClick={() => onOpenAnother(r)} className="text-left p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/20 hover:bg-white/[0.05] transition group">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-500">{r.category}</div>
                    <div className="mt-1 font-serif text-lg tracking-tight flex items-center justify-between gap-2">
                      {r.title}
                      <ArrowUpRight className="h-4 w-4 text-neutral-500 group-hover:text-amber-400 shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------ Skills ------------------------------ */

const SkillsSection = () => {
  const { skills } = useSite()
  return (
    <section id="skills" className="relative py-24 md:py-32 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <SectionKicker num="05">The stack</SectionKicker>
        <RevealText delay={0.05}>
          <h2 className="mt-4 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-[-0.02em]">
            Skills. <span className="text-neutral-500">No progress bars.</span>
          </h2>
        </RevealText>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
          {(skills || []).map((g, i) => (
            <RevealText key={g.group} delay={0.1 + i * 0.05}>
              <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 h-full">
                <div className="text-[11px] uppercase tracking-widest text-amber-300/80">{g.group}</div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {(g.items || []).map((s) => (
                    <span key={s} className="text-[13px] px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/10 text-neutral-200 hover:border-amber-400/40 hover:bg-amber-400/[0.05] hover:text-amber-100 transition cursor-default">{s}</span>
                  ))}
                </div>
              </div>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}

/* --------------------------- Experience --------------------------- */

const ExperienceSection = () => {
  const { experience } = useSite()
  return (
    <section id="experience" className="relative py-24 md:py-32 border-t border-white/5">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <SectionKicker num="06">Experience</SectionKicker>
        <RevealText delay={0.05}>
          <h2 className="mt-4 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-[-0.02em]">
            Where I&apos;ve built. <span className="text-neutral-500">A story in chapters.</span>
          </h2>
        </RevealText>
        <div className="mt-14 relative pl-6 md:pl-10">
          <div className="absolute left-2 md:left-4 top-2 bottom-2 w-px bg-gradient-to-b from-amber-400/40 via-white/10 to-transparent" />
          {(experience || []).map((e, i) => (
            <RevealText key={e.company + i} delay={i * 0.08}>
              <div className="relative mb-10 md:mb-14 group">
                <div className="absolute -left-6 md:-left-10 top-2 h-3 w-3 rounded-full bg-amber-400 ring-4 ring-amber-400/10 group-hover:ring-amber-400/25 transition" />
                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-4">
                    <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" /> {e.period}
                    </div>
                    <div className="mt-1 text-[12px] text-neutral-500 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" /> {e.location}
                    </div>
                  </div>
                  <div className="col-span-12 md:col-span-8">
                    <div className="font-serif text-2xl md:text-3xl tracking-tight">{e.company}</div>
                    <div className="mt-1 text-[13px] text-amber-300/80">{e.role}</div>
                    <ul className="mt-4 space-y-2">
                      {(e.bullets || []).map((b, j) => (
                        <li key={j} className="text-[14px] text-neutral-300 leading-relaxed flex gap-3">
                          <Circle className="h-2 w-2 mt-2 text-amber-400 fill-amber-400 shrink-0" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------------- Recruiter Snapshot ---------------------- */

const RecruiterSnapshot = ({ onOpenProject, onOpenContact }) => {
  const { owner, projects } = useSite()
  const top = (projects || []).filter((p) => p.featured && !p.hidden).slice(0, 3)
  return (
    <section className="relative py-16 border-y border-amber-400/10 bg-amber-400/[0.02]">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-amber-300">
          <Sparkles className="h-3.5 w-3.5" /> Recruiter mode · 60-second brief
        </div>
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 p-6 rounded-2xl bg-neutral-950 border border-white/10">
            <div className="text-[11px] uppercase tracking-widest text-neutral-500">Snapshot</div>
            <h3 className="mt-2 font-serif text-3xl tracking-tight">{owner?.name}</h3>
            <p className="mt-2 text-[13px] text-neutral-400">{owner?.role}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {(owner?.metrics || []).map((m) => (
                <div key={m.label} className="p-3 rounded-lg bg-white/[0.03] border border-white/5">
                  <div className="font-serif text-xl">{m.value}</div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-500 mt-0.5">{m.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <Button size="sm" onClick={onOpenContact} className="bg-amber-400 text-neutral-900 hover:bg-amber-300 rounded-full h-9">
                <Mail className="h-3.5 w-3.5 mr-1.5" /> Contact
              </Button>
              {owner?.resumeUrl ? (
                <a href={owner.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full h-9 bg-transparent border border-white/10 hover:bg-white/5 px-3 text-sm">
                  <Download className="h-3.5 w-3.5" /> Resume
                </a>
              ) : (
                <Button size="sm" variant="outline" onClick={() => alert('Set Resume URL in Admin → Content → Owner.')} className="rounded-full h-9 bg-transparent border-white/10 hover:bg-white/5">
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Resume
                </Button>
              )}
            </div>
          </div>
          <div className="lg:col-span-2 p-6 rounded-2xl bg-neutral-950 border border-white/10">
            <div className="text-[11px] uppercase tracking-widest text-neutral-500">Top featured projects</div>
            <div className="mt-4 divide-y divide-white/5">
              {top.map((p) => (
                <button key={p.id} onClick={() => onOpenProject(p)} className="group w-full text-left py-4 flex items-center justify-between gap-4 hover:bg-white/[0.02] rounded-lg px-2 -mx-2 transition">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`h-12 w-12 rounded-lg bg-gradient-to-br ${p.accent} flex items-center justify-center shrink-0 overflow-hidden`}>
                      {p.coverImageUrl ? (
                        <img src={p.coverImageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-serif text-2xl text-white/70">{p.coverEmoji}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-widest text-neutral-500">{p.category}</div>
                      <div className="mt-0.5 font-serif text-lg tracking-tight truncate">{p.title}</div>
                      <div className="mt-1 text-[12px] text-neutral-400 truncate">{p.impact}</div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-neutral-500 group-hover:text-amber-400 shrink-0" />
                </button>
              ))}
            </div>
            {owner?.availability && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-400/[0.05] border border-emerald-400/20 flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[12px] text-emerald-200">{owner.availability}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------- Contact ---------------------------- */

const ContactSection = ({ onOpenContact }) => {
  const { owner } = useSite()
  return (
    <section id="contact" className="relative py-24 md:py-32 border-t border-white/5">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <div className="relative rounded-3xl overflow-hidden shine-border">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-transparent to-violet-500/10" />
          <div className="absolute inset-0 grid-bg opacity-40" />
          <div className="relative p-10 md:p-20">
            <SectionKicker num="08">Contact</SectionKicker>
            <RevealText delay={0.05}>
              <h2 className="mt-6 font-serif text-[48px] md:text-[88px] leading-[0.95] tracking-[-0.02em] max-w-4xl">
                Let&apos;s build the <span className="gold-gradient-text italic">next chapter</span> together.
              </h2>
            </RevealText>
            <RevealText delay={0.15}>
              <p className="mt-8 max-w-2xl text-neutral-400 text-[15px]">{owner?.bio}</p>
            </RevealText>
            <div className="mt-10 flex flex-wrap gap-3">
              <MagneticButton onClick={onOpenContact} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-neutral-900 font-medium px-6 py-3 text-sm shadow-lg shadow-amber-500/20 hover:shadow-amber-500/40 transition">
                <Mail className="h-4 w-4" /> Send a message
              </MagneticButton>
              {owner?.linkedin && (
                <a href={owner.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full glass px-6 py-3 text-sm text-neutral-200 hover:bg-white/[0.08] transition">
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </a>
              )}
              {owner?.email && (
                <a href={`mailto:${owner.email}`} className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm text-neutral-300 hover:text-white transition border border-white/10 hover:border-white/20">
                  {owner.email}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------- Contact Dialog ------------------------- */

const ContactDialog = ({ open, onClose, recruiterMode }) => {
  const [form, setForm] = useState({ name: '', email: '', company: '', role: '', message: '' })
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, recruiterMode }) })
      if (res.ok) { setDone(true); setTimeout(() => { setDone(false); onClose() }, 1600) }
    } catch (err) { console.error(err) } finally { setSending(false) }
  }
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg bg-neutral-950 border-white/10">
        <DialogHeader><DialogTitle className="font-serif text-2xl tracking-tight">Send a message</DialogTitle></DialogHeader>
        {done ? (
          <div className="py-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-400/15 flex items-center justify-center border border-emerald-400/30"><Check className="h-5 w-5 text-emerald-400" /></div>
            <div className="mt-4 font-serif text-xl">Received. I&apos;ll get back within 24 hours.</div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40" />
              <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40" />
              <input placeholder="Your role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40" />
            </div>
            <textarea required rows={5} placeholder="What are you hiring for / what would you like to discuss?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2.5 text-sm placeholder:text-neutral-500 focus:outline-none focus:border-amber-400/40 resize-none" />
            <div className="flex items-center justify-between pt-2">
              <div className="text-[11px] text-neutral-500">{recruiterMode ? 'Sent from Recruiter Mode · flagged as priority' : 'Direct inbound'}</div>
              <Button type="submit" disabled={sending} className="bg-amber-400 text-neutral-900 hover:bg-amber-300 rounded-full h-9">
                {sending ? 'Sending…' : 'Send'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

/* --------------------- Command Palette (⌘K) --------------------- */

const CommandPalette = ({ open, setOpen, onOpenProject, onOpenContact, setRecruiterMode, recruiterMode }) => {
  const { projects, skills, owner } = useSite()
  useEffect(() => {
    const down = (e) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [setOpen])
  const goto = (id) => { setOpen(false); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 60) }
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search projects, skills, sections…" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Quick actions">
          <CommandItem onSelect={() => { setRecruiterMode(!recruiterMode); setOpen(false) }}><Sparkles className="mr-2 h-4 w-4 text-amber-400" />{recruiterMode ? 'Turn off Recruiter Mode' : 'Turn on Recruiter Mode (60-sec view)'}</CommandItem>
          <CommandItem onSelect={() => { onOpenContact(); setOpen(false) }}><Mail className="mr-2 h-4 w-4" /> Contact me</CommandItem>
          {owner?.resumeUrl && (
            <CommandItem onSelect={() => { window.open(owner.resumeUrl, '_blank'); setOpen(false) }}><Download className="mr-2 h-4 w-4" /> Download resume</CommandItem>
          )}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Sections">
          <CommandItem onSelect={() => goto('work')}><Layers className="mr-2 h-4 w-4" />Selected work</CommandItem>
          <CommandItem onSelect={() => goto('chapters')}><FileText className="mr-2 h-4 w-4" />About</CommandItem>
          <CommandItem onSelect={() => goto('skills')}><Zap className="mr-2 h-4 w-4" />Skills</CommandItem>
          <CommandItem onSelect={() => goto('experience')}><Briefcase className="mr-2 h-4 w-4" />Experience</CommandItem>
          <CommandItem onSelect={() => goto('contact')}><Mail className="mr-2 h-4 w-4" />Contact</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Projects">
          {(projects || []).filter((p) => !p.hidden).map((p) => (
            <CommandItem key={p.id} onSelect={() => { setOpen(false); setTimeout(() => onOpenProject(p), 60) }} value={`${p.title} ${p.category} ${p.industry} ${(p.tags || []).join(' ')}`}>
              <span className="mr-2 text-amber-400 font-serif">{p.coverEmoji}</span>
              <span className="truncate">{p.title}</span>
              <span className="ml-auto text-[10px] text-neutral-500 uppercase tracking-widest">{p.category}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Skills">
          {(skills || []).flatMap((g) => g.items).map((s) => (
            <CommandItem key={s} onSelect={() => goto('skills')} value={s}>
              <Zap className="mr-2 h-4 w-4 text-amber-400/70" />{s}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}

/* --------------------------- Footer --------------------------- */

const Footer = () => {
  const { owner } = useSite()
  return (
    <footer className="border-t border-white/5 py-10 mt-10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-wrap items-center justify-between gap-4 text-[12px] text-neutral-500">
        <div>© {new Date().getFullYear()} {owner?.name}. Designed &amp; built as a product, not a template.</div>
        <div className="flex items-center gap-4">
          {owner?.linkedin && <a href={owner.linkedin} className="hover:text-neutral-200 transition">LinkedIn</a>}
          {owner?.email && <a href={`mailto:${owner.email}`} className="hover:text-neutral-200 transition">{owner.email}</a>}
          <a href="/admin" className="hover:text-amber-300 transition">Admin</a>
          <span className="font-mono">v2025.06 · Phase 3</span>
        </div>
      </div>
    </footer>
  )
}

/* --------------------- Scroll progress bar --------------------- */

const ScrollBar = () => {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 })
  return (<motion.div style={{ scaleX }} className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 origin-left z-50" />)
}

/* ------------------- Selected Transactions (Tombstones) ------------------- */

const typeBadgeClass = (t) => {
  const map = {
    'IPO': 'bg-amber-400/10 text-amber-200 border-amber-400/25',
    'Valuation': 'bg-violet-400/10 text-violet-200 border-violet-400/25',
    'M&A · Sell-Side': 'bg-rose-400/10 text-rose-200 border-rose-400/25',
    'M&A · Buy-Side': 'bg-rose-400/10 text-rose-200 border-rose-400/25',
    'LBO · Buy-Side': 'bg-orange-400/10 text-orange-200 border-orange-400/25',
    'Corporate Strategy': 'bg-teal-400/10 text-teal-200 border-teal-400/25',
    'Corporate Development': 'bg-emerald-400/10 text-emerald-200 border-emerald-400/25',
    'Market Research': 'bg-fuchsia-400/10 text-fuchsia-200 border-fuchsia-400/25',
    'Operating Model': 'bg-sky-400/10 text-sky-200 border-sky-400/25',
    'AI Workflow': 'bg-cyan-400/10 text-cyan-200 border-cyan-400/25',
    'Valuation · Growth Equity': 'bg-violet-400/10 text-violet-200 border-violet-400/25',
  }
  return map[t] || 'bg-white/5 text-neutral-300 border-white/10'
}

const Tombstone = ({ t, onOpenProject, projects }) => {
  const linked = t.projectId ? (projects || []).find((p) => p.id === t.projectId) : null
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">{t.dealNumber} · {t.year}</div>
        <div className={`text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full border ${typeBadgeClass(t.type)}`}>{t.type}</div>
      </div>
      <div className="mt-6 mb-1 text-center">
        <div className="font-serif text-2xl md:text-[26px] leading-tight tracking-tight">{t.target}</div>
        <div className="mt-2 text-[12.5px] text-neutral-400 max-w-[26ch] mx-auto leading-snug">{t.subtitle}</div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest text-neutral-500">
        <span className="h-px w-6 bg-neutral-700" />
        <span>Transaction summary</span>
        <span className="h-px w-6 bg-neutral-700" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
        <div><div className="text-[10px] uppercase tracking-widest text-neutral-500">Sector</div><div className="text-neutral-200 mt-0.5">{t.sector}</div></div>
        <div><div className="text-[10px] uppercase tracking-widest text-neutral-500">Size / metric</div><div className="text-amber-200 font-mono mt-0.5">{t.size}</div></div>
        <div className="col-span-2"><div className="text-[10px] uppercase tracking-widest text-neutral-500">Role</div><div className="text-neutral-200 mt-0.5">{t.role}</div></div>
      </div>
      <div className="mt-4 pt-3 border-t border-white/5 text-[12px] text-neutral-300 leading-relaxed">{t.outcome}</div>
      {(t.tools || []).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {t.tools.map((tool) => (<span key={tool} className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.03] border border-white/10 text-neutral-400">{tool}</span>))}
        </div>
      )}
      {linked && (
        <div className="mt-4 flex items-center gap-1.5 text-[11px] text-amber-300/90 group-hover:text-amber-200 transition">
          <span>View full case study</span>
          <ArrowUpRight className="h-3 w-3" />
        </div>
      )}
    </>
  )
  const cls = 'group relative p-6 rounded-2xl bg-neutral-950 border border-white/[0.06] hover:border-amber-400/30 transition-all shine-border overflow-hidden text-left w-full h-full'
  return linked ? (
    <motion.button whileHover={{ y: -3 }} transition={{ duration: 0.3 }} onClick={() => onOpenProject(linked)} className={cls}>{inner}</motion.button>
  ) : (
    <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.3 }} className={cls}>{inner}</motion.div>
  )
}

const SelectedTransactions = ({ onOpenProject }) => {
  const { transactions, projects } = useSite()
  const list = transactions || []
  if (list.length === 0) return null
  return (
    <section id="transactions" className="relative py-24 md:py-32 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="flex items-end justify-between flex-wrap gap-6 mb-10">
          <div>
            <SectionKicker num="03">Selected transactions</SectionKicker>
            <RevealText delay={0.05}>
              <h2 className="mt-4 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-[-0.02em]">
                Deal experience. <span className="text-neutral-500">A public credentials page.</span>
              </h2>
            </RevealText>
            <RevealText delay={0.15}>
              <p className="mt-4 max-w-2xl text-[14px] text-neutral-400">
                A tombstone-style summary of representative transactions and strategic engagements. Confidential clients are anonymised; every mandate below has a corresponding artefact — model, memo, deck — available on request.
              </p>
            </RevealText>
          </div>
          <div className="text-[11px] uppercase tracking-widest text-neutral-500">{list.length} representative mandates</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((t, i) => (
            <RevealText key={t.id} delay={0.05 + Math.min(i, 6) * 0.05}>
              <Tombstone t={t} projects={projects} onOpenProject={onOpenProject} />
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------- Aspirational Firms (credentials wall) ------------------- */

const AspirationalFirms = () => {
  const { aspirations } = useSite()
  const groups = aspirations || []
  if (groups.length === 0) return null
  return (
    <section className="relative py-24 md:py-32 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <SectionKicker num="07">Ambition</SectionKicker>
        <RevealText delay={0.05}>
          <h2 className="mt-4 font-serif text-[42px] md:text-[64px] leading-[1.02] tracking-[-0.02em]">
            The firms I hold my work to. <span className="text-neutral-500">The bar they set is the bar I set.</span>
          </h2>
        </RevealText>
        <RevealText delay={0.15}>
          <div className="mt-12 relative rounded-2xl overflow-hidden shine-border">
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] via-transparent to-amber-500/[0.03]" />
            <div className="relative p-6 md:p-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10">
              {groups.map((g) => (
                <div key={g.group}>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-amber-300/80 pb-3 mb-3 border-b border-white/10">
                    {g.group}
                  </div>
                  <ul className="space-y-2.5">
                    {g.firms.map((f) => (
                      <li key={f} className="font-serif text-[17px] text-neutral-200/85 tracking-tight hover:text-white transition">
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="relative px-6 md:px-10 pb-6 pt-2 text-[11px] text-neutral-500 border-t border-white/5">
              Aspirational credentials wall · Compiled June 2025 · Grayscale by design
            </div>
          </div>
        </RevealText>
      </div>
    </section>
  )
}

/* ============================== APP ============================== */

function App() {
  const [content, setContent] = useState(SEED_CONTENT)
  const [recruiterMode, setRecruiterMode] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [activeProject, setActiveProject] = useState(null)
  const [projectOpen, setProjectOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/content')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data || data.error) return
        // Merge in case remote is missing keys
        setContent({ ...SEED_CONTENT, ...data })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const openProject = (p) => { setActiveProject(p); setProjectOpen(true) }
  const closeProject = () => { setProjectOpen(false); setTimeout(() => setActiveProject(null), 200) }

  return (
    <SiteContext.Provider value={content}>
      <main className="relative min-h-screen">
        <ScrollBar />
        <Nav recruiterMode={recruiterMode} setRecruiterMode={setRecruiterMode} onOpenSearch={() => setCmdOpen(true)} />
        <Hero onOpenContact={() => setContactOpen(true)} />
        {recruiterMode && <RecruiterSnapshot onOpenProject={openProject} onOpenContact={() => setContactOpen(true)} />}
        <Marquee />
        {!recruiterMode && <Chapters />}
        <SelectedTransactions onOpenProject={openProject} />
        <Projects recruiterMode={recruiterMode} onOpenProject={openProject} />
        {!recruiterMode && <SkillsSection />}
        <ExperienceSection />
        {!recruiterMode && <AspirationalFirms />}
        <ContactSection onOpenContact={() => setContactOpen(true)} />
        <Footer />
        <CommandPalette open={cmdOpen} setOpen={setCmdOpen} onOpenProject={openProject} onOpenContact={() => setContactOpen(true)} setRecruiterMode={setRecruiterMode} recruiterMode={recruiterMode} />
        <CaseStudyDialog project={activeProject} open={projectOpen} onClose={closeProject} onOpenAnother={(p) => { setActiveProject(p) }} />
        <ContactDialog open={contactOpen} onClose={() => setContactOpen(false)} recruiterMode={recruiterMode} />
      </main>
    </SiteContext.Provider>
  )
}

export default App
