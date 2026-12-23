import { getImageProps, type StaticImageData } from "next/image";
import { profile } from "@/content/profile";
import clouds from "./clouds.webp";
import cloudsMask from "./clouds-mask.webp";
import flagsPhone from "./flags-phone-summit.webp";
import flagsBridge from "./flags-wide-bridge.webp";
import flagsSummit from "./flags-wide-summit.webp";
import phone from "./phone.webp";
import positions from "./positions.json";
import wide from "./wide.webp";

const url = (image: StaticImageData) => `url(${image.src})`;
const place = ([left, top, width, height]: number[]) => ({
  left: `${left}%`,
  top: `${top}%`,
  ...(width && { width: `${width}%`, height: `${height}%` }),
});

/** The way up as short bars, lit one after another. CSS alone moves them, so they keep going while the game's code keeps the page busy. */
function Trail({ points, shape }: { points: number[][]; shape: number }) {
  return points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = points[i];
    const [across, down] = [x - fromX, (y - fromY) / shape];
    return <i key={i} className="scene-trail" style={{ ...place(points[i]), width: `calc(${Math.hypot(across, down)}% + 2px)`, rotate: `${Math.atan2(down, across)}rad`, animationDelay: `${i * 0.05}s` }} />;
  });
}

function Life({ at, flags }: { at: typeof positions.phone; flags: StaticImageData[] }) {
  return (
    <>
      {flags.map((sheet, i) => (
        <div key={sheet.src} className="scene-flags" style={place(at.flags[i])}>
          <i style={{ backgroundImage: url(sheet) }} />
        </div>
      ))}
      {at.lamps.map((lamp, i) => (
        <i key={i} className="scene-lamp" style={{ ...place(lamp), animationDelay: `${-((i * 0.83) % 5.2)}s` }} />
      ))}
      {[0, 1.5, 3, 4.5].map((delay) => (
        <i key={delay} className="scene-smoke" style={{ ...place(at.smoke), animationDelay: `${-delay}s` }} />
      ))}
    </>
  );
}

/** A still of the trail, with small CSS movement on top. No 3D code. */
export default function Scene({ trail = false }: { trail?: boolean }) {
  const alt = profile.start.sceneAlt;
  const { props: desktop } = getImageProps({ alt, src: wide, sizes: "max(100vw, 223vh)" });
  const { props: mobile } = getImageProps({ alt, src: phone, sizes: "max(100vw, 75vh)", loading: "eager", fetchPriority: "high" });
  return (
    <div className="scene">
      <div className="scene-frame">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet={mobile.srcSet} sizes={mobile.sizes} />
          <source srcSet={desktop.srcSet} sizes={desktop.sizes} />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is in the props */}
          <img {...mobile} />
        </picture>
        <div className="scene-wide" aria-hidden>
          <div className="scene-clouds" style={{ maskImage: url(cloudsMask) }}>
            <i style={{ backgroundImage: url(clouds) }} />
          </div>
          <Life at={positions.wide} flags={[flagsSummit, flagsBridge]} />
          {trail && <Trail points={positions.wide.trail} shape={20 / 9} />}
        </div>
        <div className="scene-phone" aria-hidden>
          <Life at={positions.phone} flags={[flagsPhone]} />
          {trail && <Trail points={positions.phone.trail} shape={3 / 4} />}
        </div>
      </div>
    </div>
  );
}

/** Labels for the six stops, placed over the still. */
export function Stops() {
  return (
    <div className="scene scene-pins pointer-events-none bg-transparent!">
      <ol className="scene-frame" aria-label={profile.stopsLabel}>
        {profile.stops.map((stop, i) => (
          <li key={stop.name} className="scene-pin" style={place(positions.wide.stops[i])}>
            <span className="flex items-center gap-2.5 rounded-xl bg-ink py-2 pr-3.5 pl-2 leading-tight whitespace-nowrap">
              <b className="grid size-8 place-items-center rounded-lg bg-sun font-extrabold text-ink">{i + 1}</b>
              <span>
                <b className="block text-[1.0625rem]">{stop.name}</b>
                <span className="block text-sm text-lilac">{stop.about}</span>
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
