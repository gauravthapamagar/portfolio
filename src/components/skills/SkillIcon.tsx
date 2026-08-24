import type { IconType } from "react-icons";
import { FaJava } from "react-icons/fa";
import {
  SiPython,
  SiJavascript,
  SiTypescript,
  SiHtml5,
  SiCss,
  SiSpringboot,
  SiNodedotjs,
  SiExpress,
  SiDjango,
  SiApachekafka,
  SiPayloadcms,
  SiReact,
  SiNextdotjs,
  SiTailwindcss,
  SiPostgresql,
  SiTimescale,
  SiMongodb,
  SiDocker,
  SiKubernetes,
  SiGit,
  SiPostman,
} from "react-icons/si";
import { Boxes, Network, FileCode2, Repeat, Waypoints } from "lucide-react";

interface SkillIconProps {
  name: string;
  className?: string;
}

// Brand colors, adjusted where the official color is unreadable on a dark background.
const icons: Record<string, { Icon: IconType; color: string }> = {
  Java: { Icon: FaJava, color: "#E76F00" },
  Python: { Icon: SiPython, color: "#3776AB" },
  "JavaScript (ES6+)": { Icon: SiJavascript, color: "#F7DF1E" },
  TypeScript: { Icon: SiTypescript, color: "#3178C6" },
  HTML5: { Icon: SiHtml5, color: "#E34F26" },
  CSS3: { Icon: SiCss, color: "#1572B6" },

  "Spring Boot": { Icon: SiSpringboot, color: "#6DB33F" },
  "Node.js": { Icon: SiNodedotjs, color: "#5FA04E" },
  "Express.js": { Icon: SiExpress, color: "#E5E5E5" },
  Django: { Icon: SiDjango, color: "#44B78B" },
  "REST API": { Icon: Waypoints, color: "#9CA3AF" },
  "Microservices Architecture": { Icon: Boxes, color: "#9CA3AF" },
  gRPC: { Icon: Network, color: "#9CA3AF" },
  "Protocol Buffers": { Icon: FileCode2, color: "#9CA3AF" },
  "Apache Kafka": { Icon: SiApachekafka, color: "#E5E5E5" },
  "Payload CMS": { Icon: SiPayloadcms, color: "#E5E5E5" },

  "React.js": { Icon: SiReact, color: "#61DAFB" },
  "Next.js": { Icon: SiNextdotjs, color: "#E5E5E5" },
  "Tailwind CSS": { Icon: SiTailwindcss, color: "#06B6D4" },

  PostgreSQL: { Icon: SiPostgresql, color: "#4169E1" },
  TimescaleDB: { Icon: SiTimescale, color: "#FDB515" },
  MongoDB: { Icon: SiMongodb, color: "#47A248" },

  Docker: { Icon: SiDocker, color: "#2496ED" },
  "Kubernetes (K8s)": { Icon: SiKubernetes, color: "#326CE5" },
  "CI/CD Pipelines": { Icon: Repeat, color: "#9CA3AF" },
  Git: { Icon: SiGit, color: "#F05032" },
  Postman: { Icon: SiPostman, color: "#FF6C37" },
};

export default function SkillIcon({ name, className = "h-8 w-8" }: SkillIconProps) {
  const entry = icons[name];
  if (!entry) {
    return (
      <div className={`${className} flex items-center justify-center rounded-md border border-neutral-600 text-[10px] font-bold text-neutral-400`}>
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }
  const { Icon, color } = entry;
  return <Icon className={className} style={{ color }} aria-hidden />;
}
