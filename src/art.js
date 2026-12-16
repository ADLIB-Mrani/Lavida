import {
  createElement,
  NotebookPen,
  ChartNoAxesCombined,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LockKeyhole,
  Globe2,
  Feather,
  Save,
  Check,
  Trash2,
  X,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
  FileHeart,
  Cloud,
  Download,
  Upload,
  Lock,
  PenLine,
  Heart,
  Sun,
  Tags,
  Lightbulb,
  Plus,
  Printer,
  Leaf,
  ArrowDownToLine,
  Search,
  Settings2,
  BookHeart,
  Flower2,
  Compass,
} from "lucide";
const icons = {
  NotebookPen,
  ChartNoAxesCombined,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LockKeyhole,
  Globe2,
  Feather,
  Save,
  Check,
  Trash2,
  X,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
  FileHeart,
  Cloud,
  Download,
  Upload,
  Lock,
  PenLine,
  Heart,
  Sun,
  Tags,
  Lightbulb,
  Plus,
  Printer,
  Leaf,
  ArrowDownToLine,
  Search,
  Settings2,
  BookHeart,
  Flower2,
  Compass,
};
export function icon(name) {
  return createElement(icons[name]).outerHTML;
}
export const logo = `<svg width="40" height="40" viewBox="0 0 42 42" fill="currentColor"><path d="M20 39Q-1 35 2 14Q23 19 20 39M22 39Q21 20 40 14Q43 35 22 39"/><path d="M21 27Q10 14 21 2Q32 14 21 27" fill="#d69051"/><path d="M17 37L7 22M25 37L35 22" stroke="#fff9" stroke-width="1.6"/></svg>`;
export const colors = ["#b4cbe6", "#cfbfe7", "#f7d889", "#ffc29b", "#a8d7b7"];
export function face(i) {
  const features = [
    '<path d="M14 21l6-3m10 0 6 3M19 34q6-10 12 0"/><path d="M14 27q-5 7 0 7t0-7" fill="#6c91c5" stroke="none"/>',
    '<path d="M13 21l6-2m12 0 6 2M20 33q5-6 10 0"/>',
    '<path d="M20 31h10"/>',
    '<path d="M19 29q6 9 12 0"/>',
    '<path d="M13 22q3-7 7 0m10 0q4-7 7 0M18 28q7 1.5 14 0c-1 10-13 10-14 0" fill="#344238"/><path d="M13 22q3-7 7 0m10 0q4-7 7 0" fill="none"/>',
  ];
  return `<svg viewBox="0 0 50 50" class="face" aria-hidden="true"><circle cx="25" cy="25" r="24" fill="${colors[i]}"/><g stroke="#343e38" fill="none" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">${i < 4 ? '<path d="M16 23v2m18-2v2" stroke-width="3.3"/>' : ""}${features[i]}</g>${i > 2 ? '<g fill="#e98062" opacity=".53"><ellipse cx="12" cy="28" rx="3" ry="1.7"/><ellipse cx="38" cy="28" rx="3" ry="1.7"/></g>' : ""}</svg>`;
}
function landscape() {
  let seed = 341;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const pine = (x, y, h, c) =>
    `<g transform="translate(${x} ${y}) scale(${h / 100})" fill="${c}"><path d="M-1 1L0 -100L2 1"/>${many(
      16,
      (i) => {
        let w = (i + 3) * (0.6 + rand() * 0.45),
          top = -102 + i * 4.8;
        return `<path d="M0 ${top}l${-w} ${w + 9}l${w} -4l${w} 4Z"/>`;
      },
    )}</g>`;
  const slope = (points, c, trees = 0, rough = 1) => {
    let line = "",
      forest = "";
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, b] = points[i];
      for (let j = x; j < a; j += 3) {
        const t = (j - x) / (a - x),
          v =
            y +
            (b - y) * t +
            rough *
              (rand() - 0.5 + Math.sin(j * 0.25) * 0.5 + Math.sin(j * 0.113));
        line += "L" + j + " " + v;
        if (trees && rand() < 0.35)
          forest += pine(j, v + 3, 4 + rand() ** 3 * trees, c);
      }
    }
    return `<path fill="${c}" d="M${points[0][0]} 240${line}V240Z"/>${forest}`;
  };
  return `<svg class="art" viewBox="0 0 1160 214" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0.15" y2="1"><stop stop-color="#f8e4c5"/><stop offset=".56" stop-color="#fff0d6"/><stop offset="1" stop-color="#f1c290"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#f9deaa"/><stop offset="1" stop-color="#8eb8ad"/></linearGradient>
 <linearGradient id="mist"><stop stop-color="#f6efdb"/><stop offset=".24" stop-color="#f6efdb"/><stop offset=".54" stop-color="#f6efdb" stop-opacity="0"/></linearGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs>
 <rect width="1160" height="214" fill="url(#sky)"/>
 <circle cx="812" cy="83" r="46" class="sun" fill="#f3a05f"/>
 <g fill="#fff7df" opacity=".65">${many(15, () => `<ellipse cx="${420 + rand() * 760}" cy="${20 + rand() * 80}" rx="${20 + rand() * 75}" ry="${rand() * 3}"/>`)}</g>
 ${slope(
   [
     [160, 80],
     [405, 129],
     [525, 92],
     [554, 94],
     [619, 67],
     [660, 77],
     [708, 97],
     [769, 107],
     [810, 123],
     [870, 99],
     [911, 93],
     [970, 64],
     [1012, 52],
     [1089, 93],
     [1165, 71],
   ],
   "#e4b98e",
   0,
   2.1,
 )}
 ${slope(
   [
     [150, 93],
     [453, 98],
     [496, 79],
     [555, 112],
     [600, 121],
     [677, 103],
     [706, 120],
     [790, 134],
     [871, 121],
     [948, 80],
     [968, 89],
     [1059, 49],
     [1165, 94],
   ],
   "#bcb99b",
   0,
   2,
 )}
 ${slope(
   [
     [200, 120],
     [380, 85],
     [469, 112],
     [510, 103],
     [576, 126],
     [627, 122],
     [699, 144],
     [802, 156],
     [861, 143],
     [910, 121],
     [1007, 99],
     [1112, 57],
     [1165, 67],
   ],
   "#87a293",
   0,
   1.8,
 )}
 ${slope(
   [
     [290, 130],
     [479, 107],
     [539, 131],
     [627, 146],
     [709, 161],
     [841, 162],
     [944, 142],
     [1046, 94],
     [1165, 77],
   ],
   "#578477",
   10,
 )}
 <path d="M350 157H1159V215H350" fill="url(#water)"/>
 ${many(76, () => `<rect x="${510 + rand() * 520}" y="${157 + rand() * 56}" width="${4 + rand() * 40}" height="1" fill="#fff9df" opacity=".62"/>`)}
 ${many(28, () => `<rect x="${790 + rand() * 30}" y="${158 + rand() * 54}" width="${5 + rand() * 24}" height="1.6" fill="#ffefbf"/>`)}
 ${slope(
   [
     [833, 221],
     [930, 195],
     [955, 178],
     [1000, 151],
     [1015, 140],
     [1030, 138],
     [1164, 101],
   ],
   "#396e61",
   27,
 )}
 ${slope(
   [
     [170, 128],
     [371, 132],
     [454, 159],
     [501, 147],
     [557, 166],
     [652, 176],
     [695, 185],
     [740, 199],
     [770, 216],
   ],
   "#487564",
   28,
 )}
 ${slope(
   [
     [150, 119],
     [418, 161],
     [535, 187],
     [707, 221],
   ],
   "#23584d",
   42,
 )}
 ${slope(
   [
     [867, 216],
     [933, 198],
     [1032, 173],
     [1165, 136],
   ],
   "#1c5147",
   55,
 )}
 ${[
   [1050, 187, 86],
   [1084, 171, 126],
   [1117, 168, 91],
   [1154, 164, 157],
   [1000, 190, 49],
   [488, 185, 66],
   [518, 195, 57],
 ]
   .map((a) => pine(...a, "#1c5147"))
   .join("")}
 <g transform="translate(762 181)"><path d="M-11 0h24l-4 4H-7Z" fill="#754931"/><path d="M1 -26v24H-9Z" fill="#fffdf3"/><path d="M3 -21v19h8Z" fill="#ffefd7"/></g>
 <rect width="1160" height="214" fill="url(#mist)"/>
 <rect width="1160" height="214" filter="url(#grain)" opacity=".18" style="mix-blend-mode:multiply"/>
 <g fill="none" class="birds" stroke="#40574e" stroke-linecap="round" stroke-width="1.8"><path d="M663 48q8 0 11 7q1-8 9-10M700 33q6 0 8 5q2-6 8-7M711 64q5-1 8 4q1-6 7-7"/></g></svg>`;
}
export const art = landscape();
export const sprig = `<svg viewBox="0 0 90 106" aria-hidden="true" class="sprig"><path d="M79 106Q41 76 41 22" fill="none" stroke="#6b885b" stroke-width="2"/><g fill="#849a70"><path d="M42 41Q25 23 40 0Q52 20 42 41M47 58Q48 31 75 23Q68 48 47 58M51 71Q44 41 13 39Q24 62 51 71M62 88Q58 62 87 46Q85 72 62 88M71 99Q55 74 21 79Q37 99 71 99"/></g></svg>`;
