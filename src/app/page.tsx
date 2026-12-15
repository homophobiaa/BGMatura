import { HomeSequence } from "@/features/home/components/HomeSequence";

export default function HomePage() {
  return <div className="space-y-12 md:space-y-16">
    <HomeSequence />
    <p className="max-w-reading border-t border-hairline pt-8 text-caption text-muted">Платформата е в разработка. Публикуваме учебни материали след редакторска проверка. Примерите на тази страница са само за демонстрация.</p>
  </div>;
}
