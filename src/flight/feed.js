export const clips = [
  { title: "Solar drift", video: "/film/Solar.mp4", image: "/orbit/0-sm.webp", prompt: "An explorer drifts across a solar eclipse above a mountain ridge." },
  { title: "Blue valley", video: "/film/Valley.mp4", image: "/orbit/1-sm.webp", prompt: "Follow the light across a quiet valley at blue hour." },
];

export function searchClips(query, editedTitle) {
  const search = query.trim().toLowerCase();
  return clips.map((clip, i) => i === 0 ? { ...clip, title: editedTitle.trim() || clip.title } : clip)
    .filter(clip => clip.title.toLowerCase().includes(search));
}
