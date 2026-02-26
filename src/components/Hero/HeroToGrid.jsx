import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ── Image assets ── */
const HERO_IMG =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80";
const CARD_LEFT_IMG =
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&q=80";
const CARD_RIGHT_IMG =
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80";

/* ── Currency icon SVG ── */
function CurrencyIcon() {
  return (
    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-indigo-500 text-white">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8" />
        <path d="M12 18V6" />
      </svg>
    </div>
  );
}

/* ── Account overlay (inside each card) ── */
function AccountOverlay({ label = "Personal", amount = "£6,012" }) {
  return (
    <div className="absolute inset-x-0 bottom-16 flex flex-col items-center gap-1 pointer-events-none">
      <span className="text-white/80 text-xs font-medium tracking-wide">{label}</span>
      <span className="text-white text-2xl sm:text-3xl font-bold leading-none">{amount}</span>
      <span className="mt-1 px-4 py-1 bg-white/90 text-gray-900 text-xs font-semibold rounded-full backdrop-blur-sm">
        Accounts
      </span>
    </div>
  );
}

/* ── Transaction pill ── */
function TransactionPill({ name, detail, amount, dark = false }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lg backdrop-blur-md ${
        dark ? "bg-gray-900/90 text-white" : "bg-white/90 text-gray-900"
      }`}
    >
      <CurrencyIcon />
      <div className="flex flex-col leading-tight min-w-0">
        <span className="text-sm font-semibold truncate">{name}</span>
        <span className={`text-[11px] ${dark ? "text-white/60" : "text-gray-400"}`}>{detail}</span>
      </div>
      <span className="ml-auto text-sm font-bold whitespace-nowrap">{amount}</span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN COMPONENT — Revolut-style hero → grid animation

   Visual layer stack (inside a sticky viewport):
   ──────────────────────────────────────────────────
   z-0   Solid purplish background (matches portrait bg)
   z-5   White overlay (clip-path: card rect → fullscreen)
   z-10  Persistent center card image (clip-path masks
         sides+bottom to frame; top is open for head overflow;
         inner image wrapper translateY moves independently)
   z-12  Card frame border (full border, all 4 sides)
         + card UI overlay
   z-15  Hero text block (left side)
   z-20  Salary section content + side cards
   ──────────────────────────────────────────────────

   The center card image (z-10) is the continuously-visible
   element. It sits ABOVE the white overlay so it's never
   occluded during the transition.
   ══════════════════════════════════════════════════════════ */
export default function HeroToGrid() {
  const containerRef = useRef(null);
  const centerImgRef = useRef(null);
  const heroTextRef = useRef(null);
  const whiteOverlayRef = useRef(null);
  const centerCardRef = useRef(null);
  const cardFrameRef = useRef(null);
  const cardOverlayRef = useRef(null);
  const salaryHeadingRef = useRef(null);
  const salarySubRef = useRef(null);
  const salaryCTARef = useRef(null);
  const cardLeftRef = useRef(null);
  const cardRightRef = useRef(null);
  const gridCenterRef = useRef(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      /* ── Measurements ── */
      // Card frame position (initial hero state)
      const cardW = Math.min(320, vw * 0.28);
      const cardH = Math.min(460, vh * 0.55);
      const cardTop = vh * 0.30;
      const cardLeft = (vw - cardW) / 2;
      const cardRight = vw - cardLeft - cardW;
      const cardBottom = vh - cardTop - cardH;

      // clip-path values for white overlay
      const startClip = `inset(${cardTop}px ${cardRight}px ${cardBottom}px ${cardLeft}px round 24px)`;
      const endClip = `inset(0px 0px 0px 0px round 0px)`;

      // Grid center card target position
      // In the grid: 3 columns, max-w-6xl (1152px), gap-6 (24px)
      const gridMaxW = Math.min(1152, vw - 48);
      const gridColW = (gridMaxW - 48) / 3; // 3 cols with 2 gaps of 24px
      const gridCenterLeft = (vw - gridMaxW) / 2 + gridColW + 24; // left edge of center col
      const gridCenterCX = gridCenterLeft + gridColW / 2; // center X of center col
      const gridTopY = vh * 0.42; // approximate top of cards in grid
      const gridCardH = Math.min(400, vh * 0.48);
      const gridCenterCY = gridTopY + gridCardH / 2;

      // Current center card center
      const cardCX = vw / 2;
      const cardCY = cardTop + cardH / 2;

      // Translation needed
      const dx = gridCenterCX - cardCX;
      const dy = gridCenterCY - cardCY;

      // Scale factor
      const scaleEnd = gridColW / cardW;

      // Internal image parallax: head starts above frame, translates down into it
      const imgDy = cardH * 0.25;

      /* ── Master timeline ── */
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
          snap: {
            snapTo: [0, 1],
            duration: { min: 0.5, max: 1.0 },
            ease: "power2.inOut",
          },
          invalidateOnRefresh: true,
        },
      });

      /* ── Phase 1 (0→25%): Hero text slides up + fades ── */
      tl.fromTo(
        heroTextRef.current,
        { y: 0, opacity: 1 },
        { y: -300, opacity: 0, ease: "power2.in", duration: 0.25 },
        0
      );

      /* ── Phase 2 (0→65%): Image parallax — wrapper translates down inside clip ── */
      tl.to(
        centerImgRef.current,
        { y: imgDy, ease: "power1.inOut", duration: 0.65 },
        0
      );

      /* ── Phase 3 (0→65%): White overlay clip-path expands ── */
      tl.fromTo(
        whiteOverlayRef.current,
        { clipPath: startClip },
        { clipPath: endClip, ease: "power1.inOut", duration: 0.65 },
        0
      );

      /* ── Phase 4 (0→65%): Center card morphs to grid position ── */
      tl.to(
        centerCardRef.current,
        {
          x: dx,
          y: dy,
          scale: scaleEnd,
          ease: "power1.inOut",
          duration: 0.65,
        },
        0
      );

      /* ── Phase 4b (0→65%): Card frame follows center card ── */
      tl.to(
        cardFrameRef.current,
        {
          x: dx,
          y: dy,
          scale: scaleEnd,
          ease: "power1.inOut",
          duration: 0.65,
        },
        0
      );

      /* ── Phase 4c (0→35%): Card UI overlay fades out ── */
      tl.fromTo(
        cardOverlayRef.current,
        { opacity: 1 },
        { opacity: 0, ease: "power1.in", duration: 0.35 },
        0
      );

      /* ── Phase 5 (45→65%): Salary text block fades in ── */
      tl.fromTo(
        salaryHeadingRef.current,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, ease: "power2.out", duration: 0.2 },
        0.45
      );
      tl.fromTo(
        salarySubRef.current,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, ease: "power2.out", duration: 0.15 },
        0.50
      );
      tl.fromTo(
        salaryCTARef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, ease: "power2.out", duration: 0.15 },
        0.53
      );

      /* ── Phase 6 (60→85%): Center card crossfade to grid version ── */
      // Fade out the hero center card, fade in the grid center card
      tl.to(
        centerCardRef.current,
        { opacity: 0, duration: 0.15, ease: "power1.in" },
        0.60
      );
      tl.fromTo(
        gridCenterRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.15, ease: "power1.out" },
        0.60
      );

      /* ── Phase 6b: Card frame fades out ── */
      tl.to(
        cardFrameRef.current,
        { opacity: 0, duration: 0.15, ease: "power1.in" },
        0.60
      );

      /* ── Phase 7 (65→90%): Side cards slide in ── */
      tl.fromTo(
        cardLeftRef.current,
        { x: -100, opacity: 0, scale: 0.9 },
        { x: 0, opacity: 1, scale: 1, ease: "power2.out", duration: 0.25 },
        0.65
      );
      tl.fromTo(
        cardRightRef.current,
        { x: 100, opacity: 0, scale: 0.9 },
        { x: 0, opacity: 1, scale: 1, ease: "power2.out", duration: 0.25 },
        0.65
      );

      /* ── Settle ── */
      tl.to({}, { duration: 0.1 }, 0.9);
    },
    { scope: containerRef, dependencies: [] }
  );

  return (
    <div ref={containerRef} className="relative w-full" style={{ height: "300vh" }}>
      {/* ═══════ STICKY VIEWPORT ═══════ */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">

        {/* ── z-0: Solid purplish background matching portrait photo ── */}
        <div className="absolute inset-0 z-0" style={{ backgroundColor: '#8F84A9' }} />

        {/* ── z-5: White overlay ── */}
        <div
          ref={whiteOverlayRef}
          className="absolute inset-0 z-[5] bg-white will-change-[clip-path]"
          style={{ clipPath: "inset(100% 100% 100% 100% round 24px)" }}
        />

        {/* ── z-10: Persistent center card image (always visible!) ── */}
        <div
          ref={centerCardRef}
          className="absolute z-[10] overflow-visible will-change-transform pointer-events-none"
          style={{
            top: "30%",
            left: "50%",
            width: "min(320px, 28vw)",
            height: "min(460px, 55vh)",
            transform: "translateX(-50%)",
            transformOrigin: "center center",
          }}
        >
          {/* Clip layer: sides + bottom clipped to frame, top open for head overflow */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: "inset(-100% 0 0 0 round 0 0 24px 24px)",
            }}
          >
            {/* Image wrapper: taller than frame, translates Y independently */}
            <div
              ref={centerImgRef}
              className="absolute left-0 right-0 will-change-transform"
              style={{ bottom: 0, height: "140%" }}
            >
              <img
                src={HERO_IMG}
                alt="Hero portrait"
                className="w-full h-full object-cover"
                style={{ objectPosition: "center 20%" }}
              />
            </div>
          </div>
        </div>

        {/* ── z-12: Card frame border ── */}
        <div
          ref={cardFrameRef}
          className="absolute z-[12] pointer-events-none will-change-transform"
          style={{
            top: "30%",
            left: "50%",
            width: "min(320px, 28vw)",
            height: "min(460px, 55vh)",
            transform: "translateX(-50%)",
            transformOrigin: "center center",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              borderRadius: "24px",
              border: "2px solid rgba(200,210,220,0.45)",
              boxShadow: "0 4px 40px rgba(0,0,0,0.10)",
            }}
          />
        </div>

        {/* ── z-12: Card UI overlay ── */}
        <div
          ref={cardOverlayRef}
          className="absolute z-[12] pointer-events-none"
          style={{
            top: "30%",
            left: "50%",
            width: "min(320px, 28vw)",
            height: "min(460px, 55vh)",
            transform: "translateX(-50%)",
          }}
        >
          <AccountOverlay label="Personal" amount="£6,012" />
          <div className="absolute inset-x-3 bottom-3">
            <TransactionPill name="Salary" detail="Today, 11:28" amount="+£2,550" />
          </div>
        </div>

        {/* ── z-15: Hero text ── */}
        <div
          ref={heroTextRef}
          className="absolute z-[15] flex flex-col items-start justify-center h-full px-8 md:px-16 lg:px-24 will-change-transform"
          style={{ top: 0, left: 0, maxWidth: "55%" }}
        >
          <h1 className="text-white text-5xl sm:text-6xl md:text-[80px] font-bold leading-[1.05] tracking-tight">
            Change the way
            <br />
            you money
          </h1>
          <p className="mt-6 text-white/80 text-base sm:text-lg max-w-md leading-relaxed">
            Home or away, local or global — move freely between countries and
            currencies. Sign up for free, in a tap.
          </p>
          <button className="mt-8 px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-full transition-colors border-0">
            Download the app
          </button>
        </div>

        {/* ── z-20: Salary section + 3-card grid ── */}
        <div className="absolute inset-0 z-[20] flex flex-col items-center pointer-events-none overflow-hidden">
          <div className="flex flex-col items-center pt-[6vh] sm:pt-[8vh] pointer-events-auto">
            <h2
              ref={salaryHeadingRef}
              className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 text-center leading-tight max-w-3xl"
              style={{ opacity: 0 }}
            >
              Your salary, reimagined
            </h2>
            <p
              ref={salarySubRef}
              className="mt-4 text-gray-500 text-center text-base sm:text-lg max-w-2xl leading-relaxed"
              style={{ opacity: 0 }}
            >
              Spend smartly, send quickly, sort your salary automatically, and
              watch your savings grow — all with Revolut.
            </p>
            <button
              ref={salaryCTARef}
              className="mt-6 px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-full transition-colors border-0"
              style={{ opacity: 0 }}
            >
              Move your salary
            </button>
          </div>

          {/* ── 3-column grid ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 w-full max-w-6xl mt-8 px-6 pointer-events-auto">
            {/* Left card */}
            <div ref={cardLeftRef} style={{ opacity: 0 }}>
              <div className="relative rounded-[20px] overflow-visible">
                <div className="relative h-[320px] sm:h-[360px] lg:h-[400px] rounded-[20px] overflow-hidden">
                  <img src={CARD_LEFT_IMG} alt="" className="w-full h-full object-cover" />
                  <AccountOverlay label="Personal · EUR" amount="€3,126" />
                </div>
                <div className="relative -mt-1 mx-3">
                  <TransactionPill name="Coffee in Paris" detail="Yesterday, 09:02" amount="-€3.25" />
                </div>
              </div>
            </div>

            {/* Center card (grid version — fades in to replace the persistent card) */}
            <div ref={gridCenterRef} style={{ opacity: 0 }}>
              <div className="relative rounded-[20px] ring-[3px] ring-[#0066FF] overflow-visible">
                <div className="relative h-[320px] sm:h-[360px] lg:h-[400px] rounded-[20px] overflow-hidden">
                  <img src={HERO_IMG} alt="" className="w-full h-full object-cover object-top" />
                  <AccountOverlay label="Personal" amount="£6,012" />
                </div>
                <div className="relative -mt-1 mx-3">
                  <TransactionPill name="Salary" detail="Today, 11:28" amount="+£2,550" />
                </div>
              </div>
            </div>

            {/* Right card */}
            <div ref={cardRightRef} style={{ opacity: 0 }}>
              <div className="relative rounded-[20px] overflow-visible">
                <div className="relative h-[320px] sm:h-[360px] lg:h-[400px] rounded-[20px] overflow-hidden">
                  <img src={CARD_RIGHT_IMG} alt="" className="w-full h-full object-cover" />
                  <AccountOverlay label="Personal" amount="€2,350" />
                </div>
                <div className="relative -mt-1 mx-3">
                  <TransactionPill name="House bills" detail="Due today" amount="-£225" dark />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
