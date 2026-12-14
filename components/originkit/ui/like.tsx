/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client";

// Delivered by Originkit · stack: framer
// Paste into a Framer code component. Property controls included.
import * as React from "react"
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion"

/**
 * Like: a like button with a springy press. The icon squashes and snaps, a
 * burst of particles radiates in the accent colour, and the count rolls to
 * the new number. The burst is generated from a seeded function so it renders
 * the same on the server and the client.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1100
 * @framerIntrinsicHeight 600
 */

type IconStyle = "heart" | "thumb"

interface LikeProps {
    count: number
    liked: boolean
    icon: IconStyle
    label: string
    /** Colour behind the button, filling the frame. */
    background: string
    /** The button fill. */
    fill: string
    /** Typeface, weight, size and spacing of the label and the count. */
    font: React.CSSProperties
    /** Label, count and resting icon. */
    textColor: string
    /** The liked state: filled icon, burst, ring and count. */
    accent: string
    /** Button border and the divider before the count. */
    lineColor: string
    onLikeChange?: (liked: boolean) => void
    disabled?: boolean
    showCount?: boolean
    /** Icon size in % of its default, which already grows with the Font size. */
    iconSize: number
    radius: number
    /** Size of the whole button, in % of its designed size. */
    scale: number
    style?: React.CSSProperties
}

// The original 15px / 500 text. Declared in full so the builder, which seeds
// every Font control with Inter, opens on the same face and weight.
const DEFAULT_FONT: React.CSSProperties = {
    fontFamily: "Inter",
    fontWeight: 500,
    fontSize: 15,
    letterSpacing: "0em",
    lineHeight: 1.2,
}

// The former dark theme, so existing instances look unchanged.
const SURFACE_DEFAULT = "#1a1a1b"
const HOVER_DEFAULT = "#222324"
const TEXT_DEFAULT = "#b7b7b8"
const LINE_DEFAULT = "#303132"
const sameColor = (a: string, b: string) => a.replace(/\s/g, "").toLowerCase() === b.replace(/\s/g, "").toLowerCase()

// Loads a picked Google family into the document the button renders in (the
// builder renders some stages in iframes). Same link id as the builder's own
// loader, so a family is never fetched twice.
function loadFamily(doc: Document, family: unknown) {
    const fam = String(family ?? "").split(",")[0].trim().replace(/["']/g, "")
    if (!fam || /^(ui-|system-ui|-apple-system|sans-serif|serif|monospace|inherit)/i.test(fam) || !doc.head) return
    const id = `gf-${fam.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
    if (doc.getElementById(id)) return
    const link = doc.createElement("link")
    link.id = id
    link.rel = "stylesheet"
    link.href = `https://fonts.googleapis.com/css?family=${encodeURIComponent(fam)}:100,200,300,400,500,600,700,800,900,100i,200i,300i,400i,500i,600i,700i,800i,900i&display=swap`
    doc.head.appendChild(link)
}

// Reads hex / rgb() / rgba(), including the fallback inside a Framer
// `var(--token, …)` colour. Null when the colour cannot be read.
function rgbaOf(c: string): number[] | null {
    const m = (c.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) || []).pop()
    if (!m) return null
    if (m[0] === "#") {
        let h = m.slice(1)
        if (h.length <= 4) h = h.replace(/./g, "$&$&")
        const n = parseInt(h.padEnd(8, "f"), 16)
        return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, (n & 255) / 255]
    }
    const v = m.match(/[\d.]+%?/g) || []
    if (v.length < 3) return null
    const a = v[3] ? (v[3].endsWith("%") ? parseFloat(v[3]) / 100 : parseFloat(v[3])) : 1
    return [parseFloat(v[0] ?? "0"), parseFloat(v[1] ?? "0"), parseFloat(v[2] ?? "0"), a]
}

// True when `fg` drawn on `bg` is too close to tell apart (WCAG contrast
// under 1.5), e.g. a white accent on a white fill.
function lowContrast(fg: string, bg: string) {
    const f = rgbaOf(fg)
    const b = rgbaOf(bg)
    if (!f || !b) return false
    const lum = (c: number[]) => {
        const [r, g, bl] = c.map((x) => {
            x /= 255
            return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * bl
    }
    const l1 = lum([0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])))
    const l2 = lum(b)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) < 1.5
}

// Small deterministic PRNG so the particle layout never differs between server and client.
function mulberry32(seed: number) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

interface Particle {
    dx: number
    dy: number
    size: number
    angle: number
    kind: "dot" | "streak"
    tint: number
    delay: number
}

const PARTICLE_COUNT = 12
const PARTICLES: Particle[] = (() => {
    const rand = mulberry32(2025)
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + (rand() - 0.5) * 0.35
        const dist = 30 + rand() * 16
        return {
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist,
            size: 3.5 + rand() * 3.5,
            angle: (angle * 180) / Math.PI,
            kind: i % 2 === 0 ? "dot" : "streak",
            tint: rand(),
            delay: rand() * 0.04,
        } as Particle
    })
})()

