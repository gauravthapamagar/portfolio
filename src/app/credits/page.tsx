import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { profile } from "@/content/profile";

const { creditsPage: copy } = profile;

export const metadata: Metadata = { title: copy.title, description: copy.description };

const LICENCES: Record<string, string> = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "SIL Open Font License 1.1": "https://openfontlicense.org/",
  ISC: "https://lucide.dev/license",
};

type Row = [name: string, use: string, author: string, source: string, licence: string];

// Keep in step with ASSETS.md. A test compares the two.
const GROUPS: [string, Row[]][] = [
  ["Music", [
    ["Dreamy Bansuri Pads+Ambience3_bass_corrected", "Changed for this site: first 128 seconds, low rumble removed, folded into a 70 second loop", "Swaraj_Sonavane", "https://freesound.org/people/Swaraj_Sonavane/sounds/859882/", "CC BY 4.0"],
  ]],
  ["Sounds", [
    ["Hiking Boot Footsteps on Grass", "Steps on grass", "Fission9", "https://freesound.org/people/Fission9/sounds/521587/", "CC0"],
    ["Hiking Boot Footsteps on Wooden Planks", "Steps on the bridge", "Fission9", "https://freesound.org/people/Fission9/sounds/521589/", "CC0"],
    ["Hiking Boot Footsteps on Stone", "Steps on rock", "Fission9", "https://freesound.org/people/Fission9/sounds/521590/", "CC0"],
    ["Footsteps_Mountain_Boots_Snow_Walk_Mono", "Steps on snow", "Nox_Sound", "https://freesound.org/people/Nox_Sound/sounds/613849/", "CC0"],
    ["hamp rope creaks", "Bridge creaks", "6polnic", "https://freesound.org/people/6polnic/sounds/231438/", "CC0"],
    ["Jacket/Cloth Rustle 9", "Jump", "brandondelehoy", "https://freesound.org/people/brandondelehoy/sounds/494797/", "CC0"],
    ["Thud", "Landing", "egomassive", "https://freesound.org/people/egomassive/sounds/536766/", "CC0"],
    ["Item Pickup Chime", "Picking up the parcel", "Irolan", "https://freesound.org/people/Irolan/sounds/735168/", "CC0"],
    ["R29-04-Crashing Collapse of Wood Building", "Planks falling", "craigsmith", "https://freesound.org/people/craigsmith/sounds/487142/", "CC0"],
    ["E flat Tibetan singing bowl struck", "Retry works, as three notes", "mttvn", "https://freesound.org/people/mttvn/sounds/535950/", "CC0"],
    ["01drilbu", "Summit bell, an octave lower", "tenzin64", "https://freesound.org/people/tenzin64/sounds/516574/", "CC0"],
    ["flap flag throw unfurl dramatically", "Summit flags opening", "kyles", "https://freesound.org/people/kyles/sounds/637534/", "CC0"],
    ["Partiels_Wind_Mountain_Drome", "Wind", "Partiels", "https://freesound.org/people/Partiels/sounds/688899/", "CC0"],
    ["A flag flapping in the wind, Assem Souk", "Prayer flags", "felix.blume", "https://freesound.org/people/felix.blume/sounds/154794/", "CC0"],
  ]],
  ["Sky and ground", [
    ["Kloppenheim 06 (Pure Sky)", "The sky in the game and its light", "Greg Zaal, sky edits by Jarod Guest, Poly Haven", "https://polyhaven.com/a/kloppenheim_06_puresky", "CC0"],
    ["Rock Face 03", "Cliffs, boulders and far peaks. Changed: evened out and made smaller", "Dario Barresi, Rico Cilliers, Poly Haven", "https://polyhaven.com/a/rock_face_03", "CC0"],
    ["Rocky Trail", "The path. Changed: evened out and made smaller", "Amal Kumar, Poly Haven", "https://polyhaven.com/a/rocky_trail", "CC0"],
    ["Sparse Grass", "Ground under the grass. Changed: evened out and made smaller", "Amal Kumar, Poly Haven", "https://polyhaven.com/a/sparse_grass", "CC0"],
    ["Weathered Planks", "Wood of houses and bridge. Changed: made smaller", "Dimitrios Savva, Dario Barresi, Poly Haven", "https://polyhaven.com/a/weathered_planks", "CC0"],
    ["Medieval Red Brick", "Brick walls. Changed: made smaller", "Rob Tuytel, Poly Haven", "https://polyhaven.com/a/medieval_red_brick", "CC0"],
    ["White Rough Plaster", "Whitewashed walls. Changed: made smaller", "Rob Tuytel, Poly Haven", "https://polyhaven.com/a/white_rough_plaster", "CC0"],
    ["Clay Roof Tiles 03", "Roofs. Changed: made smaller", "Amal Kumar, Poly Haven", "https://polyhaven.com/a/clay_roof_tiles_03", "CC0"],
    ["Castle Wall Slates", "Dry stone walls and bridge pillars. Changed: made smaller", "Rob Tuytel, Poly Haven", "https://polyhaven.com/a/castle_wall_slates", "CC0"],
    ["Snow 010 A", "Snow. Changed: made smaller", "Lennart Demes, ambientCG", "https://ambientcg.com/view?id=Snow010A", "CC0"],
  ]],
  ["Fonts and icons", [
    ["Bricolage Grotesque", "All text", "Mathieu Triay", "https://fonts.google.com/specimen/Bricolage+Grotesque", "SIL Open Font License 1.1"],
    ["JetBrains Mono", "Trace panel at the bridge", "JetBrains", "https://fonts.google.com/specimen/JetBrains+Mono", "SIL Open Font License 1.1"],
    ["IM Fell English", "The old leaves at each stop", "Igino Marini", "https://fonts.google.com/specimen/IM+Fell+English", "SIL Open Font License 1.1"],
    ["Figtree", "The resume PDF", "Erik Kennedy", "https://fonts.google.com/specimen/Figtree", "SIL Open Font License 1.1"],
    ["Lucide", "Icons", "Lucide contributors", "https://lucide.dev", "ISC"],
    ["Font Awesome 6 brand icons", "GitHub and LinkedIn logos, which belong to their owners", "Fonticons, Inc.", "https://fontawesome.com", "CC BY 4.0"],
  ]],
];

