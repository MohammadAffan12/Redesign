import { useRef, useLayoutEffect, useCallback } from "react";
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

/* ── Shared sub-components ── */
function AccountOverlay({ label = "Personal", amount = "£6,012" }) {
  return (
    <div className="absolute inset-x-0 bottom-16 flex flex-col items-center gap-1 pointer-events-none">
      <span className="text-white/80 text-xs font-medium tracking-wide">
        {label}
      </span>
      <span className="text-white text-2xl sm:text-3xl font-bold leading-none">
        {amount}
      </span>
      <span className="mt-1 px-4 py-1 bg-white/90 text-gray-900 text-xs font-semibold rounded-full backdrop-blur-sm">
        Accounts
      </span>
    </div>
  );
}

function TransactionPill({ name, detail, amount, dark = false }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lg backdrop-blur-md ${
        dark ? "bg-gray-900/90 text-white" : "bg-white/90 text-gray-900"
      }`}
    >
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-indigo-500 text-white">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 100 4h4a2 2 0 110 4H8"/><path d="M12 18V6"/></svg>
      </div>
      <div className="flex flex-col leading-tight min-w-0">
        <span className="text-sm font-semibold truncate">{name}</span>
        <span className={`text-[11px] ${dark ? "text-white/60" : "text-gray-400"}`}>
          {detail}
        </span>
      </div>
      <span className="ml-auto text-sm font-bold whitespace-nowrap">
        {amount}
      </span>
    </div>
  );
}

/* ── Grid card ── */
function GridCard({ img, label, amount, txName, txDetail, txAmount, dark, highlight }) {
  return (
    <div className={`relative h-[400px] rounded-[24px] overflow-hidden bg-gradient-to-b from-[#3B7CC5] via-[#5CA8D8] to-[#8CC8E8] ${highlight ? "ring-[3px] ring-[#0066FF]" : ""}`}>
      <img src={img} alt="" className="w-full h-full object-cover" />
      <AccountOverlay label={label} amount={amount} />
      <div className="absolute inset-x-3 bottom-3">
        <TransactionPill name={txName} detail={txDetail} amount={txAmount} dark={dark} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN COMPONENT – clip-path expansion from card frame
   ══════════════════════════════════════════════════════════ */
export default function HeroToGrid() {
  const containerRef = useRef(null);
  const stickyRef = useRef(null);
  const heroCardRef = useRef(null);
  const whiteOverlayRef = useRef(null);
  const heroTextRef = useRef(null);
  const whiteContentRef = useRef(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      const sticky = stickyRef.current;
      const heroCard = heroCardRef.current;
      const whiteOverlay = whiteOverlayRef.current;
      const heroText = heroTextRef.current;
      const whiteContent = whiteContentRef.current;
      if (!container || !sticky || !heroCard || !whiteOverlay || !heroText || !whiteContent) return;

      /* ── Calculate card position relative to viewport ── */
      const cardRect = heroCard.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Inset values: distance from each viewport edge to the card edge
      const insetTop = cardRect.top;
      const insetRight = vw - cardRect.right;
      const insetBottom = vh - cardRect.bottom;
      const insetLeft = cardRect.left;

      // Card border-radius
      const cardRadius = 28;

      const startClip = `inset(${insetTop}px ${insetRight}px ${insetBottom}px ${insetLeft}px round ${cardRadius}px)`;
      const endClip = `inset(0px 0px 0px 0px round 0px)`;

      /* ── Master timeline driven by scroll ── */
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      /* Phase 1 (0% → 60%): White clip-path expands from card box to full screen */
      tl.fromTo(
        whiteOverlay,
        { clipPath: startClip },
        {
          clipPath: endClip,
          ease: "power1.inOut",
          duration: 0.6,
        },
        0
      );

      /* Phase 1b (0% → 25%): Hero text fades out */
      tl.fromTo(
        heroText,
        { opacity: 1, scale: 1 },
        {
          opacity: 0,
          scale: 0.96,
          ease: "power1.in",
          duration: 0.25,
        },
        0
      );

      /* Phase 1c (5% → 40%): Hero card fades out */
      tl.fromTo(
        heroCard,
        { scale: 1, opacity: 1 },
        {
          scale: 0.85,
          opacity: 0,
          ease: "power1.in",
          duration: 0.35,
        },
        0.05
      );

      /* Phase 2 (50% → 85%): White content fades in */
      tl.fromTo(
        whiteContent,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          ease: "power2.out",
          duration: 0.35,
        },
        0.5
      );

      /* Phase 3 (85% → 100%): Settled - keeps final state */
      tl.to({}, { duration: 0.15 }, 0.85);
    },
    { scope: containerRef, dependencies: [] }
  );

  return (
    /* Scroll container — tall enough to drive the animation */
    <div ref={containerRef} className="relative w-full h-[400vh]">
      {/* ═══════ STICKY VIEWPORT — holds all visual layers ═══════ */}
      <div ref={stickyRef} className="sticky top-0 h-screen w-full overflow-hidden">
        {/* ── Layer 1: Blue hero background ── */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#3B7CC5] via-[#5CA8D8] to-[#8CC8E8]" />

          {/* Hero text */}
          <div
            ref={heroTextRef}
            className="relative z-10 flex flex-col items-start justify-center h-full px-8 md:px-16 lg:px-24 max-w-5xl"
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
            <button className="mt-8 px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-full transition-colors">
              Download the app
            </button>
          </div>
        </div>

        {/* ── Layer 2: Card (centered, on top of everything) ── */}
        <div
          ref={heroCardRef}
          className="absolute z-30 w-[280px] sm:w-[300px] md:w-[320px] h-[400px] sm:h-[430px] md:h-[460px] border-[2.5px] border-white/50 rounded-[28px] overflow-hidden pointer-events-none"
          style={{
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            boxShadow: "0 8px 60px rgba(0,0,0,0.18)",
          }}
        >
          <img src={HERO_IMG} alt="Hero portrait" className="w-full h-full object-cover" />
          <AccountOverlay label="Personal" amount="£6,012" />
          <div className="absolute inset-x-3 bottom-3">
            <TransactionPill name="Salary" detail="Today, 11:28" amount="+£2,550" />
          </div>
        </div>

        {/* ── Layer 3: White overlay – clip-path expands from card frame ── */}
        <div
          ref={whiteOverlayRef}
          className="absolute inset-0 z-20 bg-white"
        >
          {/* White section content */}
          <div
            ref={whiteContentRef}
            className="flex flex-col items-center justify-start h-full pt-[8vh] sm:pt-[10vh] px-6 sm:px-8 overflow-y-auto"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 text-center leading-tight max-w-3xl">
              Your salary, reimagined
            </h2>
            <p className="mt-4 text-gray-500 text-center text-base sm:text-lg max-w-2xl leading-relaxed">
              Spend smartly, send quickly, sort your salary automatically, and
              watch your savings grow — all with Revolut.
            </p>
            <button className="mt-8 px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-full transition-colors">
              Move your salary
            </button>

            {/* ── 3-Column Grid ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mt-10">
              <GridCard
                img={CARD_LEFT_IMG}
                label="Personal · EUR"
                amount="€3,126"
                txName="Coffee in Paris"
                txDetail="Yesterday, 09:02"
                txAmount="-€3.25"
              />
              <GridCard
                img={HERO_IMG}
                label="Personal"
                amount="£6,012"
                txName="Salary"
                txDetail="Today, 11:28"
                txAmount="+£2,550"
                highlight
              />
              <GridCard
                img={CARD_RIGHT_IMG}
                label="Personal"
                amount="€2,350"
                txName="House bills"
                txDetail="Due today"
                txAmount="-£225"
                dark
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
