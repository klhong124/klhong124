/** `/glyph-field`: a skill's name the way an agent calls it. */
export function SkillName({ name }: { name: string }) {
  return (
    <>
      <span className="text-muted">/</span>
      {name}
    </>
  );
}
