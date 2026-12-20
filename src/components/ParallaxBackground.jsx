export default function ParallaxBackground() {
  return (
    <div className="landscape" aria-hidden="true">
      <img fetchPriority="high" src="/orbit/0.webp" srcSet="/orbit/0-sm.webp 820w, /orbit/0.webp 1672w" sizes="100vw" alt="" />
    </div>
  );
}
