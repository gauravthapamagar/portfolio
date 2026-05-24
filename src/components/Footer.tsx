import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";

export default function Footer() {
  return (
    <footer className="border-t border-neon-green/10 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-6">
        <div className="flex items-center gap-4">
          <a
            href="https://github.com/gauravthapamagar"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-500 transition-all hover:text-neon-green hover:drop-shadow-[0_0_4px_#4ade8040]"
            aria-label="GitHub"
          >
            <GithubIcon className="h-4 w-4" />
          </a>
          <a
            href="https://linkedin.com/in/gauravthapamagar/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-500 transition-all hover:text-neon-cyan hover:drop-shadow-[0_0_4px_#22d3ee40]"
            aria-label="LinkedIn"
          >
            <LinkedinIcon className="h-4 w-4" />
          </a>
          <a
            href="mailto:gauravthapa926@gmail.com"
            className="text-neutral-500 transition-all hover:text-neon-green hover:drop-shadow-[0_0_4px_#4ade8040]"
            aria-label="Email"
          >
            <Mail className="h-4 w-4" />
          </a>
        </div>
        <p className="text-sm text-neutral-600">
          Designed &amp; Built by Gaurav Thapa &middot; 2026
        </p>
      </div>
    </footer>
  );
}