const HEART = "M12 20.6c-.35 0-.7-.12-.97-.35C6.2 16.2 3 13.3 3 9.6 3 7 5 5 7.5 5c1.7 0 3.3.9 4.5 2.4C13.2 5.9 14.8 5 16.5 5 19 5 21 7 21 9.6c0 3.7-3.2 6.6-8.03 10.65-.27.23-.62.35-.97.35z"
const THUMB =
    "M7.5 10.5h-4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h4zM7.5 10.5l3.4-6.9a1.5 1.5 0 0 1 1.35-.85c1.25 0 2.15 1.15 1.85 2.35L13 9.5h5.6c1.5 0 2.55 1.4 2.2 2.85l-1.4 6a2.6 2.6 0 0 1-2.55 2.15H7.5"

function Icon({ kind, on, accent, stroke, size }: { kind: IconStyle; on: boolean; accent: string; stroke: string; size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: "block", overflow: "visible" }}>
            <motion.path
                d={kind === "heart" ? HEART : THUMB}
                strokeWidth={1.8}
                strokeLinejoin="round"
                strokeLinecap="round"
                initial={false}
                animate={{ fill: on ? accent : "rgba(0,0,0,0)", stroke: on ? accent : stroke }}
                transition={{ duration: 0.16 }}
            />
        </svg>
    )
}