const LINK = "underline decoration-sun decoration-2 underline-offset-4 hover:decoration-4";
const GRID = "md:grid md:grid-cols-[11rem_1fr] md:gap-10";

export default function Credits() {
  return (
    <div className="min-h-svh bg-paper text-[1.0625rem] leading-relaxed text-ink">
      <header className="bg-ink text-white">
        <div className="mx-auto max-w-5xl px-6 pt-6 pb-12">
          <Link href="/" className="inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline"><ArrowLeft size={18} aria-hidden />{profile.resumePage.back}</Link>
          <h1 className="mt-10 text-5xl leading-none font-extrabold tracking-[-0.03em] sm:text-7xl">{copy.heading}</h1>
          <p className="mt-5 max-w-xl text-lg">{copy.text}</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-14 px-6 py-14">
        {GROUPS.map(([title, rows]) => (
          <section key={title} className={GRID}>
            <h2 className="mb-5 text-2xl font-extrabold tracking-tight">{title}</h2>
            <ul className="space-y-5">
              {rows.map(([name, use, author, source, licence]) => (
                <li key={source} className="wrap-anywhere">
                  <a href={source} className={`${LINK} font-bold`}>{name}</a> by {author}, <a href={LICENCES[licence]} className={LINK}>{licence}</a>
                  <span className="block text-muted">{use}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className={GRID}>
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">{copy.privacy}</h2>
          <p>{copy.privacyText} <Link href="/privacy" className={LINK}>{profile.privacyPage.link}</Link></p>
        </section>
      </main>
    </div>
  );
}
