"use client";

import { useEffect, useState, useRef } from "react";
 // Import needed SVG elements or icons if fallback needed, though we draw path directly.

export default function LoadingScreen() {
  const [visible, setVisible] = useState<boolean>(false);
  const [fadeOut, setFadeOut] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    // Check if session storage has flag
    const hasSeen = sessionStorage.getItem("internity_seen_loading");
    if (!hasSeen) {
      const init = async () => {
        setVisible(true);
        sessionStorage.setItem("internity_seen_loading", "true");
      };
      init();

      // Slide up/fade out transition trigger
      const fadeTimer = setTimeout(() => {
        setFadeOut(true);
      }, 2400); // Trigger slide-up transition near end of first drawing cycle

      // Completely unmount component from DOM after animation finishes
      const removeTimer = setTimeout(() => {
        setVisible(false);
      }, 3200);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(removeTimer);
      };
    }
  }, []);

  useEffect(() => {
    if (visible && svgRef.current) {
      // Auto calculate stroke lengths for trim path drawing effect
      const paths = svgRef.current.querySelectorAll<SVGPathElement>(".draw-outline, .mask-stroke");
      paths.forEach((path) => {
        const length = path.getTotalLength();
        path.style.setProperty("--len", String(length));
        path.style.strokeDasharray = String(length);
        path.style.strokeDashoffset = String(length);
      });
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      <style jsx global>{`
        :root {
          --dark: #06182b;
          --teal: #0f8389;
          --duration: 3s;
          --len: 1500px;
        }

        .loader-screen {
          position: fixed;
          inset: 0;
          z-index: 999999;
          width: 100%;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
          transition: transform 0.8s cubic-bezier(0.85, 0, 0.15, 1), opacity 0.8s ease;
          overflow: hidden;
          pointer-events: all;
        }

        .loader-screen.fade-out {
          transform: translateY(-100%);
          opacity: 0;
          pointer-events: none;
        }

        .loader-wrap {
          width: min(200px, 40vw);
          aspect-ratio: 1 / 1;
        }

        .loader-svg {
          width: 100%;
          height: 100%;
          overflow: visible;
          display: block;
        }

        .draw-outline {
          fill: none;
          stroke-width: 2.8;
          stroke-linecap: round;
          stroke-linejoin: round;
          vector-effect: non-scaling-stroke;
          animation-duration: var(--duration);
          animation-iteration-count: infinite;
          animation-timing-function: cubic-bezier(.65,0,.35,1);
          animation-name: drawOutline;
        }

        .mask-stroke {
          fill: none;
          stroke-width: 100;
          stroke-linecap: round;
          stroke-linejoin: round;
          animation-duration: var(--duration);
          animation-iteration-count: infinite;
          animation-timing-function: cubic-bezier(.65,0,.35,1);
          animation-name: drawMask;
        }

        .draw-fill {
          stroke: none;
        }

        .p1 { animation-delay: 0s; }
        .p2 { animation-delay: .2s; }
        .p3 { animation-delay: .4s; }

        .draw-outline.p1 { stroke: var(--dark); }
        .draw-outline.p2 { stroke: var(--dark); }
        .draw-outline.p3 { stroke: var(--teal); }

        .draw-fill.p1 { fill: var(--dark); }
        .draw-fill.p2 { fill: var(--dark); }
        .draw-fill.p3 { fill: var(--teal); }

        @keyframes drawOutline {
          0%   { stroke-dashoffset: var(--len); }
          35%  { stroke-dashoffset: 0; }
          80%  { stroke-dashoffset: 0; }
          92%  { stroke-dashoffset: var(--len); }
          100% { stroke-dashoffset: var(--len); }
        }

        @keyframes drawMask {
          0%   { stroke-dashoffset: var(--len); stroke-width: 0; }
          18%  { stroke-dashoffset: var(--len); stroke-width: 0; }
          52%  { stroke-dashoffset: 0;          stroke-width: 100; }
          78%  { stroke-dashoffset: 0;          stroke-width: 100; }
          92%  { stroke-dashoffset: var(--len); stroke-width: 0; }
          100% { stroke-dashoffset: var(--len); stroke-width: 0; }
        }

        @media (prefers-reduced-motion: reduce){
          .draw-outline { animation: none; stroke-dashoffset: 0; }
          .mask-stroke { animation: none; stroke-dashoffset: 0; stroke-width: 100; }
        }
      `}</style>

      <div className={`loader-screen ${fadeOut ? "fade-out" : ""}`}>
        <div className="loader-wrap">
          <svg 
            ref={svgRef} 
            className="loader-svg"
            viewBox="0 0 477 477" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <mask id="mask-p1">
                <path className="mask-stroke p1" d="M207.957 154.056C189.139 140.073 170.616 124.777 147.832 117.972C134.934 117.083 127.688 117.053 117.59 125.676C104.903 138.757 99.5871 147.801 99.375 165.991L99.6024 173.911C99.5927 182.837 99.613 191.753 99.765 200.678C99.8779 207.035 99.953 213.393 99.9915 219.752C100.046 236.439 100.17 253.123 100.397 269.809C100.634 287.091 100.781 264.808 100.89 282.091C101.117 319.309 101.487 342.618 101.971 379.833C102.086 388.667 103.462 394.556 112.406 394.556H182.465C218.24 394.556 218.24 338.611 182.465 338.611H158.615C151.162 338.611 152.535 333.137 152.653 324.545V194.804C152.653 183.026 159.168 179.127 175.722 192.127L271 258.5C287.5 272.5 320.5 234.5 298.5 219L240.984 178.139L235.795 174.067C226.462 167.464 217.139 160.864 207.957 154.056Z" stroke="white" />
              </mask>
              <mask id="mask-p2">
                <path className="mask-stroke p2" d="M325.641 307.89C325.476 319.104 312.866 328.501 299.147 316.16L209.269 252.323C189.891 242.017 168.224 282.66 182.921 293.425L292.61 377.821C314.969 395.488 373.678 385.182 373.678 333.654L373.663 121.09C369.594 121.09 324.131 121.09 324.131 121.09C324.131 121.09 326.625 240.845 325.641 307.89Z" stroke="white" />
              </mask>
              <mask id="mask-p3">
                <path className="mask-stroke p3" d="M373.663 121.09C373.894 114.336 373.663 102.821 373.663 96.0624C373.663 73.9792 324.216 73.9791 324.216 96.0624V108.576L324.131 121.09L373.663 121.09Z" stroke="white" />
              </mask>
            </defs>

            {/* FILLS */}
            <path className="draw-fill p1" mask="url(#mask-p1)" d="M207.957 154.056C189.139 140.073 170.616 124.777 147.832 117.972C134.934 117.083 127.688 117.053 117.59 125.676C104.903 138.757 99.5871 147.801 99.375 165.991L99.6024 173.911C99.5927 182.837 99.613 191.753 99.765 200.678C99.8779 207.035 99.953 213.393 99.9915 219.752C100.046 236.439 100.17 253.123 100.397 269.809C100.634 287.091 100.781 264.808 100.89 282.091C101.117 319.309 101.487 342.618 101.971 379.833C102.086 388.667 103.462 394.556 112.406 394.556H182.465C218.24 394.556 218.24 338.611 182.465 338.611H158.615C151.162 338.611 152.535 333.137 152.653 324.545V194.804C152.653 183.026 159.168 179.127 175.722 192.127L271 258.5C287.5 272.5 320.5 234.5 298.5 219L240.984 178.139L235.795 174.067C226.462 167.464 217.139 160.864 207.957 154.056Z"/>
            <path className="draw-fill p2" mask="url(#mask-p2)" d="M325.641 307.89C325.476 319.104 312.866 328.501 299.147 316.16L209.269 252.323C189.891 242.017 168.224 282.66 182.921 293.425L292.61 377.821C314.969 395.488 373.678 385.182 373.678 333.654L373.663 121.09C369.594 121.09 324.131 121.09 324.131 121.09C324.131 121.09 326.625 240.845 325.641 307.89Z"/>
            <path className="draw-fill p3" mask="url(#mask-p3)" d="M373.663 121.09C373.894 114.336 373.663 102.821 373.663 96.0624C373.663 73.9792 324.216 73.9791 324.216 96.0624V108.576L324.131 121.09L373.663 121.09Z"/>

            {/* OUTLINES */}
            <path className="draw-outline p1" d="M207.957 154.056C189.139 140.073 170.616 124.777 147.832 117.972C134.934 117.083 127.688 117.053 117.59 125.676C104.903 138.757 99.5871 147.801 99.375 165.991L99.6024 173.911C99.5927 182.837 99.613 191.753 99.765 200.678C99.8779 207.035 99.953 213.393 99.9915 219.752C100.046 236.439 100.17 253.123 100.397 269.809C100.634 287.091 100.781 264.808 100.89 282.091C101.117 319.309 101.487 342.618 101.971 379.833C102.086 388.667 103.462 394.556 112.406 394.556H182.465C218.24 394.556 218.24 338.611 182.465 338.611H158.615C151.162 338.611 152.535 333.137 152.653 324.545V194.804C152.653 183.026 159.168 179.127 175.722 192.127L271 258.5C287.5 272.5 320.5 234.5 298.5 219L240.984 178.139L235.795 174.067C226.462 167.464 217.139 160.864 207.957 154.056Z"/>
            <path className="draw-outline p2" d="M325.641 307.89C325.476 319.104 312.866 328.501 299.147 316.16L209.269 252.323C189.891 242.017 168.224 282.66 182.921 293.425L292.61 377.821C314.969 395.488 373.678 385.182 373.678 333.654L373.663 121.09C369.594 121.09 324.131 121.09 324.131 121.09C324.131 121.09 326.625 240.845 325.641 307.89Z"/>
            <path className="draw-outline p3" d="M373.663 121.09C373.894 114.336 373.663 102.821 373.663 96.0624C373.663 73.9792 324.216 73.9791 324.216 96.0624V108.576L324.131 121.09L373.663 121.09Z"/>
          </svg>
        </div>
      </div>
    </>
  );
}