export default function Like({
    count = 128,
    liked = false,
    icon = "heart",
    label = "Like",
    background = "transparent",
    fill = SURFACE_DEFAULT,
    font,
    textColor = TEXT_DEFAULT,
    accent = "#fa7319",
    lineColor = LINE_DEFAULT,
    iconSize = 100,
    radius = 999,
    scale = 100,
    onLikeChange,
    disabled = false,
    showCount = true,
    style,
}: Partial<LikeProps>) {
    const p = { line: lineColor, text: textColor }
    const surface = fill || SURFACE_DEFAULT
    // A picked fill gets a hover a step toward the text, as the default one does.
    const hoverFill = sameColor(surface, SURFACE_DEFAULT) ? HOVER_DEFAULT : `color-mix(in srgb, ${surface} 95%, ${p.text})`
    const reduce = useReducedMotion()
    const [on, setOn] = React.useState(liked)
    const [n, setN] = React.useState(count)
    const [burst, setBurst] = React.useState(0)
    const [dir, setDir] = React.useState(1)
    const [hover, setHover] = React.useState(false)
    const [focusVisible, setFocusVisible] = React.useState(false)
    const rootRef = React.useRef<HTMLDivElement>(null)

    React.useEffect(() => setOn(liked), [liked])
    React.useEffect(() => setN(count), [count])

    const toggle = () => {
        if (disabled) return
        const next = !on
        setOn(next)
        setDir(next ? 1 : -1)
        setN((v) => Math.max(0, v + (next ? 1 : -1)))
        onLikeChange?.(next)
        if (next) setBurst((b) => b + 1)
    }

    // An accent that vanishes into the surface (e.g. near-black on the dark
    // fill) would hide the selected state, so it falls back to the text
    // colour. Any readable accent is used as is.
    const mark = lowContrast(accent, surface) ? p.text : accent
    const lighter = `color-mix(in srgb, ${mark} 55%, #ffffff)`

    // A field cleared in the Font row arrives as "" and would drop the button
    // to the browser's 13px control font; it falls back to the default instead.
    const picked = Object.fromEntries(Object.entries(font || {}).filter(([, v]) => v !== "" && v != null))
    const type: React.CSSProperties = { ...DEFAULT_FONT, ...picked }
    React.useEffect(() => {
        if (rootRef.current) loadFamily(rootRef.current.ownerDocument, type.fontFamily)
    }, [type.fontFamily])
    // The count's rolling window was 22px for 15px text; it grows with a
    // larger font so the digits are never clipped, and the pill with it.
    const fontPx = parseFloat(String(type.fontSize)) || 15
    const row = Math.max(22, Math.round((fontPx * 22) / 15))
    // The icon was 22px beside 15px text. It keeps that ratio as the font
    // grows or shrinks, then Icon Size scales it from there. The burst is
    // sized off the icon (k), so it stays in proportion too.
    const iconPx = Math.max(6, Math.round(((fontPx * 22) / 15) * (iconSize / 100)))
    const k = iconPx / 22

    return (
        // The frame: fills it edge to edge with the Background and centres the button in it.
        <div ref={rootRef} style={{ width: "100%", height: "100%", ...style, display: "flex", alignItems: "center", justifyContent: "center", background }}>
        <MotionConfig reducedMotion="user">
            <motion.button
                type="button"
                aria-pressed={on}
                aria-label={showCount ? `${label}, ${n} ${n === 1 ? "like" : "likes"}` : `${label}${on ? ", active" : ""}`}
                onClick={toggle}
                disabled={disabled}
                onPointerEnter={() => setHover(true)}
                onPointerLeave={() => setHover(false)}
                onFocus={(e) => setFocusVisible(e.currentTarget.matches(":focus-visible"))}
                onBlur={() => setFocusVisible(false)}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 600, damping: 30 }}
                style={{
                    position: "relative",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    height: Math.max(row, iconPx) + 26,
                    padding: label ? "0 20px 0 16px" : "0 17px",
                    borderRadius: radius,
                    borderWidth: 1,
                    borderStyle: "solid",
                    // Opaque border, pre-mixed onto the fill it used to show
                    // through (same colour). A see-through border lets the fill's
                    // own antialiased curve show in the rim, which reads as a
                    // soft, uneven edge once the button is scaled.
                    borderColor: on
                        ? `color-mix(in srgb, ${mark} 55%, color-mix(in srgb, ${mark} 12%, ${surface}))`
                        : p.line,
                    background: on ? `color-mix(in srgb, ${mark} 12%, ${surface})` : hover ? hoverFill : surface,
                    color: p.text,
                    ...type,
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.55 : 1,
                    outline: focusVisible ? `2px solid ${mark}` : "none",
                    outlineOffset: 3,
                    transition: "background-color 160ms, border-color 160ms",
                    WebkitTapHighlightColor: "transparent",
                    // zoom, not transform: the layout box grows with it, so
                    // the auto-sized Framer frame fits the scaled button.
                    zoom: scale / 100,
                }}
            >
                <span style={{ position: "relative", display: "inline-flex", width: iconPx, height: iconPx }}>
                    {/* expanding ring */}
                    <AnimatePresence>
                        {burst > 0 && on && !reduce && (
                            <motion.span
                                key={`ring-${burst}`}
                                aria-hidden
                                initial={{ scale: 0.3, opacity: 0.55 }}
                                animate={{ scale: 2.4, opacity: 0 }}
                                exit={{ opacity: 0, transition: { duration: 0 } }}
                                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                                style={{
                                    position: "absolute",
                                    inset: -2,
                                    borderRadius: "50%",
                                    borderWidth: 2,
                                    borderStyle: "solid",
                                    borderColor: mark,
                                    pointerEvents: "none",
                                }}
                            />
                        )}
                    </AnimatePresence>
                    {/* particles */}
                    {burst > 0 && on && !reduce && (
                        <span aria-hidden style={{ position: "absolute", left: iconPx / 2, top: iconPx / 2, width: 0, height: 0, pointerEvents: "none" }}>
                            {PARTICLES.map((q, i) => (
                                <motion.span
                                    key={`${burst}-${i}`}
                                    initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                                    animate={{ x: q.dx * k, y: q.dy * k, scale: [0, 1.1, 0.2], opacity: [1, 1, 0] }}
                                    transition={{ duration: 0.62, delay: q.delay, ease: [0.16, 1, 0.3, 1], times: [0, 0.35, 1] }}
                                    style={{
                                        position: "absolute",
                                        left: (-q.size * k) / 2,
                                        top: q.kind === "dot" ? (-q.size * k) / 2 : -k,
                                        width: q.kind === "dot" ? q.size * k : q.size * 2.2 * k,
                                        height: q.kind === "dot" ? q.size * k : 2 * k,
                                        borderRadius: 99,
                                        background: q.tint > 0.6 ? lighter : mark,
                                        rotate: q.kind === "streak" ? q.angle : 0,
                                    }}
                                />
                            ))}
                        </span>
                    )}
                    <motion.span
                        initial={false}
                        animate={
                            on
                                ? { scale: [1, 0.62, 1.38, 0.94, 1], rotate: icon === "thumb" ? [0, 8, -22, 4, 0] : [0, -6, 6, -2, 0] }
                                : { scale: [1, 0.82, 1], rotate: 0 }
                        }
                        transition={{ duration: on ? 0.55 : 0.22, times: on ? [0, 0.18, 0.5, 0.78, 1] : [0, 0.4, 1], ease: "easeOut" }}
                        style={{ display: "inline-flex", transformOrigin: icon === "thumb" ? "30% 90%" : "50% 55%" }}
                    >
                        <Icon kind={icon} on={on} accent={mark} stroke={p.text} size={iconPx} />
                    </motion.span>
                </span>
                {label ? <span>{label}</span> : null}
                {showCount && <span aria-hidden style={{ width: 1, height: 16, background: p.line }} />}
                {showCount && <span
                    aria-hidden
                    style={{
                        position: "relative",
                        display: "inline-block",
                        overflow: "hidden",
                        height: row,
                        lineHeight: `${row}px`,
                        fontVariantNumeric: "tabular-nums",
                        color: on ? mark : p.text,
                        transition: "color 160ms",
                        textAlign: "left",
                    }}
                >
                    <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                        <motion.span
                            key={n}
                            custom={dir}
                            variants={{
                                enter: (d: number) => ({ y: d > 0 ? row : -row, opacity: 0 }),
                                center: { y: 0, opacity: 1 },
                                exit: (d: number) => ({ y: d > 0 ? -row : row, opacity: 0 }),
                            }}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            style={{ display: "block" }}
                        >
                            {n}
                        </motion.span>
                    </AnimatePresence>
                </span>}
            </motion.button>
        </MotionConfig>
        </div>
    )
}

// Control order arranged in the builder.
