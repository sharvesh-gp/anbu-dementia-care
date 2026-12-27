import { notFound } from "next/navigation";
import { SCENARIOS, getScenario } from "@/content/scenarios";
import { PracticeClient } from "./PracticeClient";

export function generateStaticParams() {
  return SCENARIOS.map((s) => ({ slug: s.slug }));
}

export default async function PracticePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getScenario(slug)) notFound();
  return <PracticeClient slug={slug} />;
}
