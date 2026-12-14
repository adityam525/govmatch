import Link from "next/link";
import DisclaimerBar from "./DisclaimerBar";
import Image from "next/image";

const footerLinks = {
  Platform: [
    { label: "Jobs", href: "/jobs" },
    { label: "Upcoming Exams", href: "/jobs?updates=exams" },
    { label: "Admit Cards", href: "/jobs?updates=admit-cards" },
    { label: "Results", href: "/jobs?updates=results" },
    { label: "Answer Keys", href: "/jobs?updates=answer-keys" },
    { label: "Study Zone", href: "/study-zone" },
    { label: "Pricing", href: "/pricing" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
  Legal: [
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Privacy Policy", href: "/privacy" },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-neutral-900 text-neutral-300">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <Image
            src="/jobliya-logo.png"
            alt="Jobliya - Government Job Matching Portal"
            width={180}
            height={80}
            style={{ width: "160px", height: "auto" }}
          />
        </div>
        {Object.entries(footerLinks).map(([section, links]) => (
          <div key={section}>
            <p className="text-white text-sm font-semibold mb-3">{section}</p>
            <ul className="space-y-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <DisclaimerBar />
    </footer>
  );
}
