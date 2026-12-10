import { Sheet, type SlideProps } from "@/components/print/Print";

// Must match the names returned by calculateArchetype.
const archetypeData: Record<string, { emoji: string; tagline: string; traits: string[] }> = {
    "The Collaboration Maestro": {
        emoji: "🤝",
        tagline: "Building bridges through pull requests",
        traits: ["Collaborative", "Communicative", "Team Player"]
    },
    "The Quality Guardian": {
        emoji: "🛡️",
        tagline: "Protecting codebases, one review at a time",
        traits: ["Meticulous", "Thorough", "Reliable"]
    },
    "The Midnight Architect": {
        emoji: "🦉",
        tagline: "When the world sleeps, you create",
        traits: ["Focused", "Independent", "Creative"]
    },
    "The Dawn Coder": {
        emoji: "🌅",
        tagline: "First light, first commit",
        traits: ["Disciplined", "Productive", "Organized"]
    },
    "The Passion Programmer": {
        emoji: "🔥",
        tagline: "Weekends are for side quests",
        traits: ["Passionate", "Dedicated", "Driven"]
    },
    "The Relentless Builder": {
        emoji: "🏗️",
        tagline: "Building the future, one commit at a time",
        traits: ["Prolific", "Unstoppable", "Visionary"]
    },
    "The Steady Craftsman": {
        emoji: "⚒️",
        tagline: "Consistency is your superpower",
        traits: ["Persistent", "Reliable", "Steady"]
    },
    "The Visionary Planner": {
        emoji: "🔮",
        tagline: "Seeing problems before they arise",
        traits: ["Strategic", "Thoughtful", "Proactive"]
    },
    "The Open Source Star": {
        emoji: "⭐",
        tagline: "Making the world a better place through code",
        traits: ["Influential", "Community-driven", "Impactful"]
    },
    "The Curious Explorer": {
        emoji: "🧭",
        tagline: "Every repository is a new adventure",
        traits: ["Curious", "Adventurous", "Versatile"]
    },
    // Default fallback
    "default": {
        emoji: "💻",
        tagline: "Code is your canvas",
        traits: ["Creative", "Dedicated", "Innovative"]
    }
};

export default function ArchetypeSlide({ data }: SlideProps) {
  const info = archetypeData[data.archetype] || archetypeData.default;
  return <Sheet section="12 / THE SIGNATURE" title={data.archetype} subtitle={info.tagline}>
    <div className="print-archetype">
      <span aria-hidden="true" className="print-archetype-mark">{info.emoji}</span>
      <ul className="print-topics">{info.traits.map(trait => <li key={trait}>{trait}</li>)}</ul>
    </div>
    <p className="print-note">Based on @{data.username}’s {data.year} coding patterns</p>
  </Sheet>;
}
