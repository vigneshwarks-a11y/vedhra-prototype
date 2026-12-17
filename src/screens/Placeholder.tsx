import { Card } from '@/components/composites';

/** Stand-in for faculty screens not built yet. */
export function Placeholder({ title, figmaNode }: { title: string; figmaNode?: string }) {
  return (
    <>
      <header>
        <h1 className="heading-xl text-primary">{title}</h1>
      </header>
      <Card>
        <p className="body-sm text-secondary">
          Not built yet.{figmaNode && <> Design: Figma node {figmaNode}.</>}
        </p>
      </Card>
    </>
  );
}
